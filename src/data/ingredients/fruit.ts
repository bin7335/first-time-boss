import type { IngredientDef } from '../../engine/types'

const item: IngredientDef = {
  id: 'fruit',
  name: '과일',
  emoji: '🍓',
  unitPrice: 0.12,
  perishable: true,
  seasonPrice: {
    summer: 0.7,
    autumn: 0.9,
    winter: 1.4
  }
}

export default item
