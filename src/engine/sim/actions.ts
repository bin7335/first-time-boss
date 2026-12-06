// 플레이어(와 봇)가 할 수 있는 모든 행동. 전부 g를 직접 고치는 순수 함수입니다.
import { aiToolById, difficultyById, employeeById, furnitureById, industryById, INGREDIENTS, MENUS, menuById } from '../../data'
import { josa, josaRo } from '../josa'
import type { AvatarLook, GameState, Grade, Placed, StaffMember } from '../types'
import { aiLimit, awardBadges, computeValuation, creditLeft, difficultyOf, levelOf, maxEnergy, nextLevelOf, settleMonth, TOTAL_TURNS } from './economy'
import { perksOf } from './perks'
import { ENERGY_COST, PROMO_COST, type EnergyAction } from './energy'
import { canPlace, starterLayout } from './layout'
import { PLAY } from './play'
import { rollInbox, settleInbox } from './inbox'
import { generateVisitors, rollQuarterEvent } from './visitors'

export type Result = { ok: true; message?: string } | { ok: false; reason: string }
const ok = (message?: string): Result => ({ ok: true, message })
const fail = (reason: string): Result => ({ ok: false, reason })

export { PROMO_COST }
const RESCUE_BUFFER = 500

function uid(g: GameState, prefix: string): string {
  g.nextId += 1
  return `${prefix}${g.nextId}`
}

/** 행동력을 씁니다. 모자라면 쓰지 않고, 이유를 돌려줍니다. */
function spend(g: GameState, action: EnergyAction): Result | null {
  const cost = ENERGY_COST[action]
  if (g.energy < cost) return fail(`행동력이 모자라요. (필요 ${cost} · 남은 ${g.energy}) 결산하면 다시 가득 차요.`)
  g.energy -= cost
  // 일을 하나 마칠 때마다 전화·메신저·컴플레인이 들어올 수 있어요.
  rollInbox(g)
  return null
}

// ───────── 새 게임 ─────────

export interface NewGameOptions {
  companyName: string
  pitchLine: string
  founder: AvatarLook
  industryId: string
  difficultyId: string
  seed: number
}

export function newGame(opts: NewGameOptions): GameState {
  const diff = difficultyById[opts.difficultyId]
  const lv = industryById[opts.industryId].officeLevels![0]
  const starters = MENUS.filter((m) => m.unlockOrder === 0).map((m) => m.id)
  const g: GameState = {
    version: 1,
    rngState: opts.seed | 0,
    nextId: 0,
    companyName: opts.companyName,
    pitchLine: opts.pitchLine,
    founder: opts.founder,
    industryId: opts.industryId,
    difficultyId: opts.difficultyId,
    turn: 0,
    phase: 'explore',
    finalSeen: false,
    cash: diff.startCash,
    debt: 0,
    equity: { founder: 100 },
    investors: [],
    valuation: 0,
    energy: lv.energy,
    officeLevel: 0,
    rentMult: 1,
    awareness: 20,
    regulars: 0,
    trust: 55,
    rdPoints: 0,
    quality: 0,
    unlockedMenus: starters,
    activeMenus: starters.slice(0, lv.menuSlots),
    stock: { bean: 300, tea: 80, flour: 100, milk: 0, butter: 0, fruit: 0 },
    order: { mode: 'auto', manual: Object.fromEntries(INGREDIENTS.map((i) => [i.id, 0])) },
    staff: [],
    aiTools: [],
    furniture: [],
    visitors: [],
    contracts: [],
    events: [],
    announce: null,
    month: { helped: false, promos: 0 },
    history: [],
    badges: [],
    stats: {
      hires: 0,
      furnitureBought: 0,
      aiAdopted: 0,
      goldenStreak: 0,
      bestGoldenStreak: 0,
      crisesSurvived: 0,
      everBorrowed: false,
      rescuesUsed: 0,
    },
  }
  g.furniture = starterLayout(lv.w, lv.h, () => uid(g, 'f'))
  g.valuation = computeValuation(g)
  generateVisitors(g)
  return g
}

// ───────── 행동력을 쓰는 행동 5종 ─────────

