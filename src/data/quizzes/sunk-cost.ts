import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'sunk-cost',
  topic: '매몰비용',
  theme: 'economy',
  q: '이미 50만원을 들여 만든 새 메뉴가 몇 달째 안 팔려요. 어떻게 생각하는 게 좋을까요?',
  choices: ['들인 돈이 아까우니 무조건 계속 팔아요', '손님이 알아줄 때까지 가격을 두 배로 올려요', '이미 쓴 돈은 되돌릴 수 없으니, 앞으로 얻을 것과 잃을 것을 보고 정해요'],
  answer: 2,
  why: '되찾을 수 없는 지난 비용을 매몰비용이라고 해요. 결정은 앞날을 보고 내려요.',
}

export default item
