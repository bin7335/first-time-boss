import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'rent-hike',
  name: '임대료 인상',
  emoji: '🏢',
  tone: 'bad',
  duration: 1,
  weight: 2,
  desc: '건물주가 월세를 올렸어요. 앞으로 계속 적용돼요.',
  effects: {
    rentMult: 1.1
  }
}

export default item
