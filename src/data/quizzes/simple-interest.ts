import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'simple-interest',
  topic: '이자 계산',
  theme: 'math',
  q: '10만원을 1년에 5% 이자를 주는 예금에 1년 동안 맡기면 이자는 얼마일까요? (세금은 생각하지 않아요)',
  choices: ['500원', '5천원', '5만원'],
  answer: 1,
  why: '원금 × 이자율이 이자예요. 10만원 × 0.05 = 5천원이에요.',
}

export default item
