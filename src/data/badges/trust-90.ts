import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'trust-90',
  name: '고객 신뢰도 90',
  emoji: '💛',
  group: 'balance',
  desc: '고객 신뢰도가 90을 넘었어요.',
  hint: '고객 신뢰도를 90까지 올려 보세요.',
  title: '손님이 믿는',
  perk: { loanRate: 0.002 },
  check: (g) => g.trust >= 90,
}

export default item
