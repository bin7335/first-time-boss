import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'first-snow',
  name: '첫눈 오는 날',
  emoji: '❄️',
  tone: 'good',
  seasons: [
    'winter'
  ],
  duration: 1,
  weight: 2,
  desc: '첫눈이 내리자 따뜻한 차를 마시러 오는 손님이 늘었어요.',
  effects: {
    demandMult: 1.08,
    menuAppealMult: {
      'black-tea': 1.5,
      'milk-tea': 1.4
    }
  }
}

export default item
