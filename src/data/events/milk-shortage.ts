import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'milk-shortage',
  name: '우유 파동',
  emoji: '🥛',
  tone: 'bad',
  duration: 2,
  weight: 2,
  desc: '우유 공급이 줄어 값이 올랐어요.',
  effects: {
    ingredientPriceMult: {
      milk: 1.5
    }
  }
}

export default item
