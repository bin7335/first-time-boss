import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'bean-deal',
  channel: 'call',
  from: '원두 거래처 과장님',
  emoji: '☕',
  text: '사장님, 이번 달만 원두를 10% 싸게 드릴 수 있어요. 200봉지 넣어 드릴까요?',
  boostEvent: 'bean-price-surge',
  options: [
    { label: '좋아요, 넣어 주세요', effect: { cash: -16, stock: { bean: 200 } }, reply: '원두 200봉지를 싸게 들였어요. (16만원)', best: true },
    { label: '이번엔 괜찮아요', effect: {}, reply: '필요하시면 언제든 연락 주세요.' },
  ],
}

export default item
