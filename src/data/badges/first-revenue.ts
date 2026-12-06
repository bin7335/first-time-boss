import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'first-revenue',
  name: '첫 매출',
  emoji: '💰',
  group: 'growth',
  desc: '처음으로 매출이 발생했어요.',
  hint: '첫 달 결산을 해 보세요.',
  title: '첫 손님을 맞은',
  perk: { cash: 30 },
  check: (g) => g.history.some((h) => h.revenue > 0),
}

export default item
