import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'hell-no-loan',
  name: '헬 모드 무대출 생존',
  emoji: '🔥',
  group: 'challenge',
  desc: '헬 난이도를 대출 없이 완주했어요.',
  hint: '헬 난이도에서 한 번도 빌리지 않고 5년을 버텨 보세요.',
  title: '불지옥에서 빚 없이 살아남은',
  perk: { cash: 300 },
  check: (g) => g.turn >= 60 && g.phase !== 'bankrupt' && g.difficultyId === 'hell' && !g.stats.everBorrowed,
}

export default item
