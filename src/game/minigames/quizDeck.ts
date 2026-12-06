// 퀴즈 카드 더미: 모든 문제를 한 번씩 다 낼 때까지는 같은 문제를 다시 내지 않아요.
// 다 냈으면 더미를 새로 섞어 처음부터 다시 시작해요. 한 판 안에서는 주제 묶음(theme)이 겹치지 않게 골라요.
import type { QuizDef } from '../../engine/types'

/** 이미 낸 문제 id 목록을 기억해 두는 곳 */
export const QUIZ_SEEN_KEY = 'first-time-boss/quiz-seen'

function shuffled<T>(list: readonly T[], rand: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** pool에서 n개를 고르되, 이미 고른 것(taken)과 주제 묶음이 겹치지 않는 것을 먼저 골라요. */
function pickVaried(pool: readonly QuizDef[], n: number, taken: readonly QuizDef[], rand: () => number): QuizDef[] {
  const order = shuffled(pool, rand)
  const out: QuizDef[] = []
  const themes = new Set(taken.map((q) => q.theme).filter(Boolean))
  for (const q of order) {
    if (out.length >= n) break
    if (q.theme && themes.has(q.theme)) continue
    out.push(q)
    if (q.theme) themes.add(q.theme)
  }
  // 묶음이 모자라면 겹치더라도 채워요.
  for (const q of order) {
    if (out.length >= n) break
    if (!out.includes(q)) out.push(q)
  }
  return out
}

/**
 * 문제 n개를 뽑고, 새로 기억할 '이미 낸 문제' 목록을 돌려줘요.
 * seen에 지금 없는 id(지워진 문제)가 있어도 무시해요.
 */
export function drawQuizzes(
  all: readonly QuizDef[],
  seen: readonly string[],
  n: number,
  rand: () => number = Math.random,
): { picked: QuizDef[]; seen: string[] } {
  const count = Math.min(n, all.length)
  const seenSet = new Set(seen)
  const known = all.filter((q) => seenSet.has(q.id)).map((q) => q.id)
  const fresh = all.filter((q) => !seenSet.has(q.id))

  if (fresh.length >= count) {
    const picked = pickVaried(fresh, count, [], rand)
    return { picked, seen: [...known, ...picked.map((q) => q.id)] }
  }

  // 더미 끝: 남은 문제를 모두 내고, 모자란 만큼은 새로 섞은 더미에서 채워요.
  const tail = pickVaried(fresh, fresh.length, [], rand)
  const restPool = all.filter((q) => !tail.includes(q))
  const head = pickVaried(restPool, count - tail.length, tail, rand)
  return { picked: shuffled([...tail, ...head], rand), seen: head.map((q) => q.id) }
}

export function loadSeen(): string[] {
  try {
    const raw = localStorage.getItem(QUIZ_SEEN_KEY)
    if (!raw) return []
    const list: unknown = JSON.parse(raw)
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function saveSeen(seen: readonly string[]): void {
  try {
    localStorage.setItem(QUIZ_SEEN_KEY, JSON.stringify(seen))
  } catch {
    // 저장이 막힌 브라우저에서는 매번 새 더미에서 뽑아요.
  }
}
