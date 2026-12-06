import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'team-4',
  name: '든든한 팀',
  emoji: '🤝',
  group: 'growth',
  desc: '직원 4명과 함께 일해요.',
  hint: '직원 4명과 함께 일해 보세요.',
  small: true,
  title: '팀을 꾸린',
  perk: { energy: 10 },
  check: (g) => g.staff.length >= 4,
}

export default item
