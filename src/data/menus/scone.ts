import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'scone',
  name: '스콘',
  emoji: '🥐',
  kind: 'dessert',
  price: 0.5,
  recipe: {
    flour: 1,
    butter: 1,
    milk: 1
  },
  appeal: 5,
  unlockOrder: 3
}

export default item
