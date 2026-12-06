import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'revenue',
  topic: '매출',
  theme: 'math',
  q: '한 잔에 5천원인 음료를 20잔 팔았어요. 매출은 얼마일까요?',
  choices: ['10만원', '5만원', '25만원'],
  answer: 0,
  why: '매출은 가격에 판 개수를 곱한 값이에요. 비용을 빼기 전의 돈이에요.',
}

export default item
