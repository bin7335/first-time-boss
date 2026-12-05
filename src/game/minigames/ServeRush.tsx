// 주문 맞추기: 손님이 말한 메뉴를 시간 안에 쟁반에 담습니다.
import { useEffect, useRef, useState } from 'react'
import { Chip, cx } from '../../components/kit'
import { menuById, MENUS } from '../../data'
import type { MenuDef } from '../../engine/types'
import { sfx } from '../sfx'
import { useGame } from '../store'
import { KEY_HINT, pickOne, shuffle, useGameKeys, useKeyHints, useShake, type GameProps } from './util'

/** 남은 시간이 이만큼(25%) 아래로 떨어지면 막대가 빨개지고 시계 소리가 나요. */
const LOW_TIME = 0.25

/** 손님마다 주문하는 메뉴 수. 뒤로 갈수록 많아져요. */
const ORDER_SIZES = [1, 1, 2, 2, 3, 3]
const GUESTS = ['🐻', '🐰', '🦊', '🐱', '🐧', '🦦', '🐶', '🐹']
const SHELF_SIZE = 6

type Feedback = 'ok' | 'bad' | 'late'
const FEEDBACK_TEXT: Record<Feedback, string> = {
  ok: '⭕ 딱 맞아요! 고마워요!',
  bad: '❌ 앗, 주문한 것과 달라요…',
  late: '⏰ 너무 오래 기다렸어요…',
}

export function ServeRush({ onDone }: GameProps) {
  const active = useGame((s) => s.g!.activeMenus)
  const [setup] = useState(() => {
    const selling = active.map((id) => menuById[id])
    const others = shuffle(MENUS.filter((m) => !active.includes(m.id)))
    const shelf = shuffle([...shuffle(selling), ...others].slice(0, SHELF_SIZE))
    // 주문은 지금 우리 가게가 파는 메뉴에서만 나옵니다.
    const selected = shelf.filter((m) => active.includes(m.id))
    const pool = selected.length > 0 ? selected : shelf
    const rounds = ORDER_SIZES.map((n) => ({ guest: pickOne(GUESTS), order: Array.from({ length: n }, () => pickOne(pool)) }))
    return { shelf, rounds }
  })
  const [round, setRound] = useState(0)
  const [tray, setTray] = useState<MenuDef[]>([])
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [score, setScore] = useState(0)
  const scoreRef = useRef(0)
  /** 손님이 곧 돌아가려고 하는지(남은 시간 25% 아래) */
  const [low, setLow] = useState(false)
  const [shaking, shake] = useShake()
  const hints = useKeyHints()

  const cur = setup.rounds[round]
  const limit = 3200 + cur.order.length * 1500

  const finish = (result: Feedback) => {
    if (result === 'ok') {
      scoreRef.current += 1
      setScore(scoreRef.current)
      sfx('pop')
    } else {
      sfx('miss')
      shake()
    }
    setFeedback(result)
  }

  // 시간이 다 되면 손님이 돌아갑니다. 그 전에 시간이 얼마 안 남으면 알려 줘요.
  useEffect(() => {
    if (feedback) return
    const warn = window.setTimeout(() => setLow(true), limit * (1 - LOW_TIME))
    const t = window.setTimeout(() => finish('late'), limit)
    return () => {
      window.clearTimeout(warn)
      window.clearTimeout(t)
    }
  }, [round, feedback, limit])

  // 시간이 얼마 안 남았으면 1초마다 똑, 똑.
  useEffect(() => {
    if (!low || feedback) return
    sfx('tock')
    const id = window.setInterval(() => sfx('tock'), 1000)
    return () => window.clearInterval(id)
  }, [low, feedback])

  // 결과를 잠깐 보여 준 뒤 다음 손님으로 넘어갑니다.
  useEffect(() => {
    if (!feedback) return
    const t = window.setTimeout(() => {
      if (round + 1 >= setup.rounds.length) {
        onDone(scoreRef.current, setup.rounds.length)
        return
      }
      setTray([])
      setLow(false)
      setFeedback(null)
      setRound(round + 1)
    }, 950)
    return () => window.clearTimeout(t)
  }, [feedback, round, setup.rounds.length, onDone])

  const put = (item: MenuDef) => {
    if (feedback) return
    const next = [...tray, item]
    const count = (list: MenuDef[]) => list.filter((m) => m.id === item.id).length
    if (count(next) > count(cur.order)) {
      setTray(next)
      finish('bad')
      return
    }
    setTray(next)
    if (next.length === cur.order.length) finish('ok')
    else sfx('tap')
  }

  // 숫자 키 1-6으로 진열대의 메뉴를 담아요.
  useGameKeys((key) => {
    if (typeof key !== 'number' || feedback) return
    const item = setup.shelf[key - 1]
    if (!item) return
    put(item)
    return true
  })

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Chip tone="accent">
          손님 {round + 1}/{setup.rounds.length}
        </Chip>
        <Chip tone="leaf">성공 {score}</Chip>
      </div>

      <div className="h-3 overflow-hidden rounded-full border-2 border-line bg-cream">
        <div
          key={round}
          className={cx('drain h-full rounded-full transition-colors duration-300', low ? 'bg-rose' : 'bg-sun')}
          style={{ animationDuration: `${limit}ms`, animationPlayState: feedback ? 'paused' : 'running' }}
        />
      </div>

      <div className="mt-3 flex items-start gap-3">
        <div key={round} className="pop-in text-5xl leading-none">
          {cur.guest}
        </div>
        <div className={cx('min-h-[64px] flex-1 rounded-2xl border-2 border-line bg-paper p-3', shaking && 'miss-shake')}>
          {feedback ? (
            <div className={cx('font-display text-lg', feedback === 'ok' ? 'text-leaf-deep' : 'text-rose')}>{FEEDBACK_TEXT[feedback]}</div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 font-display text-lg">
              {cur.order.map((m, i) => (
                <span key={i} className="rounded-full bg-cream px-2.5 py-1">
                  {m.emoji} {m.name}
                </span>
              ))}
              <span>주세요!</span>
            </div>
          )}
        </div>
      </div>

      <div
        className={cx('mt-3 flex items-center gap-2 rounded-2xl border-2 border-dashed border-line bg-cream/60 p-2', shaking && 'miss-shake')}
      >
        <span className="pl-1 text-xs font-bold text-ink-soft">쟁반</span>
        {cur.order.map((_, i) => (
          <span key={i} className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-line bg-paper text-2xl">
            {tray[i]?.emoji}
          </span>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {setup.shelf.map((m, i) => (
          <button
            key={m.id}
            type="button"
            disabled={!!feedback}
            onClick={() => put(m)}
            className="relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-line bg-paper px-2 py-3 shadow-[0_4px_0_0_var(--color-line)] transition-transform active:translate-y-[3px] active:shadow-none disabled:opacity-60"
          >
            {hints && (
              <kbd aria-hidden="true" className={KEY_HINT}>
                {i + 1}
              </kbd>
            )}
            <span className="text-3xl leading-none">{m.emoji}</span>
            <span className="font-display text-sm leading-tight">{m.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
