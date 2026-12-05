import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'long-wait',
  channel: 'complaint',
  from: '계산대 앞 손님',
  emoji: '⏳',
  text: '주문한 지 한참 됐는데 아직이에요? 약속이 있어서요.',
  options: [
    { label: '제가 바로 만들어 드릴게요', energy: 5, effect: { trust: 1 }, reply: '금방 받아 든 손님이 고맙다며 나갔어요.', best: true },
    { label: '쿠키 하나 서비스로 드릴게요', effect: { cash: -1, regulars: 1 }, reply: '쿠키를 받은 손님이 “다음에 또 올게요” 했어요.' },
    { label: '조금만 더 기다려 주세요', effect: { trust: -1 }, reply: '손님이 시계를 보며 한숨을 쉬었어요.' },
  ],
}

export default item
