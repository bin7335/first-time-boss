// 미니게임 결과(등급)가 규칙에 반영되는지 확인합니다.
// 등급을 주지 않거나 '아쉬워요'면 예전과 똑같이 동작해야 봇·골든 기록이 그대로 유지돼요.
import { describe, expect, it } from 'vitest'
import { EMPLOYEES, INTERVIEWS, QUIZZES } from '../../data'
import type { GameState } from '../types'
import * as act from './actions'
import { capacity, fixedCosts, layoutOf } from './economy'
import { ENERGY_COST } from './energy'
import { gradeOf, GRADES, PLAY, rewardText } from './play'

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

/** 면접자 한 명이 이미 이야기를 나눈 상태로 와 있는 게임 */
function withApplicant(): { g: GameState; vid: string } {
  const g = fresh()
  const emp = EMPLOYEES[0]
  g.visitors = [{ id: 'v-test', type: 'applicant', name: emp.name, avatar: emp.look, employeeId: emp.id, met: true }]
  return { g, vid: 'v-test' }
}

describe('등급 매기기', () => {
  it('80% 이상은 최고, 50% 이상은 좋아요', () => {
    expect(gradeOf(6, 6)).toBe('great')
    expect(gradeOf(5, 6)).toBe('great')
    expect(gradeOf(4, 6)).toBe('good')
    expect(gradeOf(3, 6)).toBe('good')
    expect(gradeOf(2, 6)).toBe('poor')
    expect(gradeOf(3, 3)).toBe('great')
    expect(gradeOf(2, 3)).toBe('good')
    expect(gradeOf(1, 3)).toBe('poor')
    expect(gradeOf(0, 0)).toBe('poor')
  })

  it('모든 행동·등급에 보상 설명이 있다', () => {
    for (const kind of ['serve', 'menu', 'promo', 'care', 'interview'] as const) {
      for (const grade of GRADES) expect(rewardText(kind, grade).length).toBeGreaterThan(0)
    }
  })
})

describe('등급이 없으면 예전과 같다', () => {
  it('서빙 돕기 · 연구 · 전단지', () => {
    for (const fn of [act.helpServing, act.developMenu, act.promote]) {
      const a = fresh()
      const b = fresh()
      expect(fn(a)).toEqual(fn(b, 'poor'))
      expect(a).toEqual(b)
    }
  })

  it('면접 없이 채용하면 기본 조건이다', () => {
    const { g, vid } = withApplicant()
    expect(act.hireApplicant(g, vid).ok).toBe(true)
    expect(g.staff[0].condition).toBe(80)
    expect(g.staff[0].salaryMult).toBeUndefined()
  })
})

describe('서빙 돕기 보상', () => {
  it('잘할수록 서빙 처리량과 팁이 늘어난다', () => {
    const serve = (grade?: 'great' | 'good' | 'poor') => {
      const g = fresh()
      const cash = g.cash
      expect(act.helpServing(g, grade).ok).toBe(true)
      return { cap: capacity(g, layoutOf(g)).serveCap, tip: g.cash - cash, energy: g.energy }
    }
    const base = serve()
    const good = serve('good')
    const great = serve('great')
    expect(good.cap).toBeGreaterThan(base.cap)
    expect(great.cap).toBeGreaterThan(good.cap)
    expect(base.tip).toBe(0)
    expect(good.tip).toBe(PLAY.serve.good.tip)
    expect(great.tip).toBe(PLAY.serve.great.tip)
    // 행동력은 등급과 상관없이 똑같이 씁니다.
    expect(great.energy).toBe(base.energy)
  })

  it('한 달에 한 번만 도울 수 있다', () => {
    const g = fresh()
    act.helpServing(g, 'great')
    expect(act.helpServing(g, 'great').ok).toBe(false)
  })
})

describe('신메뉴 연구 보상', () => {
  it('최고면 한 번에 신메뉴가 나온다', () => {
    const g = fresh()
    const before = g.unlockedMenus.length
    const energy = g.energy
    expect(act.developMenu(g, 'great').ok).toBe(true)
    expect(g.unlockedMenus.length).toBe(before + 1)
    expect(g.rdPoints).toBe(2)
    expect(g.energy).toBe(energy - ENERGY_COST.develop)
  })

  it('좋아요면 연구 한 번에 품질이 조금 덤으로 오른다', () => {
    const g = fresh()
    const base = fresh()
    act.developMenu(g, 'good')
    act.developMenu(base)
    expect(g.rdPoints).toBe(1)
    expect(g.quality).toBeCloseTo(base.quality + PLAY.menu.good.quality, 5)
  })

  it('품질은 상한을 넘지 않는다', () => {
    const g = fresh()
    g.quality = 0.3
    act.developMenu(g, 'good')
    expect(g.quality).toBe(0.3)
  })
})

