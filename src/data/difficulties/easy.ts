import type { DifficultyDef } from '../../engine/types'

const item: DifficultyDef = {
  id: 'easy',
  tier: 0,
  name: '초급',
  emoji: '🌱',
  concept: '힐링 입문 창업',
  desc: '자금이 넉넉하고 긴급 구제가 무제한이에요. 꾸미기와 직원 모으기를 즐겨요.',
  startCash: 5000,
  rentMult: 0.8,
  demandMult: 1.15,
  rescueLimit: null,
  eventSeverity: 0.5,
  badEventBias: 0.5,
  fixedCostCreep: 0,
  loanRate: 0.01
}

export default item
