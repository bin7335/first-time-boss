import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'first-furniture',
  name: '첫 가구 꾸미기',
  emoji: '🪴',
  group: 'balance',
  desc: '가구를 처음 들여놨어요.',
  title: '공간을 가꾸는',
  check: (g) => g.stats.furnitureBought > 0,
}

export default item
