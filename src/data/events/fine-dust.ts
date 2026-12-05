import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'fine-dust',
  name: '미세먼지 심한 날',
  emoji: '😷',
  tone: 'bad',
  seasons: [
    'spring'
  ],
  duration: 1,
  weight: 2,
  desc: '미세먼지가 심해서 사람들이 밖에 잘 나오지 않아요.',
  effects: {
    demandMult: 0.9
  }
}

export default item
