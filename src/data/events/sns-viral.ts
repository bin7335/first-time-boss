import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'sns-viral',
  name: 'SNS 입소문',
  emoji: '📱',
  tone: 'good',
  duration: 1,
  weight: 3,
  desc: '누군가 올린 사진이 화제가 됐어요!',
  effects: {
    demandMult: 1.15,
    awarenessDelta: 15
  }
}

export default item
