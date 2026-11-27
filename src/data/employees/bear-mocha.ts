import type { EmployeeDef } from '../../engine/types'

const item: EmployeeDef = {
  id: 'bear-mocha',
  name: '모카',
  role: '베이커',
  look: {
    animal: 'bear',
    fur: '#c9a184',
    accent: '#f3dfcb',
    outfit: '#f2c1c1'
  },
  make: 700,
  serve: 300,
  warmth: 8,
  salary: 265,
  personality: '느긋하지만 빵에는 진심인 곰',
  lines: {
    idle: [
      '쿠키가 곧 구워져요. 냄새 좋죠?',
      '버터는 아끼면 안 돼요.',
      '반죽은 기다림이에요.'
    ],
    tired: [
      '오븐 앞이 너무 더워요…',
      '잠깐만 앉아 있을게요.'
    ],
    happy: [
      '오늘 스콘이 제일 잘 나왔어요!',
      '손님이 하나 더 포장해 갔어요.'
    ]
  }
}

export default item
