import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'fridge-breakdown',
  name: '냉장고 고장',
  emoji: '🔧',
  tone: 'bad',
  minTier: 2,
  duration: 1,
  weight: 3,
  desc: '냉장고가 갑자기 고장 나서 수리비가 들었어요. 비상금을 모아 둬야 하는 이유예요.',
  effects: {
    cashDelta: -100
  }
}

export default item
