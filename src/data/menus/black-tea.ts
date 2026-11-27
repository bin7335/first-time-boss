import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'black-tea',
  name: '홍차',
  emoji: '🍵',
  kind: 'drink',
  price: 0.45,
  recipe: {
    tea: 1
  },
  appeal: 4,
  seasonAppeal: {
    winter: 1.3
  },
  unlockOrder: 0
}

export default item
