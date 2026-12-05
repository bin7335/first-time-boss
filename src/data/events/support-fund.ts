import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'support-fund',
  name: '소상공인 지원금',
  emoji: '🏛️',
  tone: 'good',
  duration: 1,
  weight: 2,
  desc: '작은 가게를 돕는 나라 지원 사업에 뽑혔어요. 지원금이 통장에 들어왔어요.',
  effects: {
    cashDelta: 80
  }
}

export default item
