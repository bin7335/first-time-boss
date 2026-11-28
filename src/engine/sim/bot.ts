// 자동 플레이 봇. "평범하게 신경 써서 하는 플레이어"를 흉내 내어 난이도 수치를 검증하는 데 씁니다.
import { aiToolById, employeeById, menuById } from '../../data'
import type { GameState, Placed } from '../types'
import * as act from './actions'
import { capacity, creditLeft, fixedCosts, GOLDEN, layoutOf, levelOf, nextLevelOf, runway, TOTAL_TURNS } from './economy'
import { canAfford } from './energy'
import { analyzeLayout, canPlace } from './layout'

function automationWith(g: GameState, toolId: string): number {
  const probe: GameState = { ...g, aiTools: [...g.aiTools, toolId] }
  return capacity(probe, layoutOf(g)).automation
}

const SEAT_IDS = new Set(['table2', 'table4', 'sofa'])

/** 둘 수 있는 자리 후보. 좌석은 제조대에서 가까운 곳부터, 나머지는 창가(위쪽)부터 봅니다. */
function spots(g: GameState, defId: string): Placed[] {
  const lv = levelOf(g)
  const list: Placed[] = []
  for (const rot of [0, 1] as const)
    for (let y = 0; y < lv.h; y++)
      for (let x = 0; x < lv.w; x++) {
        const cand: Placed = { uid: 'probe', defId, x, y, rot }
        if (canPlace(lv.w, lv.h, g.furniture, cand)) list.push(cand)
      }
  const machine = g.furniture.find((p) => p.defId === 'machine')
  if (!machine || !SEAT_IDS.has(defId)) return list
  const far = (p: Placed) => Math.abs(p.x - machine.x) + Math.abs(p.y - machine.y)
  return list.sort((a, b) => far(a) - far(b))
}

/** 동선을 망치지 않는 빈자리를 찾아 가구를 삽니다(사람이라면 길을 막는 자리에 두지 않으니까요). */
function buyAt(g: GameState, defId: string): boolean {
  const lv = levelOf(g)
  const before = layoutOf(g)
  for (const cand of spots(g, defId).slice(0, 60)) {
    const after = analyzeLayout(lv.w, lv.h, [...g.furniture, cand])
    if (!after.entryOpen || after.blocked.length > before.blocked.length) continue
    if (after.makeEff < before.makeEff - 0.05 || after.serveEff < before.serveEff - 0.08) continue
    return act.buyFurniture(g, defId, cand.x, cand.y, cand.rot).ok
  }
  return false
}

function freeActions(g: GameState): void {
  const lv = levelOf(g)
  const last = g.history[g.history.length - 1]
  const layout = layoutOf(g)

  // 메뉴판: 비싸고 인기 있는 메뉴 위주로 채움
  const ranked = [...g.unlockedMenus].sort((a, b) => menuById[b].price * menuById[b].appeal - menuById[a].price * menuById[a].appeal)
  g.activeMenus = ranked.slice(0, lv.menuSlots)

  // 좌석이 병목이면 테이블 추가
  if (last?.bottleneck === 'seats' && g.cash > 400 && layout.crowd < 0.42) {
    if (!buyAt(g, 'table4')) buyAt(g, 'table2')
  }
  // 분위기·휴게
  if (g.cash > 900 && layout.ambience < 8 && layout.crowd < 0.42) buyAt(g, g.history.length % 2 === 0 ? 'lamp' : 'plant')
  if (g.staff.length >= 2 && layout.staffRest < 3 && g.cash > 600) buyAt(g, 'rest-chair')

  // AI 도구: 병목을 풀어 주되 자동화가 과해지지 않게
  const tryTool = (id: string, minCash: number) => {
    if (g.aiTools.includes(id) || g.cash < minCash) return
    if (automationWith(g, id) > GOLDEN.hi) return
    act.buyAiTool(g, id)
  }
  if (last) {
    if (g.turn > 4) tryTool('forecast', 700)
    if (last.bottleneck === 'serve') {
      tryTool('kiosk', 900)
      tryTool('serving-bot', 1400)
    }
    if (last.bottleneck === 'make') tryTool('robo-barista', 1600)
  }
  // 자동화가 과하면 가장 비싼 구독부터 해지
  if (capacity(g, layoutOf(g)).automation > GOLDEN.over) {
    const worst = [...g.aiTools].sort((a, b) => aiToolById[b].monthly - aiToolById[a].monthly)[0]
    if (worst) act.cancelAiTool(g, worst)
  }

  // 매장 확장: 여유 자금이 있고 지금 매장이 꽉 찼을 때
  const next = nextLevelOf(g)
  if (next && last && last.bottleneck !== 'demand' && g.cash > next.expandCost + 1500) act.expandOffice(g)

  // 급하면 대출, 여유 있으면 상환
  const fixed = fixedCosts(g).total
  if (g.cash < fixed * 1.2 && creditLeft(g) >= 300) act.borrow(g, Math.min(500, creditLeft(g)))
  if (g.debt > 0 && g.cash > fixed * 6) act.repay(g, Math.min(g.debt, Math.floor(g.cash - fixed * 5)))
}

