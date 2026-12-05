// 미니게임들이 함께 쓰는 작은 도구. 미니게임의 무작위는 화면 쪽 일이라 규칙의 난수(rng.ts)와 섞지 않습니다.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AnimalKind, Grade } from '../../engine/types'

/** 미니게임 키보드 입력: 숫자 1-9는 그 숫자로, 스페이스는 'space'로 알려 줘요. */
export type GameKey = number | 'space'

/**
 * 미니게임이 화면에 떠 있는 동안만 키보드를 들어요(게임 컴포넌트가 사라지면 같이 멈춰요).
 * onKey가 true를 돌려주면 그 키의 원래 동작(포커스된 버튼 누르기 등)은 막아요.
 */
export function useGameKeys(onKey: (key: GameKey) => boolean | void): void {
  const ref = useRef(onKey)
  useEffect(() => {
    ref.current = onKey
  })
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)
      const key: GameKey | null = digit ? Number(digit[1]) : e.code === 'Space' ? 'space' : null
      if (key !== null && ref.current(key)) e.preventDefault()
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])
}

/** 마우스를 쓰는 기기에서만 버튼에 숫자 키 안내를 붙여요(터치 화면에서는 숨겨요). */
export function useKeyHints(): boolean {
  const [on] = useState(() => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches)
  return on
}

/** 작은 키 모양 글자(예: Space) */
export const KEY_CAP = 'rounded-md border border-line bg-cream px-1 font-sans text-[10px] font-bold leading-4 text-ink-soft'
/** 버튼 왼쪽 위에 붙는 작은 숫자 키 안내. 버튼에는 relative가 있어야 해요. */
export const KEY_HINT = `pointer-events-none absolute left-1.5 top-1 ${KEY_CAP}`

/** 틀렸을 때 0.2초 흔들기. [지금 흔드는 중인지, 흔들기] */
export function useShake(): [boolean, () => void] {
  const [on, setOn] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const shake = useCallback(() => {
    setOn(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOn(false), 220)
  }, [])
  return [on, shake]
}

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