describe('전단지 보상', () => {
  it('잘할수록 인지도가 더 오르고 비용은 같다', () => {
    const run = (grade?: 'great' | 'good' | 'poor') => {
      const g = fresh()
      const before = { awareness: g.awareness, cash: g.cash }
      expect(act.promote(g, grade).ok).toBe(true)
      return { gain: g.awareness - before.awareness, cost: before.cash - g.cash }
    }
    const base = run()
    const good = run('good')
    const great = run('great')
    expect(good.gain).toBeGreaterThan(base.gain)
    expect(great.gain).toBeGreaterThan(good.gain)
    expect(great.gain).toBeCloseTo(base.gain * PLAY.promo.great, 0)
    expect(great.cost).toBe(act.PROMO_COST)
    expect(base.cost).toBe(act.PROMO_COST)
  })
})

describe('면접', () => {
  it('이야기를 나눈 면접자만, 한 번만 볼 수 있다', () => {
    const { g, vid } = withApplicant()
    g.visitors[0].met = false
    expect(act.interviewApplicant(g, vid, 'great').ok).toBe(false)
    g.visitors[0].met = true
    expect(act.interviewApplicant(g, vid, 'good').ok).toBe(true)
    expect(g.visitors[0].interview).toBe('good')
    expect(act.interviewApplicant(g, vid, 'great').ok).toBe(false)
    expect(g.visitors[0].interview).toBe('good')
  })

  it('면접은 행동력을 쓰지 않는다', () => {
    const { g, vid } = withApplicant()
    const energy = g.energy
    act.interviewApplicant(g, vid, 'great')
    expect(g.energy).toBe(energy)
  })

  it('면접을 잘 보면 첫 컨디션이 높고 월급이 줄어든다', () => {
    const hire = (grade?: 'great' | 'good' | 'poor') => {
      const { g, vid } = withApplicant()
      if (grade) act.interviewApplicant(g, vid, grade)
      expect(act.hireApplicant(g, vid).ok).toBe(true)
      return { condition: g.staff[0].condition, salaries: fixedCosts(g).salaries }
    }
    const base = hire()
    const poor = hire('poor')
    const good = hire('good')
    const great = hire('great')
    expect(poor).toEqual(base)
    expect(good.condition).toBe(88)
    expect(good.salaries).toBe(base.salaries)
    expect(great.condition).toBe(95)
    // 고정비는 소수 첫째 자리로 반올림되므로 그만큼의 차이는 허용합니다.
    expect(Math.abs(great.salaries - base.salaries * 0.95)).toBeLessThan(0.06)
  })
})

describe('퀴즈·면접 데이터', () => {
  it('퀴즈는 세 문제를 뽑기에 넉넉하고, 정답 번호가 보기 안에 있다', () => {
    expect(QUIZZES.length).toBeGreaterThanOrEqual(12)
    for (const q of QUIZZES) {
      expect(q.choices.length, q.id).toBe(3)
      expect(new Set(q.choices).size, q.id).toBe(3)
      expect(q.answer, q.id).toBeGreaterThanOrEqual(0)
      expect(q.answer, q.id).toBeLessThan(q.choices.length)
      expect(q.why.length, q.id).toBeGreaterThan(0)
    }
  })

  it('퀴즈 id는 겹치지 않고, 모든 문제에 주제 묶음이 붙어 있다', () => {
    const ids = QUIZZES.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const q of QUIZZES) {
      expect(q.theme, q.id).toBeTruthy()
      expect(Number.isInteger(q.answer), q.id).toBe(true)
      expect(q.topic.length, q.id).toBeGreaterThan(0)
    }
    // 한 판에 세 문제를 서로 다른 묶음에서 뽑을 수 있어야 해요.
    expect(new Set(QUIZZES.map((q) => q.theme)).size).toBeGreaterThanOrEqual(3)
  })

  it('면접은 묻기 2번·답하기 1번을 뽑을 수 있고, 보기마다 점수가 2·1·0 하나씩이다', () => {
    expect(INTERVIEWS.filter((r) => r.kind === 'ask').length).toBeGreaterThanOrEqual(2)
    expect(INTERVIEWS.filter((r) => r.kind === 'answer').length).toBeGreaterThanOrEqual(1)
    for (const r of INTERVIEWS) {
      expect(r.choices.map((c) => c.score).sort(), r.id).toEqual([0, 1, 2])
      for (const c of r.choices) {
        expect(c.reply.length, r.id).toBeGreaterThan(0)
        expect(c.why.length, r.id).toBeGreaterThan(0)
      }
    }
  })
})
