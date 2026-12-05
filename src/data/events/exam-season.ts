import type { EventDef } from '../../engine/types'

const item: EventDef = {
  id: 'exam-season',
  name: '도서관 시험 기간',
  emoji: '📚',
  tone: 'good',
  seasons: [
    'summer',
    'winter'
  ],
  duration: 1,
  weight: 2,
  desc: '근처 도서관이 시험공부하는 학생들로 붐벼요. 커피를 찾는 손님이 늘었어요.',
  effects: {
    demandMult: 1.1,
    menuAppealMult: {
      americano: 1.3,
      latte: 1.3
    }
  }
}

export default item
