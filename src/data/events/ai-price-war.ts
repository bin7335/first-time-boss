import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'ai-price-war',
  name: 'AI 무인 카페의 저가 공세',
  emoji: '🤖',
  tone: 'bad',
  minTier: 3,
  duration: 3,
  weight: 3,
  desc: '옆 골목 무인 카페가 반값 커피를 팔기 시작했어요.',
  effects: {
    demandMult: 0.8
  }
}

export default item
