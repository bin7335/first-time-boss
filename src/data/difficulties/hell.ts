import type { DifficultyDef } from '../../engine/types'

const item: DifficultyDef = {
  id: 'hell',
  tier: 3,
  name: '헬',
  emoji: '🔥',
  concept: 'AI 대격변 생존기',
  desc: '초소액 자금에 고정비가 매달 올라요. 60개월 생존 자체가 훈장.',
  startCash: 1100,
  rentMult: 1.17,
  demandMult: 0.85,
  rescueLimit: 0,
  eventSeverity: 1.6,
  badEventBias: 2.4,
  fixedCostCreep: 0.004,
  loanRate: 0.025
}

export default item
