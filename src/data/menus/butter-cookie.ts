import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'butter-cookie',
  name: '버터 쿠키',
  emoji: '🍪',
  kind: 'dessert',
  price: 0.35,
  recipe: {
    flour: 1,
    butter: 1
  },
  appeal: 5,
  unlockOrder: 0
}

export default item
