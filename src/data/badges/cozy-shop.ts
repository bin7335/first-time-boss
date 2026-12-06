import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'cozy-shop',
  name: '아기자기한 가게',
  emoji: '🪴',
  group: 'growth',
  desc: '가구가 20개를 넘었어요.',
  hint: '가구를 20개까지 놓아 보세요.',
  small: true,
  title: '가게를 예쁘게 꾸민',
  perk: { energy: 5 },
  check: (g) => g.furniture.length >= 20,
}

export default item