/** grade는 미니게임(간식 짝 맞추기) 결과. 없으면 기본 효과만 납니다. */
export function careStaff(g: GameState, staffUid: string, grade?: Grade): Result {
  const s = g.staff.find((x) => x.uid === staffUid)
  if (!s) return fail('직원을 찾을 수 없어요.')
  if (s.condition >= 95) return fail('이미 컨디션이 아주 좋아요.')
  const short = spend(g, 'care')
  if (short) return short
  const gain = PLAY.care[grade ?? 'poor'].condition
  s.condition = Math.min(100, s.condition + gain)
  s.lowStreak = 0
  const snack = grade && grade !== 'poor' ? '커피와 간식을' : '커피를'
  return ok(`${employeeById[s.defId].name}에게 ${snack} 건넸어요. 컨디션 +${gain}`)
}

/** 매장 단계별 품질 상한. 큰 매장일수록 레시피를 더 다듬을 수 있어요. */
export const QUALITY_CAP = [0.3, 0.35, 0.4]

export function qualityCap(g: GameState): number {
  return QUALITY_CAP[Math.min(g.officeLevel, QUALITY_CAP.length - 1)]
}

const addQuality = (g: GameState, amount: number) => {
  g.quality = Math.max(g.quality, Math.min(qualityCap(g), Math.round((g.quality + amount) * 100) / 100))
}

/** 연구 한 번. 두 번째마다 신메뉴가 나오고, 더 만들 메뉴가 없으면 품질이 오릅니다. */
function research(g: GameState): string {
  g.rdPoints += 1
  if (g.rdPoints % 2 !== 0) return '신메뉴를 연구했어요. 한 번 더 하면 결과가 나와요.'
  const next = MENUS.filter((m) => !g.unlockedMenus.includes(m.id)).sort((a, b) => a.unlockOrder - b.unlockOrder)[0]
  if (next) {
    g.unlockedMenus.push(next.id)
    if (g.activeMenus.length < levelOf(g).menuSlots) {
      g.activeMenus.push(next.id)
      return `신메뉴 완성! ${next.emoji} ${next.name}`
    }
    return `신메뉴 완성! ${next.emoji} ${next.name} · 메뉴판이 꽉 차서 쉬는 중이에요. 메뉴판에서 바꿔 걸어 주세요.`
  }
  if (g.quality >= qualityCap(g)) {
    return nextLevelOf(g) ? '레시피는 지금 매장에서 다듬을 만큼 다듬었어요. 매장을 넓히면 더 올릴 수 있어요.' : '레시피가 더 다듬을 곳 없이 완벽해요!'
  }
  addQuality(g, 0.03)
  return '레시피를 다듬어 품질이 올랐어요. 판매가 +3%'
}

/** grade는 미니게임 결과. 없으면(건너뛰기·봇) 보너스 없이 기본 효과만 납니다. */
export function developMenu(g: GameState, grade?: Grade): Result {
  const short = spend(g, 'develop')
  if (short) return short
  const bonus = PLAY.menu[grade ?? 'poor']
  const notes: string[] = []
  for (let i = 0; i < bonus.steps; i++) notes.push(research(g))
  if (bonus.quality > 0) {
    addQuality(g, bonus.quality)
    notes.push(`손맛이 좋아 품질 +${Math.round(bonus.quality * 100)}%`)
  }
  // 한 번에 두 번 연구했으면 마지막 결과만 알려 줍니다.
  return ok(bonus.steps > 1 ? `연구가 아주 잘 풀렸어요(2번 효과)! ${notes[notes.length - 1]}` : notes.join(' · '))
}

export function promote(g: GameState, grade?: Grade): Result {
  if (g.cash < PROMO_COST) return fail(`홍보비 ${PROMO_COST}만원이 부족해요.`)
  const short = spend(g, 'promo')
  if (short) return short
  g.cash -= PROMO_COST
  const gain = Math.round(9 * (1 - g.awareness / 140) * PLAY.promo[grade ?? 'poor'] * (1 + perksOf(g).promo) * 10) / 10
  g.awareness = Math.min(120, Math.round((g.awareness + gain) * 10) / 10)
  g.month.promos += 1
  return ok(`전단지를 돌렸어요. 인지도 +${gain} (홍보비 ${PROMO_COST}만원)`)
}

