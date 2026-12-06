import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'paid-review',
  topic: '대가를 받은 후기',
  theme: 'consumer',
  q: '음료를 공짜로 주고 후기를 부탁했어요. 그 후기에 무엇을 밝혀야 할까요?',
  choices: ['아무것도 밝히지 않아도 돼요', '대가를 받고 쓴 후기라는 사실', '쓴 사람의 집 주소'],
  answer: 1,
  why: '대가를 받은 후기는 그 사실을 밝혀야 읽는 사람이 바르게 판단할 수 있어요.',
}

export default item
