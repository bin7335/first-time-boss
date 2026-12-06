import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'set-menu',
  topic: '세트 할인',
  theme: 'math',
  q: '음료는 2천원, 쿠키는 1천5백원이에요. 둘을 세트로 3천원에 팔면 손님은 얼마를 아낄까요?',
  choices: ['1천5백원', '500원', '1천원'],
  answer: 1,
  why: '따로 사면 3천5백원이에요. 3천5백원 − 3천원 = 500원을 아껴요.',
}

export default item
