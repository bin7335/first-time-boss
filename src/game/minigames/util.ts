// 미니게임들이 함께 쓰는 작은 도구. 미니게임의 무작위는 화면 쪽 일이라 규칙의 난수(rng.ts)와 섞지 않습니다.
import type { AnimalKind, Grade } from '../../engine/types'

/** 결과 화면에 점수 대신 보여 줄 말과, 게임이 직접 매긴 등급 */
export interface DoneExtra {
  /** 예: '치운 짝' → "치운 짝 12 / 16" */
  unit?: string
  grade?: Grade
}

/** 게임이 끝나면 점수와 만점을 알려 줍니다. 등급은 보통 바깥(창)에서 매겨요. */
export interface GameProps {
  onDone: (score: number, max: number, extra?: DoneExtra) => void
}

export function shuffle<T>(list: readonly T[]): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function pickOne<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)]
}

export const ANIMAL_EMOJI: Record<AnimalKind, string> = {
  bear: '🐻',
  rabbit: '🐰',
  fox: '🦊',
  cat: '🐱',
  penguin: '🐧',
  otter: '🦦',
  dog: '🐶',
  owl: '🦉',
  deer: '🦌',
  hamster: '🐹',
}
