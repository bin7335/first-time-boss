import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'milk-tea',
  name: '밀크티',
  emoji: '🧋',
  kind: 'drink',
  price: 0.55,
  recipe: {
    tea: 1,
    milk: 1
  },
  appeal: 6,
  unlockOrder: 1
}

export default item
