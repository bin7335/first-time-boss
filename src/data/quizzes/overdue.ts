import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'overdue',
  topic: '연체',
  theme: 'money',
  q: '갚기로 한 날짜에 빌린 돈을 갚지 못하는 것을 무엇이라고 할까요?',
  choices: ['저축', '분산', '연체'],
  answer: 2,
  why: '연체하면 이자가 더 붙고 신용도 떨어져요. 갚을 수 있는 만큼만 빌려요.',
}

export default item
