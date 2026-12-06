import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'overtime',
  topic: '연장 근무',
  theme: 'work',
  q: '직원에게 약속한 시간보다 더 일해 달라고 할 때 알맞은 것은 무엇일까요?',
  choices: ['더 일해도 돈은 주지 않아요', '미리 합의하고, 더 일한 만큼 임금을 줘요', '말없이 퇴근을 못 하게 붙잡아 둬요'],
  answer: 1,
  why: '일한 시간은 모두 일한 값이에요. 약속보다 더 일하면 합의가 필요하고 그만큼 임금을 더 줘요.',
}

export default item
