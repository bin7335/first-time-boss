import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'investment',
  name: '투자 유치 성공',
  emoji: '🤝',
  group: 'growth',
  desc: '투자자에게 투자를 받았어요.',
  title: '투자자가 알아본',
  check: (g) => g.investors.length > 0,
}

export default item