function apActions(g: GameState): void {
  const lv = levelOf(g)
  const last = g.history[g.history.length - 1]
  const capacityBound = last ? last.bottleneck === 'make' || last.bottleneck === 'serve' : g.turn >= 1
  const fixed = fixedCosts(g).total

  // 방문자
  for (const v of [...g.visitors]) {
    if (!canAfford(g, 'meet')) break
    if (v.type === 'applicant' && v.employeeId) {
      const emp = employeeById[v.employeeId]
      const room = g.staff.filter((s) => !s.temp).length < lv.maxStaff
      if (room && capacityBound && g.cash > (fixed + emp.salary) * 3) {
        act.meetVisitor(g, v.id)
        act.hireApplicant(g, v.id)
      }
    } else if (v.offer) {
      const o = v.offer
      const rw = runway(g)
      const want =
        (o.kind === 'invest' && ((rw !== null && rw < 5) || o.equityPercent <= 10)) ||
        (o.kind === 'trade' && g.unlockedMenus.includes(o.menuId) && !capacityBound) ||
        (o.kind === 'staffing' && capacityBound && g.cash > o.monthlyFee * 4)
      if (want) {
        act.meetVisitor(g, v.id)
        act.acceptOffer(g, v.id)
      }
    }
  }

  // 지친 직원 챙기기
  for (const s of [...g.staff].sort((a, b) => a.condition - b.condition)) {
    if (!canAfford(g, 'care')) break
    if (s.condition < 45) act.careStaff(g, s.uid)
  }

  // 남은 행동력
  let guard = 0
  while (guard++ < 6) {
    const wantPromo = (!last || last.bottleneck === 'demand') && g.awareness < 90 && g.cash > 100 && g.month.promos < 2
    if (capacityBound && !g.month.helped && canAfford(g, 'serve')) act.helpServing(g)
    else if (wantPromo && canAfford(g, 'promo')) act.promote(g)
    else if (canAfford(g, 'develop')) act.developMenu(g)
    else break
  }
}

/** 한 달을 플레이하고 결산까지 마칩니다. 게임이 끝났으면 false */
export function botPlayMonth(g: GameState): boolean {
  if (g.phase !== 'explore') return false
  freeActions(g)
  apActions(g)
  act.settle(g)
  act.afterReport(g)
  // 위 함수들이 g.phase를 바꾸므로, 좁혀진 타입을 풀고 다시 읽습니다.
  const phase = (): GameState['phase'] => g.phase
  if (phase() === 'rescue') act.rescueByLoan(g)
  return phase() === 'explore'
}

export function runBot(difficultyId: string, seed: number, months = TOTAL_TURNS): GameState {
  const g = act.newGame({
    companyName: '봇 카페',
    pitchLine: '',
    founder: { animal: 'dog', fur: '#f1e3cf', accent: '#8a6d55', outfit: '#a7c7e7' },
    industryId: 'cafe',
    difficultyId,
    seed,
  })
  for (let i = 0; i < months; i++) if (!botPlayMonth(g)) break
  return g
}
