// 재료 짝 잇기 판의 규칙: 길 찾기(두 번까지 꺾임, 판 바깥으로 돌아가기 가능), 풀 수 있는 판 만들기, 섞기.
import { shuffle } from './util'

/** 재료 15가지 × 4장 = 60칸(10×6) */
export const ITEMS = ['🫘', '🥛', '🧈', '🌾', '🍓', '🍃', '☕', '🍪', '🍫', '🧁', '🍰', '🥐', '🧊', '🍮', '🍩']
export const COLS = 10
export const ROWS = 6

export type Pt = { r: number; c: number }
/** 빈칸은 -1 */
export type Board = number[]

const at = (b: Board, r: number, c: number) => (r < 0 || c < 0 || r >= ROWS || c >= COLS ? -1 : b[r * COLS + c])

/** 직선 구간이 비어 있는지(양 끝 제외) */
function clear(b: Board, p: Pt, q: Pt): boolean {
  if (p.r === q.r) {
    const [lo, hi] = p.c < q.c ? [p.c, q.c] : [q.c, p.c]
    for (let c = lo + 1; c < hi; c++) if (at(b, p.r, c) !== -1) return false
    return true
  }
  if (p.c === q.c) {
    const [lo, hi] = p.r < q.r ? [p.r, q.r] : [q.r, p.r]
    for (let r = lo + 1; r < hi; r++) if (at(b, r, p.c) !== -1) return false
    return true
  }
  return false
}

const empty = (b: Board, p: Pt) => at(b, p.r, p.c) === -1

/** 두 번 이하로 꺾여 이어지는 가장 짧은 길(꼭짓점 목록). 없으면 null */
export function findPath(b: Board, a: Pt, z: Pt): Pt[] | null {
  if (a.r === z.r && a.c === z.c) return null
  if ((a.r === z.r || a.c === z.c) && clear(b, a, z)) return [a, z]
  for (const k of [
    { r: a.r, c: z.c },
    { r: z.r, c: a.c },
  ]) {
    if (empty(b, k) && clear(b, a, k) && clear(b, k, z)) return [a, k, z]
  }
  let best: Pt[] | null = null
  let bestLen = Infinity
  const consider = (p1: Pt, p2: Pt) => {
    if (!empty(b, p1) || !empty(b, p2)) return
    if (!clear(b, a, p1) || !clear(b, p1, p2) || !clear(b, p2, z)) return
    const len = Math.abs(a.r - p1.r) + Math.abs(a.c - p1.c) + Math.abs(p1.r - p2.r) + Math.abs(p1.c - p2.c) + Math.abs(p2.r - z.r) + Math.abs(p2.c - z.c)
    if (len < bestLen) {
      bestLen = len
      best = [a, p1, p2, z]
    }
  }
  for (let r = -1; r <= ROWS; r++) if (r !== a.r) consider({ r, c: a.c }, { r, c: z.c })
  for (let c = -1; c <= COLS; c++) if (c !== a.c) consider({ r: a.r, c }, { r: z.r, c })
  return best
}

/** 지금 이을 수 있는 짝 하나 */
export function anyMove(b: Board): [number, number] | null {
  for (let i = 0; i < b.length; i++) {
    if (b[i] < 0) continue
    for (let j = i + 1; j < b.length; j++) {
      if (b[j] !== b[i]) continue
      if (findPath(b, { r: Math.floor(i / COLS), c: i % COLS }, { r: Math.floor(j / COLS), c: j % COLS })) return [i, j]
    }
  }
  return null
}

/** 아무 짝이나 계속 치워 봐서 끝까지 치워지면 '풀 수 있는 판' */
function solvable(start: Board): boolean {
  const b = [...start]
  for (;;) {
    if (b.every((x) => x < 0)) return true
    const m = anyMove(b)
    if (!m) return false
    b[m[0]] = -1
    b[m[1]] = -1
  }
}

export function makeBoard(): Board {
  const tiles = ITEMS.flatMap((_, i) => [i, i, i, i])
  for (let tries = 0; tries < 200; tries++) {
    const b = shuffle(tiles)
    if (solvable(b)) return b
  }
  return shuffle(tiles)
}

/** 남은 칸만 섞어요. 이을 짝이 생길 때까지 다시 섞습니다. */
export function reshuffle(b: Board): Board {
  const idx = b.map((x, i) => (x >= 0 ? i : -1)).filter((i) => i >= 0)
  for (let tries = 0; tries < 200; tries++) {
    const vals = shuffle(idx.map((i) => b[i]))
    const next = [...b]
    idx.forEach((i, k) => (next[i] = vals[k]))
    if (solvable(next)) return next
  }
  return b
}

