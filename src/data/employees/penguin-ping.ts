import type { EmployeeDef } from '../../engine/types'

const item: EmployeeDef = {
  id: 'penguin-ping',
  name: '핑',
  role: '서버',
  look: {
    animal: 'penguin',
    fur: '#6f7f9a',
    accent: '#ffffff',
    outfit: '#f6b78a'
  },
  make: 350,
  serve: 750,
  warmth: 7,
  salary: 260,
  personality: '쟁반을 절대 안 놓치는 펭귄',
  lines: {
    idle: [
      '아이스 음료는 제가 나를게요!',
      '미끄러지듯 서빙합니다.',
      '쟁반 세 개까지 가능해요.'
    ],
    tired: [
      '매장이 좀 더워요…',
      '발바닥이 뜨거워요.'
    ],
    happy: [
      '한 번에 다섯 잔 날랐어요!',
      '손님이 박수 쳐 줬어요.'
    ]
  }
}

export default item
