import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'order-forecast',
  topic: '발주 예측',
  theme: 'store',
  q: '다음 달에 쓸 재료를 얼마나 살지 정할 때 가장 도움이 되는 것은 무엇일까요?',
  choices: ['가장 비싼 재료의 이름', '지난달에 팔린 양과 다가올 계절', '가게 간판의 크기'],
  answer: 1,
  why: '지난 기록과 계절을 보면 팔릴 양을 짐작할 수 있어요. 이렇게 미리 헤아려 주문하는 것이 발주 예측이에요.',
}

export default item
