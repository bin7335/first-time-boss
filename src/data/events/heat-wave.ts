import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'heat-wave',
  name: '폭염 특수',
  emoji: '☀️',
  tone: 'good',
  seasons: [
    'summer'
  ],
  duration: 2,
  weight: 3,
  desc: '너무 더워서 시원한 음료를 찾는 손님이 늘었어요.',
  effects: {
    demandMult: 1.08,
    menuAppealMult: {
      'fruit-ade': 1.8
    }
  }
}

export default item
