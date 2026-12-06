import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'debt-free',
  name: '빚 다 갚은 날',
  emoji: '🕊️',
  group: 'balance',
  desc: '빌린 돈을 모두 갚았어요.',
  hint: '빌린 돈이 있다면 남김없이 갚아 보세요.',
  small: true,
  title: '빚을 털어 낸',
  perk: { loanRate: 0.003 },
  check: (g) => g.stats.everBorrowed && g.debt <= 0,
}

export default item
