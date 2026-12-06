import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'awareness-80',
  name: '동네 유명 가게',
  emoji: '📣',
  group: 'balance',
  desc: '인지도가 80을 넘었어요.',
  hint: '인지도를 80까지 올려 보세요.',
  small: true,
  title: '소문난 가게의',
  perk: { promo: 0.1 },
  check: (g) => g.awareness >= 80,
}

export default item
