// 매달 문 앞에 찾아오는 방문자(면접자 + 제안 4종)와 분기 이벤트를 만듭니다.
// 2차 멀티에서는 여기서 만든 NPC 제안 옆에, 다른 플레이어가 보낸 같은 모양의 제안이 나란히 섭니다.
import { EMPLOYEES, employeeById, EVENTS, INGREDIENTS, ingredientById, menuById } from '../../data'
import { josa } from '../josa'
import type { AvatarLook, GameState, Offer, Visitor } from '../types'
import { difficultyOf, ingredientPrice, levelOf, runway, seasonOf } from './economy'
import { pick, pickWeighted, rand, randInt } from './rng'

interface Npc {
  name: string
  avatar: AvatarLook
}

const INVESTORS: Npc[] = [
  { name: '올빼미 캐피탈 부엉 대표', avatar: { animal: 'owl', fur: '#b9a48c', accent: '#f6ead9', outfit: '#5b6b8c' } },
  { name: '사슴 엔젤클럽 루돌 씨', avatar: { animal: 'deer', fur: '#d8b08c', accent: '#fbefe0', outfit: '#7fa98b' } },
]
const TRADERS: Npc[] = [
  { name: '도토리 회계사무소 쳇 총무', avatar: { animal: 'hamster', fur: '#f3d6a8', accent: '#ffffff', outfit: '#c7b8e8' } },
  { name: '멍멍 물류 바둑 과장', avatar: { animal: 'dog', fur: '#f1e3cf', accent: '#8a6d55', outfit: '#f0a8a0' } },
]
const NEIGHBORS: Npc[] = [
  { name: '옆 골목 빵집 호두 사장', avatar: { animal: 'hamster', fur: '#e9c9a0', accent: '#fff6e8', outfit: '#f4d58d' } },
  { name: '길 건너 찻집 단풍 사장', avatar: { animal: 'deer', fur: '#c99b78', accent: '#f6e6d4', outfit: '#e8a5a5' } },
]

function newId(g: GameState, prefix: string): string {
  g.nextId += 1
  return `${prefix}${g.nextId}`
}

function investOffer(g: GameState): Offer {
  const npc = pick(g, INVESTORS)
  const amount = Math.max(300, Math.round((g.valuation * (0.12 + rand(g) * 0.15)) / 50) * 50)
  const fair = (amount / (g.valuation + amount)) * 100
  const equityPercent = Math.min(35, Math.max(3, Math.round(fair * (1 + rand(g) * 0.5) * 10) / 10))
  return {
    id: newId(g, 'o'),
    kind: 'invest',
    source: 'npc',
    fromName: npc.name,
    avatar: npc.avatar,
    amount,
    equityPercent,
    message: `가게가 마음에 들어요. ${amount.toLocaleString()}만원을 투자할 테니 지분 ${equityPercent}%를 주시겠어요?`,
  }
}

function staffingOffer(g: GameState): Offer | null {
  const free = EMPLOYEES.filter((e) => !g.staff.some((s) => s.defId === e.id))
  if (free.length === 0) return null
  const emp = pick(g, free)
  const npc = pick(g, NEIGHBORS)
  const months = randInt(g, 2, 4)
  const monthlyFee = Math.round((emp.salary * 0.75) / 5) * 5
  return {
    id: newId(g, 'o'),
    kind: 'staffing',
    source: 'npc',
    fromName: npc.name,
    avatar: npc.avatar,
    employeeId: emp.id,
    months,
    monthlyFee,
    message: `우리 가게가 한가해서요. ${emp.role} ${josa(emp.name, '을', '를')} ${months}개월 동안 월 ${monthlyFee}만원에 보내 드릴까요?`,
  }
}

function swapOffer(g: GameState): Offer {
  const npc = pick(g, NEIGHBORS)
  const inStock = INGREDIENTS.filter((i) => (g.stock[i.id] ?? 0) >= 40)
  const give = pick(g, inStock.length > 0 ? inStock : INGREDIENTS)
  const receive = pick(
    g,
    INGREDIENTS.filter((i) => i.id !== give.id),
  )
  const giveQty = Math.min(randInt(g, 4, 12) * 10, Math.max(40, Math.floor((g.stock[give.id] ?? 0) / 10) * 10))
  const ratio = ingredientPrice(g, give.id) / ingredientPrice(g, receive.id)
  const receiveQty = Math.max(10, Math.round((giveQty * ratio * (0.9 + rand(g) * 0.5)) / 10) * 10)
  return {
    id: newId(g, 'o'),
    kind: 'swap',
    source: 'npc',
    fromName: npc.name,
    avatar: npc.avatar,
    give: { ingredientId: give.id, qty: giveQty },
    receive: { ingredientId: receive.id, qty: receiveQty },
    message: `${josa(give.name, '이', '가')} 급하게 필요해요. ${give.name} ${giveQty}개를 주시면 ${receive.name} ${receiveQty}개를 드릴게요.`,
  }
}

