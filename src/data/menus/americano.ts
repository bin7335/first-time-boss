import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'americano',
  name: '아메리카노',
  emoji: '☕',
  kind: 'drink',
  price: 0.4,
  recipe: {
    bean: 1
  },
  appeal: 10,
  unlockOrder: 0
}

export default item
