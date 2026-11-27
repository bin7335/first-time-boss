import type { MenuDef } from '../../engine/types'

const item: MenuDef = {
  id: 'signature-latte',
  name: '시그니처 라떼',
  emoji: '✨',
  kind: 'drink',
  price: 0.7,
  recipe: {
    bean: 2,
    milk: 1
  },
  appeal: 8,
  unlockOrder: 5
}

export default item
