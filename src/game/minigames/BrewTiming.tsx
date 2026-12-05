// 추출 타이밍 맞추기: 좌우로 움직이는 바늘이 초록 칸에 왔을 때 멈춥니다.
import { useEffect, useRef, useState } from 'react'
import { Btn, Chip, cx } from '../../components/kit'
import { sfx } from '../sfx'
import { KEY_CAP, useGameKeys, useKeyHints, useShake, type GameProps } from './util'

/** 도전마다 바늘이 한 번 왕복하는 시간(초). 뒤로 갈수록 빨라져요. */
const PERIODS = [1.7, 1.3, 1.05]
/** 초록 칸(딱 좋아요)과 노란 칸(괜찮아요)의 반쪽 너비(막대 전체가 1) */
const SWEET = 0.05
const OKAY = 0.13

/** 0 → 1 → 0을 오가는 바늘 위치 */
const needleAt = (elapsed: number, period: number) => {
  const p = (elapsed / period) % 1
  return p < 0.5 ? p * 2 : 2 - p * 2
}

const VERDICT = [
  { text: '❌ 너무 일렀거나 늦었어요…', tone: 'text-rose' },
  { text: '👍 괜찮은 맛이에요!', tone: 'text-ink' },
  { text: '⭕ 완벽한 타이밍!', tone: 'text-leaf-deep' },
]

export function BrewTiming({ onDone }: GameProps) {
  const [zones] = useState(() => PERIODS.map(() => 0.22 + Math.random() * 0.56))
  const [round, setRound] = useState(0)
  const [got, setGot] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const scoreRef = useRef(0)
  const needle = useRef<HTMLDivElement>(null)
  const started = useRef(0)
  const pos = useRef(0)
  const [shaking, shake] = useShake()
  const hints = useKeyHints()

  useEffect(() => {
    if (got !== null) return
    started.current = performance.now()
    let raf = 0
    const loop = () => {
      pos.current = needleAt((performance.now() - started.current) / 1000, PERIODS[round])
      if (needle.current) needle.current.style.left = `${pos.current * 100}%`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [round, got])

  useEffect(() => {
    if (got === null) return
    const t = window.setTimeout(() => {
      if (round + 1 >= PERIODS.length) {
        onDone(scoreRef.current, PERIODS.length * 2)
        return
      }
      setGot(null)
      setRound(round + 1)
    }, 1000)
    return () => window.clearTimeout(t)
  }, [got, round, onDone])

  const stop = () => {
    if (got !== null) return
    const off = Math.abs(pos.current - zones[round])
    const pts = off <= SWEET ? 2 : off <= OKAY ? 1 : 0
    scoreRef.current += pts
    setScore(scoreRef.current)
    setGot(pts)
    if (pts === 2) sfx('pop')
    else if (pts === 1) sfx('tap')
    else {
      sfx('miss')
      shake()
    }
  }

  // 스페이스 키로도 멈출 수 있어요.
  useGameKeys((key) => {
    if (key !== 'space') return
    stop()
    return true
  })

  const zone = zones[round]
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Chip tone="accent">
          도전 {round + 1}/{PERIODS.length}
        </Chip>
        <Chip tone="leaf">
          점수 {score}/{PERIODS.length * 2}
        </Chip>
      </div>

      <div className="rounded-2xl border-2 border-line bg-paper p-4">
        <div className="mb-3 text-center text-5xl leading-none">☕</div>
        <div className={cx('relative h-9 rounded-full border-2 border-line bg-cream', shaking && 'miss-shake')}>
          <div className="absolute inset-y-0 rounded-full bg-sun/70" style={{ left: `${(zone - OKAY) * 100}%`, width: `${OKAY * 200}%` }} />
          <div className="absolute inset-y-0 rounded-full bg-leaf" style={{ left: `${(zone - SWEET) * 100}%`, width: `${SWEET * 200}%` }} />
          <div ref={needle} className="absolute -inset-y-1.5 w-0" style={{ left: '0%' }}>
            <div className="absolute inset-y-0 -left-[3px] w-[6px] rounded-full bg-ink" />
          </div>
        </div>
        <div className={cx('mt-3 h-7 text-center font-display text-lg', got !== null ? VERDICT[got].tone : 'text-ink-soft')}>
          {got !== null ? VERDICT[got].text : '바늘이 초록 칸에 왔을 때 멈춰요!'}
        </div>
      </div>

      <div className="mt-3 flex justify-center">
        <Btn tone="primary" size="lg" disabled={got !== null} onClick={stop}>
          ✋ 멈춰!
          {hints && (
            <kbd aria-hidden="true" className={cx(KEY_CAP, 'ml-1')}>
              Space
            </kbd>
          )}
        </Btn>
      </div>
    </div>
  )
}
