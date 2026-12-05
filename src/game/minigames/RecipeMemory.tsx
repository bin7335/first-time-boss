// 레시피 순서 외우기: 재료가 나오는 순서를 보고, 같은 순서로 누릅니다.
import { useEffect, useRef, useState } from 'react'
import { Chip, cx } from '../../components/kit'
import { INGREDIENTS } from '../../data'
import type { IngredientDef } from '../../engine/types'
import { sfx } from '../sfx'
import { KEY_HINT, pickOne, useGameKeys, useKeyHints, useShake, type GameProps } from './util'

/** 도전마다 외울 재료 수 */
const LENGTHS = [3, 4, 5]
const SHOW_MS = 620
const GAP_MS = 180

type Phase = 'show' | 'input' | 'ok' | 'bad'

export function RecipeMemory({ onDone }: GameProps) {
  const [recipes] = useState(() => LENGTHS.map((n) => Array.from({ length: n }, () => pickOne(INGREDIENTS))))
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<Phase>('show')
  /** 보여 주는 중: 짝수면 재료, 홀수면 잠깐 빈칸(같은 재료가 연달아 나와도 구분되게) */
  const [tick, setTick] = useState(0)
  const [picked, setPicked] = useState<IngredientDef[]>([])
  const [score, setScore] = useState(0)
  const scoreRef = useRef(0)
  const [shaking, shake] = useShake()
  const hints = useKeyHints()

  const recipe = recipes[round]

  // 재료가 하나 나올 때마다 작게 틱 소리를 내요.
  useEffect(() => {
    if (phase === 'show' && tick % 2 === 0 && tick < recipe.length * 2) sfx('tick')
  }, [phase, tick, recipe.length])

  useEffect(() => {
    if (phase !== 'show') return
    if (tick >= recipe.length * 2) {
      const t = window.setTimeout(() => setPhase('input'), 0)
      return () => window.clearTimeout(t)
    }
    const t = window.setTimeout(() => setTick(tick + 1), tick % 2 === 0 ? SHOW_MS : GAP_MS)
    return () => window.clearTimeout(t)
  }, [phase, tick, recipe.length])

  useEffect(() => {
    if (phase !== 'ok' && phase !== 'bad') return
    const t = window.setTimeout(() => {
      if (round + 1 >= recipes.length) {
        onDone(scoreRef.current, recipes.length)
        return
      }
      setPicked([])
      setTick(0)
      setPhase('show')
      setRound(round + 1)
    }, 1000)
    return () => window.clearTimeout(t)
  }, [phase, round, recipes.length, onDone])

  const tap = (item: IngredientDef) => {
    if (phase !== 'input') return
    const next = [...picked, item]
    setPicked(next)
    if (recipe[next.length - 1].id !== item.id) {
      sfx('miss')
      shake()
      setPhase('bad')
      return
    }
    if (next.length === recipe.length) {
      scoreRef.current += 1
      setScore(scoreRef.current)
      sfx('pop')
      setPhase('ok')
      return
    }
    sfx('tap')
  }

  // 숫자 키 1-6으로 재료를 눌러요.
  useGameKeys((key) => {
    if (typeof key !== 'number' || phase !== 'input') return
    const item = INGREDIENTS[key - 1]
    if (!item) return
    tap(item)
    return true
  })

  const showing = phase === 'show' && tick % 2 === 0 ? recipe[tick / 2] : null
  const nth = Math.min(recipe.length, Math.floor(tick / 2) + 1)

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Chip tone="accent">
          도전 {round + 1}/{recipes.length}
        </Chip>
        <Chip>재료 {recipe.length}개</Chip>
        <Chip tone="leaf">성공 {score}</Chip>
      </div>

      <div className="flex h-36 flex-col items-center justify-center rounded-2xl border-2 border-line bg-paper">
        {phase === 'show' && (
          <>
            <div className="h-16 text-6xl leading-none">{showing && <span className="pop-in inline-block">{showing.emoji}</span>}</div>
            <div className="mt-2 font-display text-sm text-ink-soft">
              잘 보세요! {nth}/{recipe.length}
            </div>
          </>
        )}
        {phase === 'input' && <div className="font-display text-lg">같은 순서로 눌러요!</div>}
        {phase === 'ok' && <div className="font-display text-xl text-leaf-deep">⭕ 완벽한 레시피예요!</div>}
        {phase === 'bad' && (
          <div className="text-center">
            <div className="font-display text-xl text-rose">❌ 순서가 달라요…</div>
            <div className="mt-1 text-2xl">{recipe.map((r) => r.emoji).join(' ')}</div>
          </div>
        )}
      </div>

      <div className={cx('mt-3 flex items-center justify-center gap-1.5', shaking && 'miss-shake')}>
        {recipe.map((r, i) => (
          <span
            key={i}
            className={cx(
              'flex h-11 w-11 items-center justify-center rounded-xl border-2 text-2xl',
              i < picked.length ? (picked[i].id === r.id ? 'border-leaf bg-leaf/20' : 'border-rose bg-rose/20') : 'border-line bg-cream/60',
            )}
          >
            {picked[i]?.emoji}
          </span>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {INGREDIENTS.map((item, i) => (
          <button
            key={item.id}
            type="button"
            disabled={phase !== 'input'}
            onClick={() => tap(item)}
            className="relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-line bg-paper px-2 py-3 shadow-[0_4px_0_0_var(--color-line)] transition-transform active:translate-y-[3px] active:shadow-none disabled:cursor-default disabled:opacity-50"
          >
            {hints && i < 9 && (
              <kbd aria-hidden="true" className={KEY_HINT}>
                {i + 1}
              </kbd>
            )}
            <span className="text-3xl leading-none">{item.emoji}</span>
            <span className="font-display text-sm leading-tight">{item.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
