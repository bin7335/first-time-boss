import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'wheat-harvest',
  name: '햇밀 풍년',
  emoji: '🌾',
  tone: 'good',
  seasons: [
    'summer'
  ],
  duration: 3,
  weight: 2,
  desc: '올해 밀 농사가 잘돼서 밀가루 값이 내렸어요. 빵과 쿠키를 더 싸게 만들 수 있어요.',
  effects: {
    ingredientPriceMult: {
      flour: 0.7
    }
  }
}

export default item
