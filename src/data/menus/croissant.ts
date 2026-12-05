import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'croissant',
  name: '크루아상',
  emoji: '🥐',
  kind: 'dessert',
  price: 0.5,
  recipe: {
    flour: 2,
    butter: 2,
  },
  appeal: 6,
  unlockOrder: 7,
}

export default item
