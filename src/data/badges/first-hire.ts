import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'first-hire',
  name: '첫 직원 채용',
  emoji: '🐾',
  group: 'balance',
  desc: '첫 동료가 생겼어요.',
  hint: '직원을 한 명 뽑아 보세요.',
  title: '동료를 얻은',
  perk: { energy: 5 },
  check: (g) => g.stats.hires > 0,
}

export default item
