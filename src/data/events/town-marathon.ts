import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'town-marathon',
  name: '동네 마라톤 대회',
  emoji: '🏃',
  tone: 'good',
  seasons: [
    'autumn'
  ],
  duration: 1,
  weight: 2,
  desc: '가게 앞길이 마라톤 코스가 됐어요. 달리기를 마친 사람들이 시원한 음료를 찾아요.',
  effects: {
    demandMult: 1.12,
    menuAppealMult: {
      'fruit-ade': 1.4
    }
  }
}

export default item
