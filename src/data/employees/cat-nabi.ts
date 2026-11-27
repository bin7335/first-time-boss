import type { EmployeeDef } from '../../engine/types'

const item: EmployeeDef = {
  id: 'cat-nabi',
  name: '나비',
  role: '올라운더',
  look: {
    animal: 'cat',
    fur: '#d9d2e9',
    accent: '#ffffff',
    outfit: '#f4d58d'
  },
  make: 500,
  serve: 500,
  warmth: 5,
  salary: 230,
  personality: '도도하지만 일은 깔끔한 고양이',
  lines: {
    idle: [
      '…바쁘면 말해요.',
      '저 테이블, 제가 닦았어요.',
      '창가는 제 자리인데.'
    ],
    tired: [
      '오늘은 좀 쉬고 싶네요.',
      '말 걸지 마요.'
    ],
    happy: [
      '뭐, 나쁘지 않은 하루였어요.',
      '츄르… 아니, 보너스 주세요.'
    ]
  }
}

export default item
