// 한 달 경영 계산. 화면과 무관한 순수 로직입니다.
import {
  aiToolById,
  BADGES,
  difficultyById,
  employeeById,
  eventById,
  industryById,
  INGREDIENTS,
  ingredientById,
  menuById,
} from '../../data'
import type {
  Bottleneck,
  DifficultyDef,
  GameState,
  MenuDef,
  MonthRecord,
  MonthReport,
  OfficeLevel,
  Season,
  Stock,
} from '../types'
import { josa } from '../josa'
import { analyzeLayout, TAKEOUT, type LayoutAnalysis } from './layout'

export { TAKEOUT }
import { rand } from './rng'
import { perksOf } from './perks'

/** 손님 1명이 평균적으로 사는 메뉴 개수 */
export const ITEMS_PER_CUSTOMER = 1.5
/** 대표가 직접 뛰는 기본 처리량 */
export const FOUNDER = { make: 320, serve: 320, warmth: 6 }
/** 좌석 1개가 한 달에 받는 손님 수 */
export const SEAT_TURNS = 60
/** 대표가 직접 서빙을 도울 때 늘어나는 처리량 */
export const HELP_SERVE = 250
/** AI-감성 황금비율 구간 */
export const GOLDEN = { lo: 0.3, hi: 0.5, over: 0.7 }
export const TOTAL_TURNS = 60

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
const SEASON_DEMAND: Record<Season, number> = { spring: 1.05, summer: 1, autumn: 1, winter: 0.92 }
export const SEASON_NAME: Record<Season, string> = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const round1 = (v: number) => Math.round(v * 10) / 10

export function seasonOf(turn: number): Season {
  return SEASONS[Math.floor((turn % 12) / 3)]
}

/** 게임은 3월(봄)에 시작합니다. */
export function calendar(turn: number) {
  const season = seasonOf(turn)
  const year = Math.floor(turn / 12) + 1
  const month = ((turn + 2) % 12) + 1
  return { year, month, season, label: `${year}년차 ${month}월`, seasonName: SEASON_NAME[season] }
}

export function levelOf(g: GameState): OfficeLevel {
  return industryById[g.industryId].officeLevels![g.officeLevel]
}

/** 이번 매장에서 한 달에 쓸 수 있는 행동력(뱃지 보상 포함) */
export function maxEnergy(g: GameState): number {
  return levelOf(g).energy + perksOf(g).energy
}

/** 대출 월 이자율(뱃지 보상 포함, 최소 0.3%) */
export function loanRateOf(g: GameState): number {
  return Math.max(0.003, difficultyOf(g).loanRate - perksOf(g).loanRate)
}

/** 이 매장에서 AI 도구를 몇 대까지 들일 수 있는지 */
export function aiLimit(g: GameState, toolId: string): number {
  const max = aiToolById[toolId]?.max ?? 1
  return Math.min(max, g.officeLevel + 2)
}

export function nextLevelOf(g: GameState): OfficeLevel | null {
  return industryById[g.industryId].officeLevels![g.officeLevel + 1] ?? null
}

export function difficultyOf(g: GameState): DifficultyDef {
  return difficultyById[g.difficultyId]
}

export function layoutOf(g: GameState): LayoutAnalysis {
  const lv = levelOf(g)
  return analyzeLayout(lv.w, lv.h, g.furniture)
}

export interface EventMods {
  demandMult: number
  priceMult: Record<string, number>
  appealMult: Record<string, number>
}

/** 진행 중인 이벤트 효과를 합칩니다. 나쁜 효과는 난이도 강도만큼 세집니다. */
export function eventMods(g: GameState): EventMods {
  const sev = difficultyOf(g).eventSeverity
  const mods: EventMods = { demandMult: 1, priceMult: {}, appealMult: {} }
  for (const active of g.events) {
    const def = eventById[active.id]
    if (!def) continue
    const fx = def.effects
    if (fx.demandMult !== undefined) {
      mods.demandMult *= fx.demandMult < 1 ? Math.max(0.4, 1 - (1 - fx.demandMult) * sev) : fx.demandMult
    }
    for (const [id, m] of Object.entries(fx.ingredientPriceMult ?? {})) {
      mods.priceMult[id] = (mods.priceMult[id] ?? 1) * (m > 1 ? 1 + (m - 1) * sev : m)
    }
    for (const [id, m] of Object.entries(fx.menuAppealMult ?? {})) {
      mods.appealMult[id] = (mods.appealMult[id] ?? 1) * m
    }
  }
  return mods
}

