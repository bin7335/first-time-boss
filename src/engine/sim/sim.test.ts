import { describe, expect, it } from 'vitest'
import { BADGES, badgeById, FURNITURE, MENUS } from '../../data'
import type { GameState, Placed } from '../types'
import * as act from './actions'
import { capacity, fixedCosts, GOLDEN, layoutOf, levelOf, loanRateOf, maxEnergy, suggestOrder } from './economy'
import { analyzeLayout, canPlace, entryCell, findPath } from './layout'

function fresh(difficultyId = 'normal', seed = 42): GameState {
  return act.newGame({
    companyName: '테스트 카페',
    pitchLine: '',
    founder: { animal: 'dog', fur: '#fff', accent: '#000', outfit: '#abc' },
    industryId: 'cafe',
    difficultyId,
    seed,
  })
}

describe('데이터', () => {
  it('PRD 기준 수량을 채운다', () => {
    // 성적표에 들어가는 큰 뱃지는 12개, 모으는 재미로 두는 작은 뱃지가 더 있습니다.
    expect(BADGES.filter((b) => !b.small)).toHaveLength(12)
    expect(BADGES.length).toBeGreaterThan(12)
    expect(MENUS.length).toBeGreaterThanOrEqual(10)
    expect(FURNITURE.length).toBeGreaterThanOrEqual(10)
  })
})

describe('배치와 동선', () => {
  it('시작 배치는 길이 모두 열려 있다', () => {
    const g = fresh()
    const layout = layoutOf(g)
    expect(layout.entryOpen).toBe(true)
    expect(layout.blocked).toHaveLength(0)
    expect(layout.seats).toBe(6)
    expect(layout.warnings).toHaveLength(0)
  })

  it('문 앞 칸에는 가구를 둘 수 없다', () => {
    const g = fresh()
    const lv = levelOf(g)
    const e = entryCell(lv.w, lv.h)
    expect(canPlace(lv.w, lv.h, g.furniture, { uid: 'x', defId: 'plant', x: e.x, y: e.y, rot: 0 })).toBe(false)
  })

  it('제조대에서 먼 테이블일수록 서빙 효율이 떨어진다', () => {
    const base: Placed[] = [
      { uid: 'm', defId: 'machine', x: 0, y: 5, rot: 0 },
      { uid: 's', defId: 'shelf', x: 2, y: 5, rot: 0 },
      { uid: 'c', defId: 'counter', x: 0, y: 3, rot: 0 },
    ]
    const near = analyzeLayout(8, 6, [...base, { uid: 't', defId: 'table2', x: 3, y: 4, rot: 0 }])
    const far = analyzeLayout(8, 6, [...base, { uid: 't', defId: 'table2', x: 7, y: 0, rot: 0 }])
    expect(near.serveEff).toBeGreaterThan(far.serveEff)
  })

  it('사방이 막힌 테이블은 좌석으로 치지 않는다', () => {
    const g = fresh()
    const lv = levelOf(g)
    const wall: Placed[] = [
      { uid: 't', defId: 'table2', x: lv.w - 1, y: 0, rot: 0 },
      { uid: 'p1', defId: 'plant', x: lv.w - 2, y: 0, rot: 0 },
      { uid: 'p2', defId: 'plant', x: lv.w - 1, y: 1, rot: 0 },
    ]
    const layout = analyzeLayout(lv.w, lv.h, [...g.furniture, ...wall])
    expect(layout.blocked).toContain('t')
    expect(layout.seats).toBe(6)
  })

  it('가구를 피해 가는 경로를 찾는다', () => {
    const g = fresh()
    const lv = levelOf(g)
    const door = entryCell(lv.w, lv.h)
    const path = findPath(lv.w, lv.h, g.furniture, door, { x: 0, y: 0 })
    expect(path).not.toBeNull()
    expect(path![0]).toEqual(door)
    expect(path![path!.length - 1]).toEqual({ x: 0, y: 0 })
  })
})

