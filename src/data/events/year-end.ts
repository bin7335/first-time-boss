import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'year-end',
  name: '연말 시즌',
  emoji: '🎄',
  tone: 'good',
  seasons: [
    'winter'
  ],
  duration: 2,
  weight: 3,
  desc: '모임과 선물 수요로 케이크가 잘 팔려요.',
  effects: {
    demandMult: 1.18,
    menuAppealMult: {
      'fruit-cake': 1.7,
      'fruit-tart': 1.3
    }
  }
}

export default item