/** 고정비가 매달 오르는 난이도(헬)의 누적 배수 */
function creep(g: GameState): number {
  return Math.pow(1 + difficultyOf(g).fixedCostCreep, g.turn)
}

export function ingredientPrice(g: GameState, id: string, mods = eventMods(g)): number {
  const def = ingredientById[id]
  const season = def.seasonPrice?.[seasonOf(g.turn)] ?? 1
  return def.unitPrice * season * (mods.priceMult[id] ?? 1) * (1 - perksOf(g).ingredient)
}

export interface Capacity {
  humanMake: number
  humanServe: number
  aiMake: number
  aiServe: number
  makeCap: number
  serveCap: number
  seatCap: number
  /** AI 처리량 ÷ 전체 처리량 */
  automation: number
}

export function capacity(g: GameState, layout: LayoutAnalysis): Capacity {
  let humanMake = FOUNDER.make
  let humanServe = FOUNDER.serve
  for (const s of g.staff) {
    const def = employeeById[s.defId]
    const cond = 0.5 + 0.5 * (s.condition / 100)
    humanMake += def.make * cond
    humanServe += def.serve * cond
  }
  // 머신·카운터가 더 있으면 사람들이 기다리지 않고 동시에 일할 수 있어요.
  humanMake *= 1 + layout.makeBoost
  humanServe *= 1 + layout.serveBoost
  let aiMake = 0
  let aiServe = 0
  for (const id of g.aiTools) {
    aiMake += aiToolById[id].make
    aiServe += aiToolById[id].serve
  }
  const help = g.month.helped ? HELP_SERVE + (g.month.serveBonus ?? 0) : 0
  const human = humanMake + humanServe
  const ai = aiMake + aiServe
  return {
    humanMake,
    humanServe,
    aiMake,
    aiServe,
    makeCap: (humanMake + aiMake) * layout.makeEff,
    serveCap: (humanServe + aiServe + help) * layout.serveEff,
    seatCap: (layout.seats * SEAT_TURNS) / (1 - layout.takeout),
    automation: ai / Math.max(1, human + ai),
  }
}

/** 이번 달 예상 손님 수(운에 따른 흔들림 제외) */
export function expectedDemand(g: GameState, layout: LayoutAnalysis, mods = eventMods(g)): number {
  if (!layout.entryOpen) return 0
  const base = g.awareness * 13 + g.regulars * 2.5
  const variety = 1 + 0.02 * Math.max(0, g.activeMenus.length - 4)
  const trust = 0.7 + 0.6 * (g.trust / 100)
  return base * SEASON_DEMAND[seasonOf(g.turn)] * difficultyOf(g).demandMult * mods.demandMult * variety * trust
}

export interface Forecast {
  cap: Capacity
  /** 찾아올 손님 수 */
  demand: number
  /** 맞이할 수 있는 손님 수(네 값 중 가장 작은 값) */
  served: number
  /** 가장 먼저 막히는 곳 */
  tight: Bottleneck
  layout: LayoutAnalysis
}

/** 결산 전에 내다보는 이번 달 장사. 대표 자리 창과 할 일 목록이 같이 씁니다. */
export function forecastMonth(g: GameState): Forecast {
  const layout = layoutOf(g)
  const cap = capacity(g, layout)
  const demand = Math.round(expectedDemand(g, layout))
  const limits: [Bottleneck, number][] = [
    ['demand', demand],
    ['seats', cap.seatCap],
    ['make', cap.makeCap],
    ['serve', cap.serveCap],
  ]
  let tight: Bottleneck = layout.entryOpen ? 'demand' : 'blocked'
  let served = Infinity
  for (const [key, value] of limits) {
    if (value < served) {
      served = value
      if (layout.entryOpen) tight = key
    }
  }
  return { cap, demand, served: Math.round(served), tight, layout }
}

