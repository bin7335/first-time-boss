// 퀴즈 카드 더미: 다 낼 때까지 겹치지 않고, 다 내면 새로 시작하고, 한 판 안에서는 묶음이 겹치지 않는다.
import { describe, expect, it } from 'vitest'
import { QUIZZES } from '../../data'
import type { QuizDef } from '../../engine/types'
import { drawQuizzes } from './quizDeck'

/** 시험용 고정 난수 */
function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

describe('퀴즈 더미', () => {
  it('모든 문제를 한 번씩 낼 때까지 같은 문제가 다시 나오지 않는다', () => {
    const rand = rng(7)
    let seen: string[] = []
    const shown: string[] = []
    const rounds = Math.floor(QUIZZES.length / 3)
    for (let r = 0; r < rounds; r++) {
      const d = drawQuizzes(QUIZZES, seen, 3, rand)
      expect(d.picked).toHaveLength(3)
      shown.push(...d.picked.map((q) => q.id))
      seen = d.seen
    }
    expect(new Set(shown).size).toBe(shown.length)
  })

  it('더미를 다 쓰면 남은 문제를 먼저 내고, 새 더미로 다시 시작한다', () => {
    const rand = rng(3)
    const all = QUIZZES
    const leftover = all.slice(0, 2).map((q) => q.id)
    const seen = all.slice(2).map((q) => q.id)
    const d = drawQuizzes(all, seen, 3, rand)
    const ids = d.picked.map((q) => q.id)
    expect(new Set(ids).size).toBe(3)
    for (const id of leftover) expect(ids).toContain(id)
    // 새 더미에는 이번에 새로 뽑힌 한 문제만 '낸 문제'로 남아요.
    const extra = ids.filter((id) => !leftover.includes(id))
    expect(d.seen).toEqual(extra)
  })

  it('한 판의 세 문제는 주제 묶음이 서로 다르다', () => {
    const rand = rng(11)
    let seen: string[] = []
    for (let r = 0; r < 200; r++) {
      const d = drawQuizzes(QUIZZES, seen, 3, rand)
      const themes = d.picked.map((q) => q.theme)
      // 더미 끝자락에 남은 문제끼리 묶음이 같을 때만 겹칠 수 있어요.
      const fresh = QUIZZES.filter((q) => !seen.includes(q.id))
      if (new Set(fresh.map((q) => q.theme)).size >= 3) expect(new Set(themes).size, themes.join()).toBe(3)
      seen = d.seen
    }
  })

  it('저장된 목록이 망가졌거나 없는 id가 섞여 있어도 뽑는다', () => {
    const d = drawQuizzes(QUIZZES, ['없는-문제', ...QUIZZES.map((q) => q.id)], 3, rng(1))
    expect(d.picked).toHaveLength(3)
    expect(d.seen).not.toContain('없는-문제')
  })

  it('문제 수가 적으면 있는 만큼만 낸다', () => {
    const few: QuizDef[] = QUIZZES.slice(0, 2)
    const d = drawQuizzes(few, [], 3, rng(5))
    expect(d.picked).toHaveLength(2)
  })
})
