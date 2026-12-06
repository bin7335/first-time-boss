import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'wage-math',
  topic: '임금 계산',
  theme: 'math',
  q: '시급 1만원으로 하루 4시간씩 5일 일하면 받는 돈은 얼마일까요? (계산 연습용 숫자이고, 주휴수당은 빼요)',
  choices: ['4만원', '5만원', '20만원'],
  answer: 2,
  why: '시급 × 일한 시간이에요. 4시간 × 5일 = 20시간, 20시간 × 1만원 = 20만원이에요.',
}

export default item
