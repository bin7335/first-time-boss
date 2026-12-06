import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'crisis-10',
  name: '위기 열 번 넘기기',
  emoji: '🌪️',
  group: 'challenge',
  desc: '나쁜 일을 열 번이나 이겨 냈어요.',
  hint: '나쁜 일을 열 번 버텨 보세요.',
  small: true,
  title: '위기에 강한',
  perk: { energy: 5 },
  check: (g) => g.stats.crisesSurvived >= 10,
}

export default item
