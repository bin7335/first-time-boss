import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'radio',
  channel: 'call',
  from: '동네 라디오 작가님',
  emoji: '📻',
  text: '오후 방송에서 동네 가게를 소개하는데요, 사장님 전화 인터뷰 5분 가능하세요?',
  boostEvent: 'sns-viral',
  options: [
    { label: '좋아요, 지금 할게요!', energy: 10, effect: { awareness: 3 }, reply: '방송을 들은 손님이 가게 이름을 말하며 들어왔어요!', best: true },
    { label: '오늘은 바빠서요', effect: {}, reply: '다음 기회에 다시 연락 주신대요.' },
  ],
}

export default item
