import type { DifficultyDef } from '../../engine/types'

const item: DifficultyDef = {
  id: 'normal',
  tier: 1,
  name: '중급',
  emoji: '☕',
  concept: '표준 스타트업',
  desc: '런웨이 관리와 AI·감성 밸런스가 핵심이에요. 긴급 구제 1회.',
  startCash: 2100,
  rentMult: 1.31,
  demandMult: 0.94,
  rescueLimit: 1,
  eventSeverity: 1.5,
  badEventBias: 1.8,
  fixedCostCreep: 0.003,
  loanRate: 0.015
}

export default item
