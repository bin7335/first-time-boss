import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'exchange-rate',
  topic: '환율',
  theme: 'economy',
  q: '원두는 외국에서 달러로 사 와요. 1달러를 바꾸는 데 드는 원화가 늘어나면(환율이 오르면) 원두값은 어떻게 될까요?',
  choices: ['아무 상관이 없어요', '비싸져요', '싸져요'],
  answer: 1,
  why: '같은 1달러어치 원두를 사려면 원화를 더 내야 해요. 그래서 수입 재료값이 올라요.',
}

export default item
