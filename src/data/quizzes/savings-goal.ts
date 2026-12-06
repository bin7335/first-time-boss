import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'savings-goal',
  topic: '저축 목표',
  theme: 'math',
  q: '30만원짜리 커피 기계를 사려고 매주 5만원씩 모아요. 몇 주가 걸릴까요?',
  choices: ['15주', '6주', '5주'],
  answer: 1,
  why: '목표 금액 ÷ 한 번에 모으는 돈이에요. 30만 ÷ 5만 = 6주예요.',
}

export default item
