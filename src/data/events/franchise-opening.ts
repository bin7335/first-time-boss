import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'franchise-opening',
  name: '대형 프랜차이즈 입점',
  emoji: '🏬',
  tone: 'bad',
  minTier: 1,
  duration: 3,
  weight: 3,
  desc: '길 건너에 대형 카페가 문을 열었어요.',
  effects: {
    demandMult: 0.78
  }
}

export default item
