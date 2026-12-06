import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'crisis',
  name: '분기 위기 돌파',
  emoji: '🛡️',
  group: 'challenge',
  desc: '나쁜 이벤트를 끝까지 버텨 냈어요.',
  hint: '나쁜 일이 닥쳐도 끝날 때까지 버텨 보세요.',
  title: '위기를 넘긴',
  perk: { cash: 50 },
  check: (g) => g.stats.crisesSurvived > 0,
}

export default item
