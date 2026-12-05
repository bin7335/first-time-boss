import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'fruit-bingsu',
  name: '과일 빙수',
  emoji: '🍧',
  kind: 'dessert',
  price: 0.8,
  recipe: {
    fruit: 3,
    milk: 2,
  },
  appeal: 6,
  seasonAppeal: {
    spring: 0.8,
    summer: 2,
    autumn: 0.7,
    winter: 0.3,
  },
  unlockOrder: 10,
}

export default item
