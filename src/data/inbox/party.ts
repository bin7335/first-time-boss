import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'party',
  channel: 'call',
  from: '단골 손님 어머님',
  emoji: '🎂',
  text: '아이 생일이라 주말에 친구들이랑 가게 한쪽에서 작은 파티를 하고 싶은데, 예약 될까요?',
  boostEvent: 'school-festival',
  options: [
    { label: '자리를 꾸며 둘게요', energy: 15, effect: { cash: 4, regulars: 1 }, reply: '아이들이 신나게 놀다 갔어요. 4만원 매출에 단골도 한 분 늘었어요!', best: true },
    { label: '자리만 비워 둘게요', effect: { cash: 2 }, reply: '조용히 파티를 하고 갔어요. 2만원 매출!' },
  ],
}

export default item
