import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'bean-price-surge',
  name: '원두 가격 급등',
  emoji: '📈',
  tone: 'bad',
  duration: 3,
  weight: 3,
  desc: '산지 흉작으로 원두 값이 크게 올랐어요.',
  effects: {
    ingredientPriceMult: {
      bean: 1.6
    }
  }
}

export default item
