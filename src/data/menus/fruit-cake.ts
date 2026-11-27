import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'fruit-cake',
  name: '과일 생크림 케이크',
  emoji: '🍰',
  kind: 'dessert',
  price: 0.95,
  recipe: {
    flour: 2,
    butter: 1,
    fruit: 2,
    milk: 1
  },
  appeal: 7,
  seasonAppeal: {
    winter: 1.4
  },
  unlockOrder: 6
}

export default item
