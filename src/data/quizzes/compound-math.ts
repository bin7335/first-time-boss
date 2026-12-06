import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'compound-math',
  topic: '복리 계산',
  theme: 'math',
  q: '10만원을 1년에 10%씩 복리로 2년 동안 맡기면 얼마가 될까요? (세금은 생각하지 않아요)',
  choices: ['12만1천원', '12만원', '11만원'],
  answer: 0,
  why: '1년 뒤 11만원이 되고, 2년째에는 11만원의 10%인 1만1천원이 붙어요. 이자에도 이자가 붙는 거예요.',
}

export default item
