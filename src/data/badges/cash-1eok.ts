import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'cash-1eok',
  name: '든든한 비상금',
  emoji: '🐷',
  group: 'balance',
  desc: '현금을 1억 넘게 모았어요.',
  hint: '현금을 1억까지 모아 보세요.',
  small: true,
  title: '곳간이 넉넉한',
  perk: { ingredient: 0.02 },
  check: (g) => g.cash >= 10000,
}

export default item
