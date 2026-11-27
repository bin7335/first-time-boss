import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'bad-review',
  name: '악성 리뷰',
  emoji: '💢',
  tone: 'bad',
  minTier: 2,
  duration: 1,
  weight: 3,
  desc: '사실과 다른 리뷰가 퍼졌어요.',
  effects: {
    trustDelta: -10
  }
}

export default item
