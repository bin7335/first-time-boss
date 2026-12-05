import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'survive-60',
  name: '5년 생존 완주',
  emoji: '🏆',
  group: 'challenge',
  desc: '60개월을 버텼어요.',
  hint: '5년 동안 가게를 지켜 보세요.',
  title: '5년을 버틴',
  check: (g) => g.turn >= 60 && g.phase !== 'bankrupt',
}

export default item
