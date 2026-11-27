import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'latte',
  name: '카페라떼',
  emoji: '🥛',
  kind: 'drink',
  price: 0.5,
  recipe: {
    bean: 1,
    milk: 1
  },
  appeal: 8,
  unlockOrder: 0
}

export default item
