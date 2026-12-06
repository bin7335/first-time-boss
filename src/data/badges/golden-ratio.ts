import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'golden-ratio',
  name: 'AI-감성 황금비율',
  emoji: '⚖️',
  group: 'balance',
  desc: '황금비율을 6개월 연속 유지했어요.',
  hint: 'AI와 사람 손의 황금비율을 6개월 이어 가 보세요.',
  title: '황금비율을 찾은',
  perk: { promo: 0.1 },
  check: (g) => g.stats.bestGoldenStreak >= 6,
}

export default item
