import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'lukewarm',
  channel: 'complaint',
  from: '창가 자리 손님',
  emoji: '😠',
  text: '음료가 너무 미지근해요. 따뜻한 걸 시켰는데요.',
  options: [
    { label: '다시 만들어 드릴게요', effect: { cash: -1, trust: 1 }, reply: '“이렇게 챙겨 주시다니!” 손님 표정이 풀렸어요.', best: true },
    { label: '다음에 쓰실 쿠폰을 드릴게요', effect: { cash: -1, regulars: 2 }, reply: '쿠폰을 받은 손님이 다시 오기로 했어요.' },
    { label: '죄송하다고만 말해요', effect: { trust: -1 }, reply: '손님이 아쉬운 얼굴로 나갔어요.' },
  ],
}

export default item
