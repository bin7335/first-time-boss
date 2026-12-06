import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'growth-rate',
  topic: '증가율 계산',
  theme: 'math',
  q: '지난달 매출은 100만원, 이번 달은 120만원이에요. 몇 % 늘었을까요?',
  choices: ['20%', '120%', '2%'],
  answer: 0,
  why: '늘어난 금액 ÷ 원래 금액 × 100이에요. 20만 ÷ 100만 = 0.2, 곧 20%예요.',
}

export default item
