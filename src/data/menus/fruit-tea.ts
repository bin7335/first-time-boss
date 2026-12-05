import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'fruit-tea',
  name: '과일 티',
  emoji: '🫖',
  kind: 'drink',
  price: 0.55,
  recipe: {
    tea: 1,
    fruit: 1,
  },
  appeal: 6,
  seasonAppeal: {
    autumn: 1.3,
  },
  unlockOrder: 8,
}

export default item
