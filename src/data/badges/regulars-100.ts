import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'regulars-100',
  name: '단골 100명',
  emoji: '🧡',
  group: 'growth',
  desc: '단골손님이 100명을 넘었어요.',
  hint: '단골손님을 100명까지 늘려 보세요.',
  small: true,
  title: '단골이 많은',
  perk: { ingredient: 0.02 },
  check: (g) => g.regulars >= 100,
}

export default item
