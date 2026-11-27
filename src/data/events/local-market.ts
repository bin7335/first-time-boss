import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'local-market',
  name: '가을 플리마켓',
  emoji: '🍂',
  tone: 'good',
  seasons: [
    'autumn'
  ],
  duration: 2,
  weight: 3,
  desc: '가게 앞 골목에서 플리마켓이 열려요.',
  effects: {
    demandMult: 1.15
  }
}

export default item
