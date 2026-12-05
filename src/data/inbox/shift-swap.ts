import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'shift-swap',
  channel: 'chat',
  text: '사장님, 내일 집에 일이 생겼는데… 혹시 대타 가능할까요? 🙏',
  needs: { staff: true },
  options: [
    { label: '내가 대신 일할게요', energy: 15, effect: { condition: 15 }, reply: '고맙다는 답장이 왔어요. 컨디션 +15', best: true },
    { label: '다른 날로 미뤄 줄래요?', effect: { condition: -10 }, reply: '알겠다고 했지만 조금 속상해 보여요. 컨디션 -10' },
  ],
}

export default item
