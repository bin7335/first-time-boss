import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'first-profit',
  name: '첫 흑자 전환',
  emoji: '📈',
  group: 'growth',
  desc: '한 달 순이익이 처음으로 0을 넘었어요.',
  hint: '한 달 순이익을 0보다 크게 만들어 보세요.',
  title: '흑자를 맛본',
  perk: { loanRate: 0.002 },
  check: (g) => g.history.some((h) => h.profit > 0),
}

export default item
