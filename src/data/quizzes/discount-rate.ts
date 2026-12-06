import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'discount-rate',
  topic: '할인 계산',
  theme: 'math',
  q: '5천원짜리 음료를 20% 할인하면 얼마일까요?',
  choices: ['3천원', '4천원', '4천5백원'],
  answer: 1,
  why: '5천원의 20%는 1천원이에요. 원래 값에서 할인 금액을 빼요.',
}

export default item
