import type { EmployeeDef } from '../../engine/types'

const item: EmployeeDef = {
  id: 'rabbit-somi',
  name: '솜이',
  role: '서버',
  look: {
    animal: 'rabbit',
    fur: '#fdf1f1',
    accent: '#f7c6d0',
    outfit: '#b9dfc5'
  },
  make: 300,
  serve: 850,
  warmth: 9,
  salary: 250,
  personality: '발이 빠르고 인사를 잘하는 토끼',
  lines: {
    idle: [
      '어서 오세요! 창가 자리 비었어요.',
      '3번 테이블 물 채워 드릴게요.',
      '오늘도 손님 많았으면 좋겠다!'
    ],
    tired: [
      '다리가 후들거려요…',
      '동선이 너무 멀어요, 대표님.'
    ],
    happy: [
      '손님이 친절하다고 해 줬어요!',
      '오늘 한 번도 안 쏟았어요!'
    ]
  }
}

export default item