function tradeOffer(g: GameState): Offer {
  const npc = pick(g, TRADERS)
  const menu = menuById[pick(g, g.unlockedMenus)]
  const qtyPerMonth = randInt(g, 6, 16) * 10 * (1 + g.officeLevel)
  const months = randInt(g, 3, 6)
  const payPerMonth = Math.round(qtyPerMonth * menu.price * (0.75 + rand(g) * 0.25))
  const penalty = Math.round(payPerMonth * 1.5)
  return {
    id: newId(g, 'o'),
    kind: 'trade',
    source: 'npc',
    fromName: npc.name,
    avatar: npc.avatar,
    menuId: menu.id,
    qtyPerMonth,
    months,
    payPerMonth,
    penalty,
    message: `사무실 간식으로 ${josa(menu.name, '을', '를')} 매달 ${qtyPerMonth}개씩 ${months}개월 동안 받고 싶어요. 한 달에 ${payPerMonth}만원 드릴게요.`,
  }
}

/** 이번 달 방문자를 새로 채웁니다(지난달 방문자는 돌아갑니다). */
export function generateVisitors(g: GameState): void {
  const list: Visitor[] = []
  const lv = levelOf(g)
  const regular = g.staff.filter((s) => !s.temp).length
  const free = EMPLOYEES.filter((e) => !g.staff.some((s) => s.defId === e.id))

  if (regular < lv.maxStaff && free.length > 0 && (g.turn === 0 || rand(g) < 0.5)) {
    const emp = pick(g, free)
    list.push({ id: newId(g, 'v'), type: 'applicant', name: emp.name, avatar: emp.look, employeeId: emp.id, met: false })
  }

  const offers: Offer[] = []
  if (g.turn >= 4) {
    const low = runway(g)
    const chance = 0.1 + (low !== null && low < 4 ? 0.1 : 0) + (g.valuation > 4000 ? 0.05 : 0)
    if (rand(g) < chance) offers.push(investOffer(g))
  }
  if (g.turn >= 2 && rand(g) < 0.15) offers.push(tradeOffer(g))
  if (g.turn >= 1 && rand(g) < 0.15) offers.push(swapOffer(g))
  if (g.turn >= 3 && rand(g) < 0.1) {
    const offer = staffingOffer(g)
    if (offer) offers.push(offer)
  }
  for (const offer of offers.slice(0, 3 - list.length)) {
    list.push({ id: newId(g, 'v'), type: 'offer', name: offer.fromName, avatar: offer.avatar, offer, met: false })
  }
  g.visitors = list
}

/** 다른 플레이어가 보낸 제안을 방문자로 세웁니다(2차 커뮤니티 연결 지점). */
export function addOfferVisitor(g: GameState, offer: Offer): void {
  if (g.visitors.length >= 4) return
  g.visitors.push({ id: newId(g, 'v'), type: 'offer', name: offer.fromName, avatar: offer.avatar, offer, met: false })
}

/** 분기가 바뀔 때 대형 이벤트를 하나 뽑아 시작합니다. */
export function rollQuarterEvent(g: GameState): void {
  const diff = difficultyOf(g)
  const season = seasonOf(g.turn)
  const pool = EVENTS.filter(
    (e) =>
      (!e.seasons || e.seasons.includes(season)) &&
      (e.minTier ?? 0) <= diff.tier &&
      !g.events.some((a) => a.id === e.id),
  )
  const chosen = pickWeighted(g, pool, (e) => e.weight * (e.tone === 'bad' ? diff.badEventBias : 1))
  if (!chosen) return
  const sev = chosen.tone === 'bad' ? diff.eventSeverity : 1
  const fx = chosen.effects
  if (fx.cashDelta) g.cash = Math.round((g.cash + fx.cashDelta * sev) * 10) / 10
  if (fx.trustDelta) g.trust = Math.min(100, Math.max(0, g.trust + fx.trustDelta * sev))
  if (fx.awarenessDelta) g.awareness = Math.min(120, Math.max(0, g.awareness + fx.awarenessDelta))
  if (fx.rentMult) g.rentMult *= 1 + (fx.rentMult - 1) * sev
  g.events.push({ id: chosen.id, monthsLeft: Math.max(1, chosen.duration) })
  g.announce = chosen.id
}

export function describeOffer(offer: Offer): string {
  switch (offer.kind) {
    case 'invest':
      return `투자 ${offer.amount.toLocaleString()}만원 ↔ 지분 ${offer.equityPercent}%`
    case 'staffing':
      return `${employeeById[offer.employeeId].name} ${offer.months}개월 파견 · 월 ${offer.monthlyFee}만원`
    case 'swap':
      return `${ingredientById[offer.give.ingredientId].name} ${offer.give.qty} → ${ingredientById[offer.receive.ingredientId].name} ${offer.receive.qty}`
    case 'trade':
      return `${menuById[offer.menuId].name} 월 ${offer.qtyPerMonth}개 × ${offer.months}개월 · 월 ${offer.payPerMonth}만원`
  }
}

export const OFFER_LABEL: Record<Offer['kind'], string> = {
  invest: '투자 제안',
  staffing: '인력 지원',
  swap: '자원 교환',
  trade: '납품 계약',
}
