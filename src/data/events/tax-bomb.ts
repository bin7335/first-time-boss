import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'tax-bomb',
  name: '세금 폭탄',
  emoji: '🧾',
  tone: 'bad',
  minTier: 3,
  duration: 1,
  weight: 3,
  desc: '예상 못 한 세금 고지서가 날아왔어요.',
  effects: {
    cashDelta: -300
  }
}

export default item
