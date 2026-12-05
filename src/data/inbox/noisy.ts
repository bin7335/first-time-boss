import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'noisy',
  channel: 'complaint',
  from: '구석 자리 손님',
  emoji: '😣',
  text: '옆 테이블이 너무 시끄러워서 공부를 못 하겠어요.',
  boostEvent: 'exam-season',
  options: [
    { label: '조용한 자리로 옮겨 드릴게요', energy: 5, effect: { trust: 1 }, reply: '창가 자리로 옮긴 손님이 편하게 공부했어요.', best: true },
    { label: '옆 테이블에 살짝 부탁할게요', effect: {}, reply: '조금 조용해졌어요.' },
  ],
}

export default item
