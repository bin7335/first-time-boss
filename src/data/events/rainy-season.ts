import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'rainy-season',
  name: '긴 장마',
  emoji: '🌧️',
  tone: 'bad',
  seasons: [
    'summer'
  ],
  duration: 2,
  weight: 3,
  desc: '비가 계속 와서 거리에 사람이 없어요.',
  effects: {
    demandMult: 0.8
  }
}

export default item
