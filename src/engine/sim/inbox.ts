// 한 달 안에 들어오는 작은 업무: 📞 전화 · 💬 메신저 · 😠 컴플레인.
// 행동력을 쓰는 일을 마칠 때만 확률로 들어오고, 너무 자주 뜨지 않게 아래 규칙으로 막습니다.
//  1) 일을 마친 직후 30% 확률   2) 하나가 뜨면 다른 일을 두 번 더 해야 다음 것이 뜸
//  3) 처리 안 한 업무가 있으면 새로 뜨지 않음   4) 한 달에 최대 2건   5) 전화는 한 달에 1통까지
import { employeeById, INBOX, inboxById, menuById } from '../../data'
import type { GameState, InboxDef, InboxEffect, InboxItem } from '../types'
import { pick, pickWeighted, rand } from './rng'

export const INBOX_CHANCE = 0.3
export const INBOX_PER_MONTH = 2
/** 업무 하나가 뜬 뒤 다음 업무가 뜰 수 있기까지 해야 하는 일 수 */
const GAP = 3
/** 결산 때까지 답하지 않으면 */
export const IGNORE_PENALTY = { chatCondition: -5, complaintTrust: -2 }

type Res = { ok: true; message?: string } | { ok: false; reason: string }

export const inboxOf = (g: GameState): InboxItem[] => g.inbox ?? []

/** 업무 알림 전용 난수로 fn을 돌립니다. 처음에는 게임 씨앗에서 갈라져 나와요. */
function withRng<T>(g: GameState, fn: (r: { rngState: number }) => T): T {
  const r = { rngState: g.inboxRng ?? (g.rngState ^ 0x5bd1e995) }
  const out = fn(r)
  g.inboxRng = r.rngState
  return out
}

function eligible(g: GameState, def: InboxDef): boolean {
  if (def.channel === 'call' && (g.month.inboxCalls ?? 0) >= 1) return false
  if (def.needs?.staff && !g.staff.some((s) => !s.temp)) return false
  const ing = def.needs?.ingredient
  if (ing && !g.activeMenus.some((id) => (menuById[id]?.recipe[ing] ?? 0) > 0)) return false
  return true
}

/** 일을 하나 마칠 때마다 부릅니다. 규칙에 맞으면 업무 하나를 들여옵니다. */
export function rollInbox(g: GameState): void {
  const since = (g.month.sinceInbox ?? GAP) + 1
  g.month.sinceInbox = since
  const count = g.month.inboxCount ?? 0
  if (inboxOf(g).length > 0 || count >= INBOX_PER_MONTH || since < GAP) return
  if (withRng(g, (r) => rand(r)) >= INBOX_CHANCE) return
  const active = new Set(g.events.map((e) => e.id))
  const def = withRng(g, (r) =>
    pickWeighted(
      r,
      INBOX.filter((d) => eligible(g, d)),
      (d: InboxDef) => (d.weight ?? 1) * (d.boostEvent && active.has(d.boostEvent) ? 3 : 1),
    ),
  )
  if (!def) return
  // uid도 장사 규칙의 nextId를 건드리지 않게 따로 셉니다.
  const item: InboxItem = { uid: `in${g.turn}-${g.month.inboxCount ?? 0}`, defId: def.id }
  if (def.channel === 'chat') item.staffUid = withRng(g, (r) => pick(r, g.staff.filter((s) => !s.temp))).uid
  g.inbox = [...inboxOf(g), item]
  g.month.inboxCount = count + 1
  if (def.channel === 'call') g.month.inboxCalls = (g.month.inboxCalls ?? 0) + 1
  g.month.sinceInbox = 0
}

/** 메신저를 보낸 직원 이름. 그만뒀으면 '직원' */
export function senderName(g: GameState, item: InboxItem): string {
  const s = item.staffUid ? g.staff.find((x) => x.uid === item.staffUid) : undefined
  return s ? employeeById[s.defId].name : '직원'
}

function apply(g: GameState, item: InboxItem, e: InboxEffect) {
  if (e.cash) g.cash = Math.round((g.cash + e.cash) * 10) / 10
  if (e.trust) g.trust = Math.max(0, Math.min(100, g.trust + e.trust))
  if (e.awareness) g.awareness = Math.max(0, Math.min(120, g.awareness + e.awareness))
  if (e.regulars) g.regulars = Math.max(0, g.regulars + e.regulars)
  if (e.condition) {
    const s = g.staff.find((x) => x.uid === item.staffUid)
    if (s) s.condition = Math.max(0, Math.min(100, s.condition + e.condition))
  }
  for (const [id, qty] of Object.entries(e.stock ?? {})) g.stock[id] = (g.stock[id] ?? 0) + (qty ?? 0)
}

const remove = (g: GameState, uid: string) => {
  g.inbox = inboxOf(g).filter((x) => x.uid !== uid)
}

/** 답을 고릅니다. 행동력이 드는 답은 남은 행동력이 있어야 해요. */
export function answerInbox(g: GameState, uid: string, optionIdx: number): Res {
  const item = inboxOf(g).find((x) => x.uid === uid)
  if (!item) return { ok: false, reason: '이미 끝난 일이에요.' }
  const opt = inboxById[item.defId].options[optionIdx]
  if (!opt) return { ok: false, reason: '고를 수 없는 답이에요.' }
  const cost = opt.energy ?? 0
  if (g.energy < cost) return { ok: false, reason: `행동력이 모자라요. (필요 ${cost} · 남은 ${g.energy})` }
  if ((opt.effect.cash ?? 0) < 0 && g.cash < -(opt.effect.cash ?? 0)) return { ok: false, reason: '현금이 모자라요.' }
  g.energy -= cost
  apply(g, item, opt.effect)
  remove(g, uid)
  return { ok: true, message: opt.reply }
}

/** 전화를 받지 못했어요. 그 기회만 사라지고 손해는 없어요. */
export function missCall(g: GameState, uid: string): void {
  const item = inboxOf(g).find((x) => x.uid === uid)
  if (item && inboxById[item.defId].channel === 'call') remove(g, uid)
}

/** 결산 때 답하지 않은 업무를 정리합니다. 메신저는 직원 기분, 컴플레인은 신뢰도가 조금 내려가요. */
export function settleInbox(g: GameState): void {
  for (const item of inboxOf(g)) {
    const ch = inboxById[item.defId]?.channel
    if (ch === 'chat') apply(g, item, { condition: IGNORE_PENALTY.chatCondition })
    if (ch === 'complaint') apply(g, item, { trust: IGNORE_PENALTY.complaintTrust })
  }
  g.inbox = []
}

/** 봇: 남은 업무에 '좋은 답'으로, 행동력이 모자라면 들지 않는 답으로 답합니다. */
export function botAnswerInbox(g: GameState): void {
  for (const item of inboxOf(g)) {
    const opts = inboxById[item.defId].options
    const best = opts.findIndex((o) => o.best)
    if (answerInbox(g, item.uid, best).ok) continue
    const free = opts.findIndex((o) => !o.energy && (o.effect.cash ?? 0) >= 0)
    answerInbox(g, item.uid, free >= 0 ? free : 0)
  }
}
