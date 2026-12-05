import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'academy-order',
  channel: 'call',
  from: '동네 학원 원장님',
  emoji: '🏫',
  text: '내일 아침에 커피 20잔 단체 주문 되나요? 선생님들 회의가 있어서요.',
  options: [
    { label: '네, 준비할게요!', energy: 10, effect: { cash: 6, trust: 1 }, reply: '20잔을 정성껏 준비했어요. 재료비 빼고 6만원이 남았어요!', best: true },
    { label: '죄송해요, 어려워요', effect: {}, reply: '다음에 꼭 주문해 주세요!' },
  ],
}

export default item
