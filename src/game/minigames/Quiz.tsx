// 경영 퀴즈: 세 문제를 풀고, 고른 뒤에는 왜 그런지 한 줄 풀이를 봅니다.
import { useRef, useState } from 'react'
import { Btn, Chip, cx } from '../../components/kit'
import { QUIZZES } from '../../data'
import { Box } from '../ui'
import { shuffle, type GameProps } from './util'

const ROUNDS = 3

export function Quiz({ onDone }: GameProps) {
  const [rounds] = useState(() =>
    shuffle(QUIZZES)
      .slice(0, ROUNDS)
      // 보기 순서도 섞어서, 정답 자리가 매번 달라지게 합니다.
      .map((quiz) => ({ quiz, order: shuffle(quiz.choices.map((_, i) => i)) })),
  )
  const [round, setRound] = useState(0)
  /** 고른 보기(원래 번호). 아직 안 골랐으면 null */
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const scoreRef = useRef(0)

  const { quiz, order } = rounds[round]
  const right = picked === quiz.answer

  const pick = (i: number) => {
    if (picked !== null) return
    if (i === quiz.answer) {
      scoreRef.current += 1
      setScore(scoreRef.current)
    }
    setPicked(i)
  }

  const next = () => {
    if (round + 1 >= rounds.length) {
      onDone(scoreRef.current, rounds.length)
      return
    }
    setPicked(null)
    setRound(round + 1)
  }

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Chip tone="accent">
          문제 {round + 1}/{rounds.length}
        </Chip>
        <Chip>{quiz.topic}</Chip>
        <Chip tone="leaf">정답 {score}</Chip>
      </div>

      <div key={round} className="pop-in rounded-2xl border-2 border-line bg-paper p-4 font-display text-lg leading-snug">
        {quiz.q}
      </div>

      <div className="mt-3 flex flex-col gap-2">
        {order.map((i) => {
          const isAnswer = i === quiz.answer
          const isPicked = i === picked
          return (
            <button
              key={i}
              type="button"
              disabled={picked !== null}
              onClick={() => pick(i)}
              className={cx(
                'flex items-center gap-2 rounded-2xl border-2 px-4 py-3 text-left font-display text-base transition-transform',
                picked === null &&
                  'cursor-pointer border-line bg-paper shadow-[0_4px_0_0_var(--color-line)] active:translate-y-[3px] active:shadow-none',
                picked !== null && isAnswer && 'border-leaf-deep bg-leaf/25',
                picked !== null && isPicked && !isAnswer && 'border-rose bg-rose/15',
                picked !== null && !isAnswer && !isPicked && 'border-line bg-paper opacity-50',
              )}
            >
              <span className="flex-1">{quiz.choices[i]}</span>
              {picked !== null && isAnswer && <span>⭕</span>}
              {picked !== null && isPicked && !isAnswer && <span>❌</span>}
            </button>
          )
        })}
      </div>

      {picked !== null && (
        <div className="pop-in mt-3">
          <Box>
            <div className={cx('font-display text-base', right ? 'text-leaf-deep' : 'text-rose')}>
              {right ? '정답이에요!' : '아쉬워요!'}
            </div>
            <div className="mt-0.5">💡 {quiz.why}</div>
          </Box>
          <div className="mt-3 flex justify-end">
            <Btn tone="primary" onClick={next}>
              {round + 1 >= rounds.length ? '결과 보기 ▶' : '다음 문제 ▶'}
            </Btn>
          </div>
        </div>
      )}
    </div>
  )
}
