import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'busy-month',
  name: '북적북적 한 달',
  emoji: '🎉',
  group: 'growth',
  desc: '한 달에 손님 1,000명을 맞았어요.',
  hint: '한 달에 손님 1,000명을 맞아 보세요.',
  small: true,
  title: '북적이는 가게의',
  perk: { energy: 5 },
  check: (g) => g.history.some((h) => h.served >= 1000),
}

export default item
