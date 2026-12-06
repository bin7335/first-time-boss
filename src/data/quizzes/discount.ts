import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'discount',
  topic: '할인',
  theme: 'math',
  q: '4천원짜리 음료를 2천원으로 내렸더니 10잔 팔리던 것이 20잔 팔렸어요. 매출은 어떻게 됐을까요?',
  choices: ['두 배가 됐어요', '절반이 됐어요', '그대로예요'],
  answer: 2,
  why: '매출은 4만원으로 같아요. 하지만 재료는 두 배로 들어서 이익은 오히려 줄어요.',
}

export default item
