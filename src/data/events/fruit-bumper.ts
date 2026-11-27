import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'fruit-bumper',
  name: '과일 풍년',
  emoji: '🍓',
  tone: 'good',
  duration: 3,
  weight: 2,
  desc: '과일이 풍년이라 값이 내렸어요.',
  effects: {
    ingredientPriceMult: {
      fruit: 0.6
    }
  }
}

export default item
