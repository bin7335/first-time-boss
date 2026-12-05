import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'school-festival',
  name: '학교 축제 단체 주문',
  emoji: '🎪',
  tone: 'good',
  seasons: [
    'spring',
    'autumn'
  ],
  duration: 1,
  weight: 2,
  desc: '근처 학교에서 축제 간식을 한꺼번에 주문했어요. 재료를 넉넉히 준비해 두세요.',
  effects: {
    demandMult: 1.1,
    menuAppealMult: {
      'butter-cookie': 1.6,
      scone: 1.3
    }
  }
}

export default item
