import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'tiramisu',
  name: '티라미수',
  emoji: '🍮',
  kind: 'dessert',
  price: 0.85,
  recipe: {
    bean: 1,
    flour: 2,
    milk: 2,
    butter: 1,
  },
  appeal: 6,
  unlockOrder: 12,
}

export default item