export function helpServing(g: GameState, grade?: Grade): Result {
  if (g.month.helped) return fail('이번 달에는 이미 서빙을 돕고 있어요.')
  const short = spend(g, 'serve')
  if (short) return short
  g.month.helped = true
  const bonus = PLAY.serve[grade ?? 'poor']
  if (bonus.capacity > 0) g.month.serveBonus = bonus.capacity
  g.cash += bonus.tip
  const extra = bonus.tip > 0 ? ` 손님이 팁 ${bonus.tip}만원을 두고 갔어요!` : ''
  return ok(`이번 달은 대표가 직접 서빙을 도와요. 서빙 처리량과 신뢰도가 올라요.${extra}`)
}

/** grade는 미니게임(재료 짝 잇기) 결과. 월말에 버려질 신선 재료 일부를 다음 달로 살려요. */
export function tidyStorage(g: GameState, grade?: Grade): Result {
  if (g.month.tidy) return fail('이번 달에는 이미 창고를 정리했어요.')
  const short = spend(g, 'tidy')
  if (short) return short
  const keep = PLAY.tidy[grade ?? 'poor']
  g.month.tidy = keep
  return ok(`창고를 정리했어요. 이번 달에 남는 신선 재료 ${Math.round(keep * 100)}%를 다음 달로 살려요.`)
}

export function meetVisitor(g: GameState, visitorId: string): Result {
  const v = g.visitors.find((x) => x.id === visitorId)
  if (!v) return fail('방문자가 이미 돌아갔어요.')
  if (v.met) return ok()
  const short = spend(g, 'meet')
  if (short) return short
  v.met = true
  return ok()
}

// ───────── 방문자 응답 ─────────

function removeVisitor(g: GameState, visitorId: string) {
  g.visitors = g.visitors.filter((v) => v.id !== visitorId)
}

export function dismissVisitor(g: GameState, visitorId: string): Result {
  removeVisitor(g, visitorId)
  return ok('정중히 돌려보냈어요.')
}

/** 면접 미니게임 결과를 적어 둡니다. 채용할 때 조건(첫 컨디션·월급)에 반영돼요. */
export function interviewApplicant(g: GameState, visitorId: string, grade: Grade): Result {
  const v = g.visitors.find((x) => x.id === visitorId)
  if (!v || v.type !== 'applicant' || !v.employeeId) return fail('면접자가 없어요.')
  if (!v.met) return fail('먼저 이야기를 나눠 보세요.')
  if (v.interview) return fail('면접은 이미 봤어요.')
  v.interview = grade
  return ok()
}

export function hireApplicant(g: GameState, visitorId: string): Result {
  const v = g.visitors.find((x) => x.id === visitorId)
  if (!v || v.type !== 'applicant' || !v.employeeId) return fail('면접자가 없어요.')
  if (!v.met) return fail('먼저 이야기를 나눠 보세요.')
  if (g.staff.filter((s) => !s.temp).length >= levelOf(g).maxStaff) return fail('직원 정원이 찼어요. 매장을 넓히면 더 뽑을 수 있어요.')
  const terms = PLAY.interview[v.interview ?? 'poor']
  g.staff.push({
    uid: uid(g, 's'),
    defId: v.employeeId,
    condition: terms.condition,
    lowStreak: 0,
    monthsWorked: 0,
    ...(terms.salaryMult !== 1 ? { salaryMult: terms.salaryMult } : {}),
  })
  g.stats.hires += 1
  removeVisitor(g, visitorId)
  awardBadges(g)
  return ok(`${josa(v.name, '이', '가')} 새 식구가 됐어요!`)
}

