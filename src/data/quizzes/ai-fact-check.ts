import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'ai-fact-check',
  topic: 'AI 사실 확인',
  theme: 'digital',
  q: "AI에게 '우리 동네 카페 수'를 물었더니 바로 숫자를 알려 줬어요. 어떻게 해야 할까요?",
  choices: ['그대로 믿고 전단지에 적어요', 'AI는 절대 틀리지 않는다고 생각해요', '믿을 만한 다른 자료와 견주어 사실인지 확인해요'],
  answer: 2,
  why: 'AI는 그럴듯하지만 틀린 답을 내놓을 때가 있어요. 중요한 내용은 꼭 출처를 확인해요.',
}

export default item
