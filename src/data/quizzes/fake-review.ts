import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'fake-review',
  topic: '거짓 후기',
  theme: 'consumer',
  q: '후기를 늘리려고 직원이 손님인 척 좋은 후기를 쓰면 어떨까요?',
  choices: ['손님을 속이는 거짓 후기라 하면 안 돼요', '다들 하니까 괜찮아요', '별점이 오르니 좋은 방법이에요'],
  answer: 0,
  why: '후기는 다른 손님이 믿고 고르는 정보예요. 거짓 후기는 믿음을 무너뜨리고 법에도 어긋날 수 있어요.',
}

export default item