export function acceptOffer(g: GameState, visitorId: string): Result {
  const v = g.visitors.find((x) => x.id === visitorId)
  const offer = v?.offer
  if (!v || !offer) return fail('제안이 없어요.')
  if (!v.met) return fail('먼저 이야기를 나눠 보세요.')
  let message = ''
  switch (offer.kind) {
    case 'invest': {
      g.cash += offer.amount
      g.equity.founder = Math.round(g.equity.founder * (1 - offer.equityPercent / 100) * 10) / 10
      g.investors.push({
        name: offer.fromName,
        avatar: offer.avatar,
        source: offer.source,
        amount: offer.amount,
        equityPercent: offer.equityPercent,
        turn: g.turn,
      })
      message = `투자금 ${offer.amount.toLocaleString()}만원이 들어왔어요. 내 지분은 ${g.equity.founder}%가 됐어요.`
      break
    }
    case 'staffing': {
      if (g.staff.length >= levelOf(g).maxStaff + 1) return fail('더 받을 자리가 없어요.')
      if (g.staff.some((s) => s.defId === offer.employeeId)) return fail('이미 함께 일하고 있어요.')
      g.staff.push({
        uid: uid(g, 's'),
        defId: offer.employeeId,
        condition: 85,
        lowStreak: 0,
        monthsWorked: 0,
        temp: { monthsLeft: offer.months, monthlyFee: offer.monthlyFee },
      })
      message = `${josa(employeeById[offer.employeeId].name, '이', '가')} ${offer.months}개월 동안 도와주러 왔어요.`
      break
    }
    case 'swap': {
      if ((g.stock[offer.give.ingredientId] ?? 0) < offer.give.qty) return fail('내줄 재료가 모자라요.')
      g.stock[offer.give.ingredientId] -= offer.give.qty
      g.stock[offer.receive.ingredientId] = (g.stock[offer.receive.ingredientId] ?? 0) + offer.receive.qty
      message = '재료를 맞바꿨어요.'
      break
    }
    case 'trade': {
      if (!g.unlockedMenus.includes(offer.menuId)) return fail('아직 만들 줄 모르는 메뉴예요.')
      g.contracts.push({
        id: offer.id,
        fromName: offer.fromName,
        menuId: offer.menuId,
        qtyPerMonth: offer.qtyPerMonth,
        monthsLeft: offer.months,
        payPerMonth: offer.payPerMonth,
        penalty: offer.penalty,
      })
      message = `납품 계약을 맺었어요. ${menuById[offer.menuId].name} 재료를 넉넉히 준비해 두세요.`
      break
    }
  }
  removeVisitor(g, visitorId)
  awardBadges(g)
  return ok(message)
}

/** 석 달 넘게 함께한 직원을 갑자기 내보낼 때 주는 돈(한 달 치 월급). 파견 직원은 해당 없음 */
export function severancePay(s: StaffMember): number {
  if (s.temp || s.monthsWorked < 3) return 0
  return Math.round(employeeById[s.defId].salary * (s.salaryMult ?? 1))
}

export function fireStaff(g: GameState, staffUid: string): Result {
  const s = g.staff.find((x) => x.uid === staffUid)
  if (!s) return fail('직원을 찾을 수 없어요.')
  const pay = severancePay(s)
  g.cash -= pay
  if (pay > 0) g.trust = Math.max(0, g.trust - 1)
  g.staff = g.staff.filter((x) => x.uid !== staffUid)
  const name = employeeById[s.defId].name
  return ok(pay > 0 ? `${josa(name, '을', '를')} 해고했어요. 해고 수당으로 한 달 치 월급 ${pay}만원을 줬어요.` : `${josa(name, '을', '를')} 해고했어요.`)
}

// ───────── 무료 행동: 가구·AI 도구·메뉴·발주·확장·대출 ─────────

export function buyFurniture(g: GameState, defId: string, x: number, y: number, rot: 0 | 1): Result {
  const def = furnitureById[defId]
  const lv = levelOf(g)
  if ((def.minLevel ?? 0) > g.officeLevel) return fail('매장을 넓히면 들일 수 있어요.')
  if (g.cash < def.price) return fail('현금이 모자라요.')
  const placed: Placed = { uid: uid(g, 'f'), defId, x, y, rot }
  if (!canPlace(lv.w, lv.h, g.furniture, placed)) return fail('여기에는 놓을 수 없어요.')
  g.cash -= def.price
  g.furniture.push(placed)
  g.stats.furnitureBought += 1
  awardBadges(g)
  return ok(`${josa(def.name, '을', '를')} 들여놨어요.`)
}

