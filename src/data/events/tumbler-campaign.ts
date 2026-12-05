import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'tumbler-campaign',
  name: '지구의 날 텀블러 캠페인',
  emoji: '♻️',
  tone: 'good',
  seasons: [
    'spring'
  ],
  duration: 1,
  weight: 2,
  desc: '텀블러를 가져온 손님에게 할인해 줬더니 환경을 생각하는 가게로 소문났어요.',
  effects: {
    trustDelta: 4,
    awarenessDelta: 5
  }
}

export default item
