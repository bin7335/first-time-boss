import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'butter-price-surge',
  name: '버터 가격 급등',
  emoji: '🧈',
  tone: 'bad',
  duration: 2,
  weight: 3,
  desc: '버터가 모자라서 값이 올랐어요. 쿠키와 빵을 만드는 비용이 늘어요.',
  effects: {
    ingredientPriceMult: {
      butter: 1.4
    }
  }
}

export default item
