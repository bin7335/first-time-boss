// 예전 저장 데이터를 지금 규칙에 맞게 고칩니다.
import type { GameState } from '../types'
import { levelOf } from './economy'

/** 행동력이 '몇 번'이던 시절의 저장(ap)을 배터리(energy)로 바꿉니다. */
export function migrateSave(g: GameState): GameState {
  const old = g as GameState & { ap?: number }
  if (typeof old.energy !== 'number') {
    const max = levelOf(g).energy
    old.energy = Math.min(max, Math.max(0, Math.round((old.ap ?? 0) * 34)))
    delete old.ap
  }
  return g
}