/** 판매 중인 메뉴별 주문 비중 */
export function menuShares(g: GameState, layout: LayoutAnalysis, mods = eventMods(g)): { menu: MenuDef; share: number }[] {
  const season = seasonOf(g.turn)
  const weighted = g.activeMenus
    .map((id) => menuById[id])
    .filter(Boolean)
    .map((menu) => {
      let weight = menu.appeal * (menu.seasonAppeal?.[season] ?? 1) * (mods.appealMult[menu.id] ?? 1)
      if (menu.kind === 'dessert') weight *= 1 + layout.dessertBoost
      return { menu, weight }
    })
  const total = weighted.reduce((sum, x) => sum + x.weight, 0)
  return weighted.map((x) => ({ menu: x.menu, share: total > 0 ? x.weight / total : 0 }))
}

export interface FixedCosts {
  rent: number
  salaries: number
  aiFees: number
  interest: number
  total: number
}

export function fixedCosts(g: GameState): FixedCosts {
  const diff = difficultyOf(g)
  const up = creep(g)
  const rent = levelOf(g).rent * diff.rentMult * g.rentMult * up * (1 - perksOf(g).rent)
  let salaries = 0
  for (const s of g.staff) salaries += s.temp ? s.temp.monthlyFee : employeeById[s.defId].salary * (s.salaryMult ?? 1) * up
  let aiFees = 0
  for (const id of g.aiTools) aiFees += aiToolById[id].monthly * up
  const interest = g.debt * loanRateOf(g)
  return {
    rent: round1(rent),
    salaries: round1(salaries),
    aiFees: round1(aiFees),
    interest: round1(interest),
    total: round1(rent + salaries + aiFees + interest),
  }
}

/** 런웨이(개월). 최근 흑자면 null(걱정 없음) */
export function runway(g: GameState): number | null {
  if (g.cash <= 0) return 0
  const recent = g.history.slice(-3)
  const burn = recent.length > 0 ? -recent.reduce((s, h) => s + h.profit, 0) / recent.length : fixedCosts(g).total
  if (burn <= 0) return null
  return Math.floor(g.cash / burn)
}

/** 은행에서 더 빌릴 수 있는 한도 */
export function creditLeft(g: GameState): number {
  return Math.max(0, Math.max(500, Math.round(g.valuation * 0.3)) - g.debt)
}

function needsFor(g: GameState, customers: number, layout: LayoutAnalysis, mods: EventMods): Stock {
  const needs: Stock = {}
  for (const { menu, share } of menuShares(g, layout, mods)) {
    const units = customers * ITEMS_PER_CUSTOMER * share
    for (const [id, qty] of Object.entries(menu.recipe)) needs[id] = (needs[id] ?? 0) + units * qty
  }
  for (const c of g.contracts) {
    const menu = menuById[c.menuId]
    for (const [id, qty] of Object.entries(menu.recipe)) needs[id] = (needs[id] ?? 0) + c.qtyPerMonth * qty
  }
  return needs
}

export interface OrderPlan {
  basis: 'ai' | 'naive'
  expectedCustomers: number
  needs: Stock
  order: Stock
  cost: number
}

/**
 * 자동 발주 추천량.
 * - 기본: 지난달 손님 수를 기준으로 넉넉히(계절·이벤트 변화를 한 박자 늦게 따라감)
 * - AI 발주 예측 보유: 이번 달 예상 손님 수를 기준으로 정확히
 */
export function suggestOrder(g: GameState): OrderPlan {
  const layout = layoutOf(g)
  const mods = eventMods(g)
  const cap = capacity(g, layout)
  const limit = Math.min(cap.seatCap, cap.makeCap, cap.serveCap)
  const hasForecast = g.aiTools.some((id) => aiToolById[id].forecast)
  const last = g.history[g.history.length - 1]
  let expected: number
  if (hasForecast) expected = Math.min(expectedDemand(g, layout, mods), limit) * 1.05
  else expected = Math.min(last ? last.demand : 280, limit * 1.1) * 1.2
  const needs = needsFor(g, expected, layout, mods)
  const order: Stock = {}
  let cost = 0
  for (const ing of INGREDIENTS) {
    const qty = Math.max(0, Math.ceil((needs[ing.id] ?? 0) - (g.stock[ing.id] ?? 0)))
    order[ing.id] = qty
    cost += qty * ingredientPrice(g, ing.id, mods)
  }
  return { basis: hasForecast ? 'ai' : 'naive', expectedCustomers: Math.round(expected), needs, order, cost: round1(cost) }
}

