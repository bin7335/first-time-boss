// 저장 데이터에 난수 상태를 함께 넣어 두어, 같은 씨앗이면 항상 같은 결과가 나옵니다(봇 시뮬레이션 재현용).
import type { GameState } from '../types'

type HasRng = Pick<GameState, 'rngState'>

/** 0 이상 1 미만 난수 (mulberry32) */
export function rand(g: HasRng): number {
  g.rngState = (g.rngState + 0x6d2b79f5) | 0
  let t = g.rngState
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function randInt(g: HasRng, lo: number, hi: number): number {
  return lo + Math.floor(rand(g) * (hi - lo + 1))
}

export function pick<T>(g: HasRng, list: T[]): T {
  return list[Math.floor(rand(g) * list.length)]
}

export function pickWeighted<T>(g: HasRng, list: T[], weight: (item: T) => number): T | null {
  const total = list.reduce((s, x) => s + weight(x), 0)
  if (total <= 0) return null
  let roll = rand(g) * total
  for (const item of list) {
    roll -= weight(item)
    if (roll <= 0) return item
  }
  return list[list.length - 1]
}
