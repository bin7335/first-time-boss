import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'price-inflation',
  name: '물가 상승',
  emoji: '💸',
  tone: 'bad',
  minTier: 3,
  duration: 3,
  weight: 3,
  desc: '물가가 올라서 모든 재료 값이 한꺼번에 비싸졌어요.',
  effects: {
    ingredientPriceMult: {
      bean: 1.25,
      milk: 1.25,
      flour: 1.25,
      butter: 1.25,
      fruit: 1.25,
      tea: 1.25
    }
  }
}

export default item
