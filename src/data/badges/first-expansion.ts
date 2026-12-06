import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'first-expansion',
  name: '첫 사옥 확장',
  emoji: '🏠',
  group: 'growth',
  desc: '매장을 처음으로 넓혔어요.',
  hint: '매장을 한 번 넓혀 보세요.',
  title: '가게를 키운',
  perk: { rent: 0.01 },
  check: (g) => g.officeLevel >= 1,
}

export default item
