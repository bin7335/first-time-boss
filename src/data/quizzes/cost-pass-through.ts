import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'cost-pass-through',
  topic: '재료비 인상',
  theme: 'math',
  q: '재료비가 한 잔에 500원 올랐어요. 한 잔에 남는 돈을 전과 같게 하려면 가격을 얼마나 올려야 할까요?',
  choices: ['500원', '1,000원', '올리지 않아도 돼요'],
  answer: 0,
  why: '남는 돈 = 가격 − 재료비예요. 재료비가 오른 만큼 가격을 올려야 남는 돈이 같아요.',
}

export default item