export function moveFurniture(g: GameState, furnitureUid: string, x: number, y: number, rot: 0 | 1): Result {
  const cur = g.furniture.find((f) => f.uid === furnitureUid)
  const lv = levelOf(g)
  if (!cur) return fail('가구를 찾을 수 없어요.')
  const next: Placed = { ...cur, x, y, rot }
  if (!canPlace(lv.w, lv.h, g.furniture, next)) return fail('여기에는 놓을 수 없어요.')
  cur.x = x
  cur.y = y
  cur.rot = rot
  return ok()
}

export function sellFurniture(g: GameState, furnitureUid: string): Result {
  const cur = g.furniture.find((f) => f.uid === furnitureUid)
  if (!cur) return fail('가구를 찾을 수 없어요.')
  const def = furnitureById[cur.defId]
  if (def.required && g.furniture.filter((f) => f.defId === cur.defId).length <= 1) {
    return fail(`${josa(def.name, '은', '는')} 꼭 하나는 있어야 해요.`)
  }
  const refund = Math.floor(def.price / 2)
  g.cash += refund
  g.furniture = g.furniture.filter((f) => f.uid !== furnitureUid)
  return ok(`${josa(def.name, '을', '를')} 팔았어요. +${refund}만원`)
}

export function buyAiTool(g: GameState, toolId: string): Result {
  const def = aiToolById[toolId]
  const have = g.aiTools.filter((id) => id === toolId).length
  const limit = aiLimit(g, toolId)
  if (have >= limit) return fail(limit === 1 ? '이미 쓰고 있어요.' : `이 매장에는 ${limit}대까지 둘 수 있어요.`)
  if (g.cash < def.install) return fail('설치비가 모자라요.')
  g.cash -= def.install
  g.aiTools.push(toolId)
  g.stats.aiAdopted += 1
  awardBadges(g)
  return ok(
    have > 0
      ? `${def.name} 하나 더! 지금 ${have + 1}대, 매달 구독료 ${def.monthly * (have + 1)}만원이 나가요.`
      : `${def.name} 도입! 매달 구독료 ${def.monthly}만원이 나가요.`,
  )
}

export function cancelAiTool(g: GameState, toolId: string): Result {
  if (!g.aiTools.includes(toolId)) return fail('쓰고 있지 않아요.')
  // 여러 대를 쓰고 있으면 한 대만 해지해요.
  const at = g.aiTools.lastIndexOf(toolId)
  g.aiTools = g.aiTools.filter((_, i) => i !== at)
  const left = g.aiTools.filter((id) => id === toolId).length
  return ok(left > 0 ? `${aiToolById[toolId].name} 한 대를 해지했어요. ${left}대 남았어요.` : `${aiToolById[toolId].name} 구독을 해지했어요.`)
}

export function toggleMenu(g: GameState, menuId: string): Result {
  if (!g.unlockedMenus.includes(menuId)) return fail('아직 개발하지 않은 메뉴예요.')
  if (g.activeMenus.includes(menuId)) {
    if (g.activeMenus.length <= 1) return fail('메뉴가 하나는 있어야 해요.')
    g.activeMenus = g.activeMenus.filter((id) => id !== menuId)
    return ok()
  }
  if (g.activeMenus.length >= levelOf(g).menuSlots) return fail('메뉴판이 꽉 찼어요. 다른 메뉴를 먼저 내려 주세요.')
  g.activeMenus.push(menuId)
  return ok()
}

export function setOrderMode(g: GameState, mode: 'auto' | 'manual', seed?: Record<string, number>): Result {
  g.order.mode = mode
  if (mode === 'manual' && seed) g.order.manual = { ...seed }
  return ok()
}

export function setManualOrder(g: GameState, ingredientId: string, qty: number): Result {
  g.order.manual[ingredientId] = Math.max(0, Math.round(qty))
  return ok()
}

export function expandOffice(g: GameState): Result {
  const next = nextLevelOf(g)
  if (!next) return fail('이미 가장 큰 매장이에요.')
  if (g.cash < next.expandCost) return fail(`확장 비용 ${next.expandCost.toLocaleString()}만원이 필요해요.`)
  const before = levelOf(g)
  g.cash -= next.expandCost
  g.officeLevel += 1
  // 문이 가운데 아래에 있으므로, 기존 가구를 문 기준으로 같은 자리에 오도록 옮깁니다(새 공간은 뒤쪽·양옆에 생김).
  const dx = Math.floor((next.w - before.w) / 2)
  const dy = next.h - before.h
  g.furniture = g.furniture.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }))
  g.energy += Math.max(0, next.energy - before.energy)
  awardBadges(g)
  return ok(`${josaRo(next.name)} 넓혔어요! 가구를 다시 배치해 보세요.`)
}

