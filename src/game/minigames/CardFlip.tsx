// 간식 짝 맞추기(카드 뒤집기): 12장 속 같은 간식 6쌍을 찾습니다.
// 시작할 때 모든 카드를 잠깐 보여 준 뒤 덮어요.
// 이미 본 카드를 다시 틀리면 '실수'로 세고, 실수가 적을수록 점수가 높아요. 처음 보는 카드끼리 틀린 건 실수가 아니에요.
import { useEffect, useRef, useState } from 'react'
import { Chip, cx } from '../../components/kit'
import { sfx } from '../sfx'
import { shuffle, useShake, type GameProps } from './util'

const SNACKS = ['🍪', '🧁', '🍩', '🥐', '🍓', '🍫']
const MAX_SCORE = 10
/** 틀린 두 장을 다시 덮기 전에 보여 주는 시간(ms) */
const SHOW_MS = 850
/** 시작할 때 모든 카드를 보여 주는 시간(초) */
const PREVIEW_SEC = 4

export function CardFlip({ onDone }: GameProps) {
  const [cards] = useState(() => shuffle([...SNACKS, ...SNACKS]))
  /** 지금 뒤집어 보고 있는 카드(최대 2장) */
  const [open, setOpen] = useState<number[]>([])
  const [matched, setMatched] = useState<Set<number>>(() => new Set())
  const [mistakes, setMistakes] = useState(0)
  const [wrong, setWrong] = useState(false)
  const seen = useRef(new Set<number>())
  const mistakeRef = useRef(0)
  const timers = useRef<number[]>([])
  /** 미리보기 남은 초. 0이면 게임 시작 */
  const [preview, setPreview] = useState(PREVIEW_SEC)
  const [shaking, shake] = useShake()

  useEffect(() => {
    if (preview <= 0) return
    const id = window.setTimeout(() => setPreview((n) => n - 1), 1000)
    return () => window.clearTimeout(id)
  }, [preview])

  useEffect(() => {
    const list = timers.current
    return () => list.forEach((id) => window.clearTimeout(id))
  }, [])

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const flip = (i: number) => {
    if (preview > 0 || open.length >= 2 || open.includes(i) || matched.has(i)) return
    if (open.length === 0) {
      sfx('tap')
      setOpen([i])
      return
    }
    const first = open[0]
    setOpen([first, i])
    if (cards[first] === cards[i]) {
      sfx('pop')
      const next = new Set(matched)
      next.add(first)
      next.add(i)
      later(() => {
        setMatched(next)
        setOpen([])
        if (next.size === cards.length) later(() => onDone(Math.max(0, MAX_SCORE - mistakeRef.current), MAX_SCORE), 500)
      }, 320)
      return
    }
    // 둘 중 하나라도 이미 본 카드였다면, 기억했으면 피할 수 있었던 실수예요.
    // 실수일 때만 '뚝' 소리와 흔들림을 주고, 처음 보는 카드끼리 틀린 건 그냥 톡 넘어가요.
    if (seen.current.has(first) || seen.current.has(i)) {
      mistakeRef.current += 1
      setMistakes(mistakeRef.current)
      sfx('miss')
      shake()
    } else sfx('tap')
    seen.current.add(first)
    seen.current.add(i)
    setWrong(true)
    later(() => {
      setOpen([])
      setWrong(false)
    }, SHOW_MS)
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Chip tone="leaf">
          찾은 짝 {matched.size / 2}/{SNACKS.length}
        </Chip>
        <Chip tone={mistakes > 5 ? 'rose' : mistakes > 2 ? 'accent' : 'cream'}>실수 {mistakes}</Chip>
        {preview > 0 ? (
          <span className="font-display text-sm text-accent-deep">기억하세요! {preview}</span>
        ) : (
          <span className="text-xs text-ink-soft">실수 2번까지 최고예요 · 5번까지 좋아요</span>
        )}
      </div>

      <div className="mx-auto grid max-w-[420px] grid-cols-4 gap-2">
        {cards.map((emoji, i) => {
          const up = preview > 0 || open.includes(i) || matched.has(i)
          const done = matched.has(i)
          return (
            <button
              key={i}
              type="button"
              aria-label={up ? emoji : '뒤집힌 카드'}
              disabled={up}
              onClick={() => flip(i)}
              className={cx(
                'aspect-[4/5] [perspective:600px]',
                !up && 'cursor-pointer active:translate-y-[2px]',
                shaking && wrong && open.includes(i) && 'miss-shake',
              )}
            >
              <div
                className={cx(
                  'relative h-full w-full transition-transform duration-300 [transform-style:preserve-3d]',
                  up && '[transform:rotateY(180deg)]',
                )}
              >
                {/* 뒷면 */}
                <div className="absolute inset-0 flex items-center justify-center rounded-2xl border-2 border-accent-deep bg-accent text-2xl text-white shadow-[0_4px_0_0_var(--color-accent-deep)] [backface-visibility:hidden]">
                  ☕
                </div>
                {/* 앞면 */}
                <div
                  className={cx(
                    'absolute inset-0 flex items-center justify-center rounded-2xl border-2 text-4xl [backface-visibility:hidden] [transform:rotateY(180deg)]',
                    done ? 'border-leaf-deep bg-leaf/25' : wrong && open.includes(i) ? 'border-rose bg-rose/15' : 'border-line bg-paper',
                  )}
                >
                  {emoji}
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
