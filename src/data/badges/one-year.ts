import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'one-year',
  name: '첫 돌잔치',
  emoji: '🎂',
  group: 'growth',
  desc: '가게 문을 연 지 1년이 됐어요.',
  hint: '1년 동안 가게를 지켜 보세요.',
  small: true,
  title: '첫 돌을 맞은',
  perk: { energy: 10 },
  check: (g) => g.turn >= 12 && g.phase !== 'bankrupt',
}

export default item
