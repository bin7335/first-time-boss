import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'cherry-festival',
  name: '벚꽃 축제',
  emoji: '🌸',
  tone: 'good',
  seasons: [
    'spring'
  ],
  duration: 2,
  weight: 3,
  desc: '동네에 벚꽃 축제가 열려 유동 인구가 늘었어요.',
  effects: {
    demandMult: 1.25
  }
}

export default item
