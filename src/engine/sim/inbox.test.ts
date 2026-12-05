// 업무 알림(전화·메신저·컴플레인)과 창고 정리 규칙을 확인합니다.
import { describe, expect, it } from 'vitest'
import { EMPLOYEES, INBOX } from '../../data'
import type { GameState } from '../types'
import * as act from './actions'
import { answerInbox, INBOX_PER_MONTH, missCall, rollInbox, settleInbox } from './inbox'
import { anyMove, findPath, makeBoard } from '../../game/minigames/shisen'

function fresh(seed = 7): GameState {
  return act.newGame({
    companyName: '테스트 카페',
    pitchLine: '',
    founder: { animal: 'dog', fur: '#fff', accent: '#000', outfit: '#abc' },
    industryId: 'cafe',
    difficultyId: 'normal',
    seed,
  })
}

const withStaff = (g: GameState) => {
  g.staff.push({ uid: 's-test', defId: EMPLOYEES[0].id, condition: 60, lowStreak: 0, monthsWorked: 0 })
  return g
}

describe('업무 알림이 들어오는 규칙', () => {
  it('처리 안 한 업무가 있으면 새로 들어오지 않고, 한 달 최대 4건', () => {
    for (let seed = 1; seed < 40; seed++) {
      const g = withStaff(fresh(seed))
      for (let i = 0; i < 30; i++) {
        rollInbox(g)
        expect((g.inbox ?? []).length).toBeLessThanOrEqual(1)
        if (g.inbox?.length) answerInbox(g, g.inbox[0].uid, inboxFree(g))
      }
      expect(g.month.inboxCount ?? 0).toBeLessThanOrEqual(INBOX_PER_MONTH)
    }
  })

  it('하나가 뜬 바로 다음 일에서는 뜨지 않는다', () => {
    for (let seed = 1; seed < 40; seed++) {
      const g = withStaff(fresh(seed))
      for (let i = 0; i < 12; i++) {
        rollInbox(g)
        if (g.inbox?.length) {
          answerInbox(g, g.inbox[0].uid, inboxFree(g))
          rollInbox(g)
          expect(g.inbox?.length ?? 0).toBe(0)
        }
      }
    }
  })

  it('업무 알림은 장사 규칙의 난수를 건드리지 않는다', () => {
    const g = withStaff(fresh(3))
    const before = g.rngState
    for (let i = 0; i < 10; i++) rollInbox(g)
    expect(g.rngState).toBe(before)
  })

  it('직원이 없으면 메신저가 오지 않는다', () => {
    for (let seed = 1; seed < 60; seed++) {
      const g = fresh(seed)
      for (let i = 0; i < 10; i++) {
        rollInbox(g)
        const item = g.inbox?.[0]
        if (item) {
          expect(INBOX.find((d) => d.id === item.defId)?.channel).not.toBe('chat')
          answerInbox(g, item.uid, inboxFree(g))
        }
      }
    }
  })
})

/** 행동력·돈이 들지 않는 답 */
function inboxFree(g: GameState): number {
  const def = INBOX.find((d) => d.id === g.inbox![0].defId)!
  const i = def.options.findIndex((o) => !o.energy && (o.effect.cash ?? 0) >= 0)
  return i >= 0 ? i : 0
}

describe('업무에 답하기', () => {
  it('답에 드는 행동력이 모자라면 고를 수 없다', () => {
    const g = fresh()
    g.inbox = [{ uid: 'x', defId: 'academy-order' }]
    g.energy = 5
    expect(answerInbox(g, 'x', 0).ok).toBe(false)
    g.energy = 20
    const cash = g.cash
    expect(answerInbox(g, 'x', 0).ok).toBe(true)
    expect(g.energy).toBe(10)
    expect(g.cash).toBe(cash + 6)
    expect(g.inbox).toEqual([])
  })

  it('전화를 놓치면 손해 없이 사라진다', () => {
    const g = fresh()
    g.inbox = [{ uid: 'x', defId: 'academy-order' }]
    const { cash, trust } = g
    missCall(g, 'x')
    expect(g.inbox).toEqual([])
    expect([g.cash, g.trust]).toEqual([cash, trust])
  })

  it('결산 때 답하지 않은 메신저는 직원 기분, 컴플레인은 신뢰도가 내려간다', () => {
    const g = withStaff(fresh())
    g.inbox = [
      { uid: 'a', defId: 'shift-swap', staffUid: 's-test' },
      { uid: 'b', defId: 'wifi' },
    ]
    const trust = g.trust
    settleInbox(g)
    expect(g.staff[0].condition).toBe(55)
    expect(g.trust).toBe(trust - 2)
    expect(g.inbox).toEqual([])
  })
})

describe('창고 정리', () => {
  it('한 달에 한 번, 행동력 15', () => {
    const g = fresh()
    const e = g.energy
    expect(act.tidyStorage(g, 'great').ok).toBe(true)
    expect(g.energy).toBe(e - 15)
    expect(g.month.tidy).toBe(0.5)
    expect(act.tidyStorage(g).ok).toBe(false)
  })

  it('정리한 달에는 남는 신선 재료 일부가 다음 달로 넘어간다', () => {
    const a = fresh(11)
    const b = fresh(11)
    a.order = { mode: 'manual', manual: { ...a.order.manual, milk: 400 } }
    b.order = { mode: 'manual', manual: { ...b.order.manual, milk: 400 } }
    act.tidyStorage(b, 'great')
    act.settle(a)
    act.settle(b)
    const lastA = a.history[a.history.length - 1]
    const lastB = b.history[b.history.length - 1]
    expect(lastB.wasteValue).toBeLessThan(lastA.wasteValue)
    expect(b.stock.milk).toBeGreaterThan(0)
  })
})

describe('재료 짝 잇기 길 찾기', () => {
  // 10×6 판, -1은 빈칸. 적지 않은 줄은 빈칸으로 채워요.
  const board = (rows: string[]) =>
    [...rows, ...Array(6 - rows.length).fill('..........')].join('').split('').map((ch) => (ch === '.' ? -1 : Number(ch)))

  it('판 크기', () => {
    expect(board([])).toHaveLength(60)
  })

  it('바로 옆, 한 번 꺾임, 바깥으로 돌아가기', () => {
    const b = board(['11........'])
    expect(findPath(b, { r: 0, c: 0 }, { r: 0, c: 1 })).toHaveLength(2)
    const c = board(['1.........', '..........', '.........1'])
    expect(findPath(c, { r: 0, c: 0 }, { r: 2, c: 9 })?.length).toBe(3)
    // 가운데가 막혀 있어도 판 위쪽 바깥으로 돌아갈 수 있어요.
    const d = board(['1222222221', '2222222222', '2222222222', '2222222222', '2222222222', '2222222222'])
    expect(findPath(d, { r: 0, c: 0 }, { r: 0, c: 9 })).not.toBeNull()
  })

  it('세 번 꺾여야 하면 이을 수 없다', () => {
    const b = board(['2222222222', '2122222222', '2222222212', '2222222222', '2222222222', '2222222222'])
    expect(findPath(b, { r: 1, c: 1 }, { r: 2, c: 8 })).toBeNull()
  })

  it('만든 판은 끝까지 치울 수 있다', () => {
    for (let k = 0; k < 20; k++) {
      const b = makeBoard()
      expect(b).toHaveLength(60)
      for (;;) {
        if (b.every((x) => x < 0)) break
        const m = anyMove(b)
        expect(m).not.toBeNull()
        b[m![0]] = -1
        b[m![1]] = -1
      }
    }
  })
})
