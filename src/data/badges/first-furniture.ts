import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'first-furniture',
  name: '첫 가구 꾸미기',
  emoji: '🪴',
  group: 'balance',
  desc: '가구를 처음 들여놨어요.',
  hint: '꾸미기에서 가구를 하나 놓아 보세요.',
  title: '공간을 가꾸는',
  perk: { energy: 5 },
  check: (g) => g.stats.furnitureBought > 0,
}

export default item