export function borrow(g: GameState, amount: number): Result {
  if (amount <= 0) return fail('금액을 확인해 주세요.')
  if (amount > creditLeft(g)) return fail('대출 한도를 넘었어요.')
  g.cash += amount
  g.debt += amount
  g.stats.everBorrowed = true
  return ok(`${amount.toLocaleString()}만원을 빌렸어요. 갚을 때까지 매달 이자가 나가요.`)
}

export function repay(g: GameState, amount: number): Result {
  const pay = Math.min(amount, g.debt, Math.max(0, Math.floor(g.cash)))
  if (pay <= 0) return fail('갚을 수 있는 돈이 없어요.')
  g.cash -= pay
  g.debt -= pay
  return ok(`${pay.toLocaleString()}만원을 갚았어요.`)
}

// ───────── 결산과 달 넘기기 ─────────

export function settle(g: GameState) {
  settleInbox(g)
  return settleMonth(g)
}

export function rescueAmount(g: GameState): number {
  return Math.ceil((Math.max(0, -g.cash) + RESCUE_BUFFER) / 50) * 50
}

/** 긴급 투자를 받을 때 내줘야 하는 지분(%) — 급한 쪽이 불리합니다. */
export function rescueEquity(g: GameState): number {
  const amount = rescueAmount(g)
  const base = Math.max(g.valuation, amount * 2)
  return Math.min(45, Math.max(8, Math.round((amount / (base + amount)) * 130 * 10) / 10))
}

export function canRescue(g: GameState): boolean {
  const limit = difficultyOf(g).rescueLimit
  return limit === null || g.stats.rescuesUsed < limit
}

/** 결산 보고서를 닫은 뒤: 현금이 바닥났으면 구제 또는 폐업, 아니면 다음 달로. */
export function afterReport(g: GameState): void {
  if (g.cash < 0) {
    g.phase = canRescue(g) ? 'rescue' : 'bankrupt'
    return
  }
  advanceMonth(g)
}

export function rescueByLoan(g: GameState): Result {
  if (g.phase !== 'rescue') return fail('지금은 쓸 수 없어요.')
  const amount = rescueAmount(g)
  g.cash += amount
  g.debt += amount
  g.stats.everBorrowed = true
  g.stats.rescuesUsed += 1
  advanceMonth(g)
  return ok(`긴급 대출 ${amount.toLocaleString()}만원을 받았어요.`)
}

export function rescueByInvestment(g: GameState): Result {
  if (g.phase !== 'rescue') return fail('지금은 쓸 수 없어요.')
  const amount = rescueAmount(g)
  const equityPercent = rescueEquity(g)
  g.cash += amount
  g.equity.founder = Math.round(g.equity.founder * (1 - equityPercent / 100) * 10) / 10
  g.investors.push({
    name: '긴급 엔젤 투자자',
    avatar: { animal: 'owl', fur: '#b9a48c', accent: '#f6ead9', outfit: '#5b6b8c' },
    source: 'npc',
    amount,
    equityPercent,
    turn: g.turn,
  })
  g.stats.rescuesUsed += 1
  advanceMonth(g)
  return ok(`긴급 투자 ${amount.toLocaleString()}만원을 받았어요. 내 지분은 ${g.equity.founder}%가 됐어요.`)
}

export function advanceMonth(g: GameState): void {
  g.turn += 1
  g.energy = maxEnergy(g)
  g.month = { helped: false, promos: 0 }
  g.announce = null
  if (g.turn % 3 === 0) rollQuarterEvent(g)
  generateVisitors(g)
  g.valuation = computeValuation(g)
  awardBadges(g)
  g.phase = g.turn === TOTAL_TURNS && !g.finalSeen ? 'final' : 'explore'
}

/** 5년 성적표를 본 뒤 기록을 유지한 채 계속 운영합니다. */
export function continueEndless(g: GameState): void {
  g.finalSeen = true
  g.phase = 'explore'
}
