import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'einspanner',
  name: '아인슈페너',
  emoji: '☕',
  kind: 'drink',
  price: 0.65,
  recipe: {
    bean: 2,
    milk: 2,
  },
  appeal: 7,
  seasonAppeal: {
    summer: 0.7,
    winter: 1.4,
  },
  unlockOrder: 9,
}

export default item
