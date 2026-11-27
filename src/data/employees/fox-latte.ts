import type { EmployeeDef } from '../../engine/types'

const item: EmployeeDef = {
  id: 'fox-latte',
  name: '라떼',
  role: '바리스타',
  look: {
    animal: 'fox',
    fur: '#f6b78a',
    accent: '#fff4e6',
    outfit: '#8fb8de'
  },
  make: 800,
  serve: 350,
  warmth: 6,
  salary: 275,
  personality: '꼼꼼하고 손이 빠른 여우',
  lines: {
    idle: [
      '우유 거품은 62도가 딱이에요.',
      '오늘 원두 향이 좋네요!',
      '대표님, 신메뉴 아이디어 있어요.'
    ],
    tired: [
      '손목이 좀 아파요…',
      '주문이 너무 밀려요.'
    ],
    happy: [
      '오늘 라떼아트 최고였어요!',
      '단골손님이 제 이름을 불러 줬어요.'
    ]
  }
}

export default item
