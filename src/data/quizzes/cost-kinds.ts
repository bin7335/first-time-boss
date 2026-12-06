import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'cost-kinds',
  topic: '비용',
  theme: 'store',
  q: '다음 중 가게의 비용이 아닌 것은 무엇일까요?',
  choices: ['전단지 홍보비', '손님이 낸 음료값', '재료비'],
  answer: 1,
  why: '손님이 낸 돈은 매출이에요. 홍보비와 재료비는 쓰는 돈, 곧 비용이에요.',
}

export default item
