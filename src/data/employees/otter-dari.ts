import type { EmployeeDef } from '../../engine/types'

const item: EmployeeDef = {
  id: 'otter-dari',
  name: '달이',
  role: '매니저',
  look: {
    animal: 'otter',
    fur: '#b08968',
    accent: '#ead7c3',
    outfit: '#a7c7e7'
  },
  make: 600,
  serve: 600,
  warmth: 8,
  salary: 310,
  personality: '무엇이든 척척 해내는 수달',
  lines: {
    idle: [
      '재고 확인 끝냈어요.',
      '이번 달 예약 손님 정리해 뒀어요.',
      '대표님, 물은 드셨어요?'
    ],
    tired: [
      '제가 다 하려니 벅차네요…',
      '사람이 더 필요해요.'
    ],
    happy: [
      '오늘 마감이 5분 만에 끝났어요!',
      '팀워크가 좋아지고 있어요.'
    ]
  }
}

export default item
