import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'typhoon',
  name: '태풍 상륙',
  emoji: '🌀',
  tone: 'bad',
  seasons: [
    'summer',
    'autumn'
  ],
  duration: 1,
  weight: 2,
  desc: '태풍으로 거리에 사람이 줄었어요. 과일 농사도 피해를 입어 과일 값이 올랐어요.',
  effects: {
    demandMult: 0.9,
    ingredientPriceMult: {
      fruit: 1.25
    }
  }
}

export default item
