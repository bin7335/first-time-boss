import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'fake-discount',
  topic: '눈속임 할인',
  theme: 'consumer',
  q: "'오늘만 반값!'이라고 써 놓았는데, 사실은 원래 가격을 미리 두 배로 올려 두었어요. 이것은 무엇일까요?",
  choices: ['손님을 속이는 거짓 할인이에요', '똑똑한 장사 방법이에요', '손님에게 이득인 할인이에요'],
  answer: 0,
  why: '할인 전 가격을 부풀리면 손님을 속이는 거예요. 정직한 가격이 믿음을 만들어요.',
}

export default item
