// 면접 시뮬: 좋은 질문을 고르고(2번), 지원자의 질문에 답합니다(1번). 고른 말마다 지원자의 반응과 풀이가 나와요.
import { useRef, useState } from 'react'
import { Btn, Chip, cx } from '../../components/kit'
import { INTERVIEWS } from '../../data'
import { sfx } from '../sfx'
import { Box } from '../ui'
import { KEY_HINT, shuffle, useGameKeys, useKeyHints, useShake, type GameProps } from './util'

const ASKS = 2
const ANSWERS = 1

const REACTION = [
  { text: '분위기가 조금 어색해졌어요', tone: 'text-rose', chip: 'rose' },
  { text: '무난하게 넘어갔어요', tone: 'text-ink', chip: 'cream' },
  { text: '지원자의 눈이 반짝여요!', tone: 'text-leaf-deep', chip: 'leaf' },
] as const

export function Interview({ onDone, who }: GameProps & { who: { name: string; emoji: string } }) {
  const [rounds] = useState(() => {
    const asks = shuffle(INTERVIEWS.filter((r) => r.kind === 'ask')).slice(0, ASKS)
    const answers = shuffle(INTERVIEWS.filter((r) => r.kind === 'answer')).slice(0, ANSWERS)
    return [...asks, ...answers].map((def) => ({ def, order: shuffle(def.choices.map((_, i) => i)) }))
  })
  const [round, setRound] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const scoreRef = useRef(0)
  const [shaking, shake] = useShake()
  const hints = useKeyHints()

  const { def, order } = rounds[round]
  const max = rounds.length * 2
  const choice = picked === null ? null : def.choices[picked]
  const asking = def.kind === 'ask'

  const pick = (i: number) => {
    if (picked !== null) return
    const got = def.choices[i].score
    scoreRef.current += got
    setScore(scoreRef.current)
    setPicked(i)
    if (got === 2) sfx('pop')
    else if (got === 1) sfx('tap')
    else {
      sfx('miss')
      shake()
    }
  }

  // 숫자 키로도 고를 수 있어요. 고른 뒤에는 Enter로 넘어가요(버튼에 포커스가 가 있어요).
  useGameKeys((key) => {
    if (typeof key !== 'number' || picked !== null) return
    const i = order[key - 1]
    if (i === undefined) return
    pick(i)
    return true
  })

  const next = () => {
    if (round + 1 >= rounds.length) {
      onDone(scoreRef.current, max)
      return
    }
    setPicked(null)
    setRound(round + 1)
  }

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Chip tone="accent">
          {round + 1}/{rounds.length}
        </Chip>
        <Chip>{asking ? '내가 물어볼 차례' : '지원자가 물어봐요'}</Chip>
        <Chip tone="leaf">
          호감 {score}/{max}
        </Chip>
      </div>

      <div key={round} className="pop-in flex items-start gap-3">
        <div className="flex w-14 shrink-0 flex-col items-center">
          <span className="text-5xl leading-none">{who.emoji}</span>
          <span className="mt-1 text-center text-[11px] font-bold text-ink-soft">{who.name}</span>
        </div>
        <div className="min-h-[64px] flex-1 rounded-2xl border-2 border-line bg-paper p-3 font-display text-lg leading-snug">
          {asking ? choice ? `“${choice.reply}”` : <span className="text-ink-soft">(두근두근 기다리고 있어요)</span> : `“${def.prompt}”`}
        </div>
      </div>

      {!asking && choice && (
        <div className="pop-in mt-2 flex items-start gap-3">
          <div className="w-14 shrink-0" />
          <div className="flex-1 rounded-2xl border-2 border-line bg-cream/60 p-3 font-display text-base leading-snug">
            “{choice.reply}”
          </div>
        </div>
      )}

      <div className="mb-1 mt-3 text-[11px] font-bold text-ink-soft">{asking ? def.prompt : '뭐라고 답할까요?'}</div>
      <div className={cx('flex flex-col gap-2', shaking && 'miss-shake')}>
        {order.map((i, n) => {
          const c = def.choices[i]
          const isPicked = i === picked
          return (
            <button
              key={i}
              type="button"
              disabled={picked !== null}
              onClick={() => pick(i)}
              className={cx(
                'relative flex items-center gap-2 rounded-2xl border-2 px-4 py-3 text-left font-display text-base transition-transform',
                hints && n < 9 && 'pl-8',
                picked === null &&
                  'cursor-pointer border-line bg-paper shadow-[0_4px_0_0_var(--color-line)] active:translate-y-[3px] active:shadow-none',
                picked !== null &&
                  isPicked &&
                  (c.score === 2 ? 'border-leaf-deep bg-leaf/25' : c.score === 1 ? 'border-sun bg-sun/25' : 'border-rose bg-rose/15'),
                picked !== null && !isPicked && 'border-line bg-paper opacity-50',
              )}
            >
              {hints && n < 9 && (
                <kbd aria-hidden="true" className={KEY_HINT}>
                  {n + 1}
                </kbd>
              )}
              <span className="flex-1">{c.text}</span>
              {picked !== null && c.score === 2 && <span>⭐</span>}
            </button>
          )
        })}
      </div>

      {choice && (
        <div className="pop-in mt-3">
          <Box>
            <div className="flex items-center gap-2">
              <span className={cx('font-display text-base', REACTION[choice.score].tone)}>{REACTION[choice.score].text}</span>
              <Chip tone={REACTION[choice.score].chip}>호감 +{choice.score}</Chip>
            </div>
            <div className="mt-0.5">💡 {choice.why}</div>
          </Box>
          <div className="mt-3 flex justify-end">
            <Btn tone="primary" autoFocus onClick={next}>
              {round + 1 >= rounds.length ? '면접 마치기 ▶' : '다음 ▶'}
            </Btn>
          </div>
        </div>
      )}
    </div>
  )
}
