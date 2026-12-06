import type { DifficultyDef } from '../../engine/types'

const item: DifficultyDef = {
  id: 'hard',
  tier: 2,
  name: '고급',
  emoji: '❄️',
  concept: '투자 혹한기',
  desc: '런웨이가 빠듯하고 긴급 구제가 없어요. 경쟁사와 번아웃을 버텨야 해요.',
  startCash: 1600,
  rentMult: 1.44,
  demandMult: 0.89,
  rescueLimit: 0,
  eventSeverity: 1.4,
  badEventBias: 1.8,
  fixedCostCreep: 0,
  loanRate: 0.02
}

export default item
