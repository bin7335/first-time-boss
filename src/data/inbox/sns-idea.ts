import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'sns-idea',
  channel: 'chat',
  text: '사장님, 오늘 라떼 아트 예쁘게 나왔는데 가게 SNS에 올려도 돼요? 📸',
  needs: { staff: true },
  options: [
    { label: '좋아요, 부탁해요!', effect: { awareness: 1, condition: 3 }, reply: '사진에 좋아요가 꽤 달렸어요. 직원도 뿌듯해해요.', best: true },
    { label: '아직은 괜찮아요', effect: {}, reply: '알겠다고 답장이 왔어요.' },
  ],
}

export default item
