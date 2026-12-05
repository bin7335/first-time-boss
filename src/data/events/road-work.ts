import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'road-work',
  name: '도로 공사',
  emoji: '🚧',
  tone: 'bad',
  minTier: 1,
  duration: 2,
  weight: 3,
  desc: '가게 앞 도로 공사로 길이 막혀서 손님이 찾아오기 힘들어요.',
  effects: {
    demandMult: 0.85
  }
}

export default item
