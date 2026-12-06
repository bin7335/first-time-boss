import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'second-expansion',
  name: '가장 넓은 매장',
  emoji: '🏬',
  group: 'growth',
  desc: '매장을 두 번 넓혔어요.',
  hint: '매장을 두 번 넓혀 보세요.',
  small: true,
  title: '큰 매장을 가진',
  perk: { rent: 0.01 },
  check: (g) => g.officeLevel >= 2,
}

export default item
