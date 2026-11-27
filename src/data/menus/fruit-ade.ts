import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'fruit-ade',
  name: '과일 에이드',
  emoji: '🍹',
  kind: 'drink',
  price: 0.6,
  recipe: {
    fruit: 2
  },
  appeal: 7,
  seasonAppeal: {
    summer: 1.6,
    winter: 0.5
  },
  unlockOrder: 2
}

export default item
