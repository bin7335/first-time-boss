import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'no-rescue-3y',
  name: '3년을 내 힘으로',
  emoji: '🧗',
  group: 'challenge',
  desc: '긴급 도움 없이 3년을 버텼어요.',
  hint: '긴급 도움을 받지 않고 3년을 버텨 보세요.',
  small: true,
  title: '스스로 일어선',
  perk: { rent: 0.01 },
  check: (g) => g.turn >= 36 && g.phase !== 'bankrupt' && g.stats.rescuesUsed === 0,
}

export default item
