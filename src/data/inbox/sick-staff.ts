import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'sick-staff',
  channel: 'chat',
  text: '사장님… 아침부터 열이 좀 나서요 🤒 오늘 조금 일찍 들어가도 될까요?',
  needs: { staff: true },
  boostEvent: 'fine-dust',
  options: [
    { label: '얼른 들어가서 쉬어요', energy: 10, effect: { condition: 12 }, reply: '남은 일은 사장님이 맡았어요. “푹 쉬고 올게요!” 컨디션 +12', best: true },
    { label: '조금만 더 버텨 줄래요?', effect: { condition: -8 }, reply: '끝까지 일했지만 많이 힘들어 보였어요. 컨디션 -8' },
  ],
}

export default item
