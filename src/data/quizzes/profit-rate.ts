import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'profit-rate',
  topic: '이익률 계산',
  theme: 'math',
  q: '한 달 매출이 200만원이고 이익이 40만원이에요. 이익률은 몇 %일까요?',
  choices: ['40%', '5%', '20%'],
  answer: 2,
  why: '이익 ÷ 매출 × 100으로 구해요. 40만 ÷ 200만 = 0.2, 곧 20%예요.',
}

export default item
