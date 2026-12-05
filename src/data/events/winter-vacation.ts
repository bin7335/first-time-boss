import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'winter-vacation',
  name: '겨울 방학 한산함',
  emoji: '⛄',
  tone: 'bad',
  seasons: [
    'winter'
  ],
  duration: 2,
  weight: 2,
  desc: '학교가 방학이라 학생 손님이 줄었어요.',
  effects: {
    demandMult: 0.9
  }
}

export default item