export function computeValuation(g: GameState): number {
  const recent = g.history.slice(-3)
  const avg = recent.length > 0 ? recent.reduce((s, h) => s + h.profit, 0) / recent.length : 0
  const multiple = 2.5 + g.trust / 40
  const assets = g.officeLevel * 600
  const value = Math.max(0, avg) * 12 * multiple + Math.max(0, g.cash) + g.regulars * 1.5 + assets - g.debt
  return Math.max(100, Math.round(value))
}

/** 조건을 채운 뱃지를 새로 지급하고 그 id 목록을 돌려줍니다. */
export function awardBadges(g: GameState): string[] {
  const got: string[] = []
  for (const badge of BADGES) {
    if (g.badges.some((b) => b.id === badge.id)) continue
    if (badge.check(g)) {
      g.badges.push({ id: badge.id, turn: g.turn })
      got.push(badge.id)
      // 바로 받는 보상: 축하금, 그리고 늘어난 행동력 최대치만큼 이번 달 행동력도 채워 줘요.
      if (badge.perk?.cash) g.cash = Math.round((g.cash + badge.perk.cash) * 10) / 10
      if (badge.perk?.energy) g.energy += badge.perk.energy
    }
  }
  return got
}

/**
 * 결산 전에 내다보는 이번 달 손익. 사본으로 결산을 돌려 보므로 g는 바뀌지 않습니다.
 * 손님 수의 운(±6%)은 뺀 값이라 실제 결산과 조금 다를 수 있어요.
 */
export function previewMonth(g: GameState): MonthReport {
  return settleMonth(structuredClone(g), 1)
}

