// 재료 짝 잇기(창고 정리): 같은 재료 두 칸을 '두 번까지 꺾인 선'으로 이을 수 있으면 함께 치워요.
// 선은 판 바깥 테두리로 돌아가도 돼요. 판은 반드시 다 치울 수 있게 만들고, 이을 짝이 없으면 저절로 섞어요.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Btn, Chip, cx } from '../../components/kit'
import { anyMove, COLS, findPath, ITEMS, makeBoard, reshuffle, ROWS, type Board, type Pt } from './shisen'
import { sfx } from '../sfx'
import type { GameProps } from './util'

const TIME = 120
/** 남은 시간이 이만큼(25%, 30초) 아래면 시계가 빨개지고 1초마다 똑 소리가 나요. */
const LOW_SEC = Math.floor(TIME * 0.25)
/** 힌트 한 번에 줄어드는 시간(초) */
const HINT_COST = 10
/** 이을 수 없는 짝을 고르면 줄어드는 시간(초) */
const MISS_COST = 2

export function ShisenMatch({ onDone }: GameProps) {
  const [board, setBoard] = useState<Board>(makeBoard)
  const [sel, setSel] = useState<number | null>(null)
  const [line, setLine] = useState<Pt[] | null>(null)
  const [hint, setHint] = useState<[number, number] | null>(null)
  const [left, setLeft] = useState(TIME)
  const [shuffled, setShuffled] = useState(false)
  const [miss, setMiss] = useState<number | null>(null)
  const done = useRef(false)
  const total = ITEMS.length * 2
  const cleared = useMemo(() => board.filter((x) => x < 0).length / 2, [board])

  const finish = (pairs: number) => {
    if (done.current) return
    done.current = true
    // 다 치우면 최고, 70% 이상 좋아요, 그 아래 아쉬워요
    const ratio = pairs / total
    const grade = ratio >= 1 ? 'great' : ratio >= 0.7 ? 'good' : 'poor'
    window.setTimeout(() => onDone(pairs, total, { unit: '치운 짝', grade }), 450)
  }

  useEffect(() => {
    if (done.current) return
    if (left <= 0) {
      finish(cleared)
      return
    }
    if (left <= LOW_SEC) sfx('tock')
    const id = window.setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left])

  // 이을 짝이 없으면 저절로 섞어요.
  useEffect(() => {
    if (cleared === total || done.current) return
    if (!anyMove(board)) {
      setBoard(reshuffle(board))
      setShuffled(true)
      const id = window.setTimeout(() => setShuffled(false), 1400)
      return () => window.clearTimeout(id)
    }
  }, [board, cleared, total])

  const pt = (i: number): Pt => ({ r: Math.floor(i / COLS), c: i % COLS })

  const tap = (i: number) => {
    if (done.current || board[i] < 0 || line) return
    if (sel === null || sel === i) {
      sfx('tap')
      setSel(sel === i ? null : i)
      return
    }
    const path = board[sel] === board[i] ? findPath(board, pt(sel), pt(i)) : null
    if (!path) {
      sfx('miss')
      // 같은 재료인데 길이 막힌 경우만 시간을 깎아요(다른 재료를 누른 건 고르기를 바꾼 걸로 봐요).
      if (board[sel] === board[i]) setLeft((n) => Math.max(1, n - MISS_COST))
      setMiss(i)
      window.setTimeout(() => setMiss(null), 300)
      setSel(board[sel] === board[i] ? sel : i)
      return
    }
    const a = sel
    sfx('pop')
    setLine(path)
    setHint(null)
    window.setTimeout(() => {
      setBoard((b) => {
        const next = [...b]
        next[a] = -1
        next[i] = -1
        const pairs = next.filter((x) => x < 0).length / 2
        if (pairs === total) finish(pairs)
        return next
      })
      setLine(null)
      setSel(null)
    }, 260)
  }

  const showHint = () => {
    if (done.current) return
    const m = anyMove(board)
    if (!m) return
    sfx('tick')
    setHint(m)
    setLeft((n) => Math.max(1, n - HINT_COST))
  }

  const pct = cleared / total
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Chip tone="leaf">
          치운 짝 {cleared}/{total}
        </Chip>
        <Chip tone={left <= LOW_SEC ? 'rose' : left <= 50 ? 'accent' : 'cream'}>⏱ {left}초</Chip>
        <Btn size="sm" onClick={showHint}>
          💡 힌트 (-{HINT_COST}초)
        </Btn>
        <span className="text-xs text-ink-soft">{shuffled ? '이을 짝이 없어서 섞었어요!' : '같은 재료를 두 번까지 꺾인 선으로 이어요'}</span>
      </div>
      <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-leaf transition-[width] duration-300" style={{ width: `${pct * 100}%` }} />
      </div>

      <div className="relative mx-auto w-full max-w-[620px]" style={{ aspectRatio: `${COLS + 1} / ${ROWS + 1}` }}>
        <div
          className="absolute grid gap-1"
          style={{
            left: `${50 / (COLS + 1)}%`,
            right: `${50 / (COLS + 1)}%`,
            top: `${50 / (ROWS + 1)}%`,
            bottom: `${50 / (ROWS + 1)}%`,
            gridTemplateColumns: `repeat(${COLS}, 1fr)`,
            gridTemplateRows: `repeat(${ROWS}, 1fr)`,
          }}
        >
          {board.map((v, i) => {
            const hinted = hint && (hint[0] === i || hint[1] === i)
            return (
              <button
                key={i}
                type="button"
                aria-label={v < 0 ? '빈칸' : ITEMS[v]}
                disabled={v < 0}
                onClick={() => tap(i)}
                className={cx(
                  'flex items-center justify-center rounded-lg border-2 text-lg transition-[transform,opacity] duration-200 sm:text-2xl',
                  v < 0
                    ? 'pointer-events-none scale-75 border-transparent opacity-0'
                    : 'cursor-pointer bg-paper shadow-[0_3px_0_0_var(--color-line)] active:translate-y-[2px]',
                  v >= 0 && (sel === i ? 'border-accent-deep bg-accent/20 -translate-y-0.5' : 'border-line'),
                  hinted && 'animate-pulse border-leaf-deep bg-leaf/25',
                  miss === i && 'miss-shake border-rose bg-rose/15',
                )}
              >
                {v >= 0 && ITEMS[v]}
              </button>
            )
          })}
        </div>
        {line && (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${COLS + 1} ${ROWS + 1}`} preserveAspectRatio="none">
            <polyline
              points={line.map((p) => `${p.c + 1},${p.r + 1}`).join(' ')}
              fill="none"
              stroke="var(--color-leaf-deep)"
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        )}
      </div>
    </div>
  )
}
