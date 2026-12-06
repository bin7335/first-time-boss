import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'price',
  topic: '가격',
  theme: 'economy',
  q: '음료 가격을 올리면 보통 어떤 일이 생길까요?',
  choices: ['손님이 무조건 늘어요', '아무 일도 안 생겨요', '한 잔에 남는 돈은 늘지만 손님이 줄 수 있어요'],
  answer: 2,
  why: '가격은 남는 돈과 손님 수 사이에서 균형을 잡아야 해요.',
}

export default item
