import { describe, expect, it } from 'vitest'
import type { GameState } from '../types'
import * as act from './actions'
import { monthTodos, nextTodo } from './todo'

function fresh(seed = 42): GameState {
  return act.newGame({
    companyName: '테스트 카페',
    pitchLine: '',
    founder: { animal: 'dog', fur: '#fff', accent: '#000', outfit: '#abc' },
    industryId: 'cafe',
    difficultyId: 'normal',
    seed,
  })
}

const ids = (g: GameState) => monthTodos(g).map((t) => t.id)

describe('이번 달 할 일', () => {
  it('언제나 결산으로 끝나고, 할 일이 하나 이상 있다', () => {
    const g = fresh()
    const todos = monthTodos(g)
    expect(todos.length).toBeGreaterThan(1)
    expect(todos[todos.length - 1].id).toBe('settle')
    expect(nextTodo(todos)).not.toBeNull()
  })

  it('기다리는 방문자가 있으면 만나라고 알려 주고, 만난 뒤에는 답하라고 알려 준다', () => {
    const g = fresh()
    const v = g.visitors[0]
    expect(v).toBeDefined()
    expect(ids(g)).toContain('meet')
    for (const x of g.visitors) x.met = true
    expect(ids(g)).not.toContain('meet')
    expect(ids(g)).toContain('answer')
  })

  it('행동력을 다 쓰면 행동력 드는 일은 빠지고 결산이 급한 일이 된다', () => {
    const g = fresh()
    g.energy = 0
    const todos = monthTodos(g)
    expect(todos.filter((t) => !t.done && t.energy)).toHaveLength(0)
    expect(nextTodo(todos.filter((t) => t.id === 'settle'))?.urgent).toBe(true)
  })

  it('서빙을 도우면 해낸 일로 남는다', () => {
    const g = fresh()
    expect(act.helpServing(g).ok).toBe(true)
    const helped = monthTodos(g).find((t) => t.id === 'helped')
    expect(helped?.done).toBe(true)
    expect(ids(g)).not.toContain('help')
  })

  it('지친 직원이 있으면 챙기라고 알려 준다', () => {
    const g = fresh()
    g.staff.push({ uid: 's1', defId: 'fox-latte', condition: 15, lowStreak: 1, monthsWorked: 3 })
    const care = monthTodos(g).find((t) => t.id === 'care:s1')
    expect(care?.urgent).toBe(true)
    expect(care?.place).toEqual({ kind: 'staff', uid: 's1' })
  })

  it('입구가 막히면 가장 먼저 길을 열라고 한다', () => {
    const g = fresh()
    g.furniture = g.furniture.filter((p) => p.defId !== 'counter')
    expect(monthTodos(g)[0].id).toBe('unblock')
  })

  it('결산이 끝난 뒤에는 할 일이 없다', () => {
    const g = fresh()
    act.settle(g)
    expect(monthTodos(g)).toHaveLength(0)
  })
})
