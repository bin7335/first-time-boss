import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'fruit-waffle',
  name: '과일 와플',
  emoji: '🧇',
  kind: 'dessert',
  price: 0.7,
  recipe: {
    flour: 2,
    butter: 1,
    milk: 1,
    fruit: 1,
  },
  appeal: 6,
  unlockOrder: 11,
}

export default item
