import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'praise',
  channel: 'chat',
  text: '사장님! 단골손님이 사장님 커피가 동네에서 제일 맛있대요 😊',
  needs: { staff: true },
  options: [
    { label: '👍 우리 덕분이에요!', effect: { condition: 5, trust: 1 }, reply: '칭찬을 나누니 가게 분위기가 좋아졌어요.', best: true },
  ],
}

export default item
