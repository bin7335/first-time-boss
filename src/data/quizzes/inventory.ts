import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'inventory',
  topic: '재고',
  theme: 'store',
  q: '아직 쓰거나 팔지 않고 가게에 쌓아 둔 재료와 물건을 무엇이라고 할까요?',
  choices: ['재고', '매출', '지분'],
  answer: 0,
  why: '재고가 너무 많으면 버릴 위험이 커지고, 너무 적으면 품절이 나요.',
}

export default item
