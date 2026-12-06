import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'cost-rate-math',
  topic: '원가율 계산',
  theme: 'math',
  q: '4천원짜리 음료의 재료비가 1천원이에요. 원가율은 몇 %일까요?',
  choices: ['40%', '75%', '25%'],
  answer: 2,
  why: '재료비 ÷ 가격 × 100으로 구해요. 1천 ÷ 4천 = 0.25, 곧 25%예요.',
}

export default item