describe('한 달 결산', () => {
  it('매출 - 비용 = 순이익이고 현금에 반영된다', () => {
    const g = fresh()
    const before = g.cash
    const r = act.settle(g)
    const costs = r.rent + r.salaries + r.aiFees + r.interest + r.ingredientCost + r.penalties
    expect(r.profit).toBeCloseTo(r.revenue + r.contractIncome - costs, 0)
    // 이번 결산에서 받은 뱃지의 축하금도 현금에 더해져요.
    const bonus = g.badges.reduce((sum, b) => sum + (badgeById[b.id].perk?.cash ?? 0), 0)
    expect(g.cash).toBeCloseTo(before + r.profit + bonus, 0)
    expect(r.served).toBeGreaterThan(0)
    expect(g.badges.some((b) => b.id === 'first-revenue')).toBe(true)
  })

  it('뱃지 보상: 행동력 최대치·이자율·월세가 바뀐다', () => {
    const g = fresh()
    const energy = maxEnergy(g)
    const rate = loanRateOf(g)
    const rent = fixedCosts(g).rent
    g.badges.push({ id: 'one-year', turn: 0 }, { id: 'debt-free', turn: 0 }, { id: 'first-expansion', turn: 0 })
    expect(maxEnergy(g)).toBe(energy + 10)
    expect(loanRateOf(g)).toBeCloseTo(rate - 0.003, 5)
    expect(fixedCosts(g).rent).toBeCloseTo(rent * 0.99, 0)
  })

  it('AI 도구는 매장 크기만큼 여러 대 들일 수 있다', () => {
    const g = fresh()
    g.cash = 5000
    expect(act.buyAiTool(g, 'kiosk').ok).toBe(true)
    expect(act.buyAiTool(g, 'kiosk').ok).toBe(true)
    // 첫 매장은 2대까지
    expect(act.buyAiTool(g, 'kiosk').ok).toBe(false)
    expect(act.buyAiTool(g, 'forecast').ok).toBe(true)
    expect(act.buyAiTool(g, 'forecast').ok).toBe(false)
    act.cancelAiTool(g, 'kiosk')
    expect(g.aiTools.filter((id) => id === 'kiosk')).toHaveLength(1)
  })

  it('행동력 배터리는 일마다 다르게 줄고 결산 후 다시 찬다', () => {
    const g = fresh()
    expect(act.developMenu(g).ok).toBe(true)
    expect(act.promote(g).ok).toBe(true)
    expect(act.helpServing(g).ok).toBe(true)
    expect(act.developMenu(g).ok).toBe(false)
    act.settle(g)
    act.afterReport(g)
    expect(g.turn).toBe(1)
    expect(g.energy).toBe(100)
  })

  it('신메뉴 개발 2번이면 메뉴가 하나 열린다', () => {
    const g = fresh()
    act.developMenu(g)
    expect(g.unlockedMenus).toHaveLength(4)
    act.developMenu(g)
    expect(g.unlockedMenus).toHaveLength(5)
  })

  it('AI 발주 예측이 있으면 추천 기준이 바뀐다', () => {
    const g = fresh('easy')
    expect(suggestOrder(g).basis).toBe('naive')
    act.buyAiTool(g, 'forecast')
    expect(suggestOrder(g).basis).toBe('ai')
  })

  it('AI만 잔뜩 쓰면 자동화 과다로 신뢰도가 떨어진다', () => {
    const g = fresh('easy')
    for (const id of ['kiosk', 'serving-bot', 'robo-barista']) act.buyAiTool(g, id)
    expect(capacity(g, layoutOf(g)).automation).toBeGreaterThanOrEqual(GOLDEN.over)
    const r = act.settle(g)
    expect(r.notes.join(' ')).toContain('썰렁')
  })
})

describe('투자·대출·파산', () => {
  it('투자를 받으면 현금이 늘고 지분이 줄어든다', () => {
    const g = fresh()
    g.visitors = [
      {
        id: 'v',
        type: 'offer',
        name: '투자자',
        avatar: g.founder,
        met: false,
        offer: { id: 'o', kind: 'invest', source: 'npc', fromName: '투자자', avatar: g.founder, message: '', amount: 1000, equityPercent: 20 },
      },
    ]
    const before = g.cash
    expect(act.acceptOffer(g, 'v').ok).toBe(false)
    act.meetVisitor(g, 'v')
    expect(act.acceptOffer(g, 'v').ok).toBe(true)
    expect(g.cash).toBe(before + 1000)
    expect(g.equity.founder).toBe(80)
    expect(g.badges.some((b) => b.id === 'investment')).toBe(true)
  })

  it('중급은 구제 1회, 그다음은 폐업', () => {
    const g = fresh('normal')
    g.cash = -100
    g.phase = 'settled'
    act.afterReport(g)
    expect(g.phase).toBe('rescue')
    act.rescueByLoan(g)
    expect(g.cash).toBeGreaterThan(0)
    expect(g.debt).toBeGreaterThan(0)
    g.cash = -100
    g.phase = 'settled'
    act.afterReport(g)
    expect(g.phase).toBe('bankrupt')
  })

  it('60개월을 채우면 성적표 단계로 넘어가고, 무한모드로 이어진다', () => {
    const g = fresh('easy')
    g.turn = 59
    act.settle(g)
    g.cash = 1000
    act.afterReport(g)
    expect(g.phase).toBe('final')
    expect(g.badges.some((b) => b.id === 'survive-60')).toBe(true)
    act.continueEndless(g)
    expect(g.phase).toBe('explore')
    act.settle(g)
    act.afterReport(g)
    expect(g.turn).toBe(61)
    expect(g.phase).toBe('explore')
  })
})
