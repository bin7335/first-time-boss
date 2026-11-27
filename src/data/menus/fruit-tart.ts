import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'fruit-tart',
  name: '과일 타르트',
  emoji: '🥧',
  kind: 'dessert',
  price: 0.75,
  recipe: {
    flour: 1,
    butter: 1,
    fruit: 1
  },
  appeal: 6,
  unlockOrder: 4
}

export default item