/** 월말 결산. g를 직접 고치고 결산 보고서를 돌려줍니다. fixedNoise를 주면 운을 굴리지 않습니다(미리보기용). */
export function settleMonth(g: GameState, fixedNoise?: number): MonthReport {
  const layout = layoutOf(g)
  const mods = eventMods(g)
  const notes: string[] = []

  // 1) 재료 발주 (이번 달 초에 들어온 것으로 계산)
  const plan = g.order.mode === 'auto' ? suggestOrder(g).order : g.order.manual
  const purchased: Stock = {}
  let ingredientCost = 0
  for (const ing of INGREDIENTS) {
    const qty = Math.max(0, Math.round(plan[ing.id] ?? 0))
    purchased[ing.id] = qty
    ingredientCost += qty * ingredientPrice(g, ing.id, mods)
    g.stock[ing.id] = (g.stock[ing.id] ?? 0) + qty
  }

  // 2) 납품 계약 먼저 처리
  const cap = capacity(g, layout)
  let contractIncome = 0
  let penalties = 0
  let makeUsed = 0
  let trustDelta = 0
  const keep: typeof g.contracts = []
  for (const c of g.contracts) {
    const menu = menuById[c.menuId]
    const enough = Object.entries(menu.recipe).every(([id, qty]) => (g.stock[id] ?? 0) >= qty * c.qtyPerMonth)
    if (!enough) {
      penalties += c.penalty
      trustDelta -= 3
      notes.push(`${c.fromName} 납품을 못 지켜 위약금 ${c.penalty}만원을 냈어요.`)
      continue
    }
    for (const [id, qty] of Object.entries(menu.recipe)) g.stock[id] -= qty * c.qtyPerMonth
    contractIncome += c.payPerMonth
    makeUsed += c.qtyPerMonth / ITEMS_PER_CUSTOMER
    c.monthsLeft -= 1
    if (c.monthsLeft > 0) keep.push(c)
    else notes.push(`${c.fromName} 납품 계약을 끝까지 지켰어요.`)
  }
  g.contracts = keep

  // 3) 손님 수: 수요와 세 가지 처리능력 중 가장 작은 값
  const noise = fixedNoise ?? 0.94 + rand(g) * 0.12
  const demand = Math.round(expectedDemand(g, layout, mods) * noise)
  const makeCap = Math.max(0, cap.makeCap - makeUsed)
  const limits: [Bottleneck, number][] = [
    ['demand', demand],
    ['seats', cap.seatCap],
    ['make', makeCap],
    ['serve', cap.serveCap],
  ]
  let bottleneck: Bottleneck = 'demand'
  let served = Infinity
  for (const [key, value] of limits) {
    if (value < served) {
      served = value
      bottleneck = key
    }
  }
  served = Math.max(0, Math.floor(served))
  if (!layout.entryOpen) bottleneck = 'blocked'

  // 4) 메뉴별 판매 (비싼 메뉴부터 재료를 씀)
  const shares = menuShares(g, layout, mods).sort((a, b) => b.menu.price - a.menu.price)
  const sales: MonthReport['sales'] = []
  let wantedTotal = 0
  let soldTotal = 0
  let revenue = 0
  const golden = cap.automation >= GOLDEN.lo && cap.automation <= GOLDEN.hi
  const priceMult = (1 + layout.priceBonus) * (1 + g.quality) * (golden ? 1.06 : 1)
  for (const { menu, share } of shares) {
    const wanted = Math.round(served * ITEMS_PER_CUSTOMER * share)
    let possible = wanted
    for (const [id, qty] of Object.entries(menu.recipe)) {
      possible = Math.min(possible, Math.floor((g.stock[id] ?? 0) / qty))
    }
    const sold = Math.max(0, possible)
    for (const [id, qty] of Object.entries(menu.recipe)) g.stock[id] -= sold * qty
    wantedTotal += wanted
    soldTotal += sold
    revenue += sold * menu.price * priceMult
    sales.push({ menuId: menu.id, sold, wanted })
  }
  const stockoutRatio = wantedTotal > 0 ? 1 - soldTotal / wantedTotal : 0
  const satisfied = served * (1 - stockoutRatio)

  // 5) 남은 신선 재료 폐기
  const wasted: Stock = {}
  let wasteValue = 0
  for (const ing of INGREDIENTS) {
    if (!ing.perishable) continue
    const left = g.stock[ing.id] ?? 0
    // 창고를 정리한 달에는 일부를 다음 달로 살려요.
    const kept = Math.floor(left * (g.month.tidy ?? 0))
    const lost = left - kept
    g.stock[ing.id] = kept
    if (lost > 0) {
      wasted[ing.id] = lost
      wasteValue += lost * ingredientPrice(g, ing.id, mods)
    }
  }

  // 6) 비용과 순이익
  const fixed = fixedCosts(g)
  revenue = round1(revenue)
  ingredientCost = round1(ingredientCost)
  const profit = round1(
    revenue + contractIncome - fixed.rent - fixed.salaries - fixed.aiFees - fixed.interest - ingredientCost - penalties,
  )
  g.cash = round1(g.cash + profit)

  // 7) 신뢰도
  const realStaff = g.staff
  const avgCond = realStaff.length > 0 ? realStaff.reduce((s, x) => s + x.condition, 0) / realStaff.length : 60
  const avgWarmth =
    (FOUNDER.warmth + realStaff.reduce((s, x) => s + employeeById[x.defId].warmth, 0)) / (realStaff.length + 1)
  trustDelta += ((avgCond - 55) / 45) * 2
  trustDelta += (avgWarmth - 6) * 0.4
  trustDelta += layout.trustBonus
  trustDelta -= stockoutRatio * 18
  const overflow = demand > 0 ? Math.max(0, demand - served) / demand : 0
  trustDelta -= overflow * 6
  if (cap.automation >= GOLDEN.over) trustDelta -= 4
  else if (cap.automation > GOLDEN.hi) trustDelta -= 1.2
  else if (golden) trustDelta += 1.5
  if (g.month.helped) trustDelta += 1
  trustDelta += (60 - g.trust) * 0.03
  trustDelta = round1(trustDelta)
  g.trust = clamp(round1(g.trust + trustDelta), 0, 100)

  if (stockoutRatio > 0.08) notes.push('재료가 모자라 품절된 메뉴가 있었어요.')
  if (overflow > 0.2) notes.push('손님이 많이 왔지만 다 받지 못해 돌아간 분들이 있어요.')
  if (cap.automation >= GOLDEN.over) notes.push('"로봇만 있어서 좀 썰렁해요"라는 말이 들려요.')
  else if (golden) notes.push('사람의 온기와 기계의 속도가 잘 어우러진 달이었어요.')

  // 8) 단골·인지도
  const regularsBefore = g.regulars
  const gain = satisfied * 0.04 * Math.pow(g.trust / 100, 1.5)
  const churn = g.regulars * (0.06 + Math.max(0, 50 - g.trust) / 250)
  g.regulars = Math.max(0, Math.round(g.regulars + gain - churn))
  g.awareness = clamp(round1(g.awareness - (g.awareness - 15) * 0.06 + Math.min(3, g.regulars / 150) + layout.buzz), 0, 120)

  // 9) 직원 컨디션
  const rawLimit = Math.max(1, Math.min(cap.makeCap, cap.serveCap))
  const load = clamp(served / rawLimit, 0, 1.2)
  const stay: typeof g.staff = []
  for (const s of g.staff) {
    const def = employeeById[s.defId]
    s.condition = clamp(Math.round(s.condition - (4 + 9 * load) + layout.staffRest), 0, 100)
    s.monthsWorked += 1
    if (s.temp) {
      s.temp.monthsLeft -= 1
      if (s.temp.monthsLeft <= 0) {
        notes.push(`파견 온 ${josa(def.name, '이', '가')} 계약을 마치고 돌아갔어요.`)
        continue
      }
      stay.push(s)
      continue
    }
    s.lowStreak = s.condition < 20 ? s.lowStreak + 1 : 0
    if (s.lowStreak >= 2) {
      notes.push(`${josa(def.name, '이', '가')} 너무 지쳐서 그만뒀어요.`)
      g.trust = clamp(g.trust - 2, 0, 100)
      continue
    }
    if (s.condition < 20) notes.push(`${def.name}의 컨디션이 바닥이에요. 다음 달에도 이러면 그만둘 거예요.`)
    stay.push(s)
  }
  g.staff = stay

  // 10) 황금비율 연속 기록
  g.stats.goldenStreak = golden ? g.stats.goldenStreak + 1 : 0
  g.stats.bestGoldenStreak = Math.max(g.stats.bestGoldenStreak, g.stats.goldenStreak)

  // 11) 이벤트 남은 기간
  const ongoing: typeof g.events = []
  for (const e of g.events) {
    e.monthsLeft -= 1
    if (e.monthsLeft > 0) ongoing.push(e)
    else if (eventById[e.id]?.tone === 'bad' && g.cash >= 0) g.stats.crisesSurvived += 1
  }
  g.events = ongoing

  // 12) 기록
  const record: MonthRecord = {
    turn: g.turn,
    revenue,
    contractIncome,
    rent: fixed.rent,
    salaries: fixed.salaries,
    aiFees: fixed.aiFees,
    ingredientCost,
    wasteValue: round1(wasteValue),
    interest: fixed.interest,
    penalties,
    profit,
    cashAfter: g.cash,
    demand,
    served,
    bottleneck,
    stockoutRatio,
    automation: cap.automation,
    trust: g.trust,
    regulars: g.regulars,
    awareness: g.awareness,
    valuation: 0,
    serveEff: layout.serveEff,
    makeEff: layout.makeEff,
  }
  g.history.push(record)
  g.valuation = computeValuation(g)
  record.valuation = g.valuation
  g.month = { helped: false, promos: 0 }
  g.phase = 'settled'
  const newBadges = awardBadges(g)

  return {
    ...record,
    trustDelta,
    regularsDelta: g.regulars - regularsBefore,
    sales,
    purchased,
    wasted,
    notes,
    newBadges,
    golden,
  }
}
