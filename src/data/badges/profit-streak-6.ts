import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'profit-streak-6',
  name: '여섯 달 연속 흑자',
  emoji: '📊',
  group: 'balance',
  desc: '여섯 달 내리 이익을 냈어요.',
  hint: '여섯 달 연속으로 이익을 내 보세요.',
  small: true,
  title: '꾸준히 버는',
  perk: { rent: 0.01 },
  check: (g) => {
    let streak = 0
    for (const h of g.history) {
      streak = h.profit > 0 ? streak + 1 : 0
      if (streak >= 6) return true
    }
    return false
  },
}

export default item
