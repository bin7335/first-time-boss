import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'password',
  topic: '비밀번호',
  theme: 'digital',
  q: '가게 계산기(포스기) 비밀번호로 가장 안전한 것은 무엇일까요?',
  choices: ['가게 전화번호', '숫자·문자·기호를 섞어 남이 짐작하기 어렵게 만든 것', '1234'],
  answer: 1,
  why: '쉬운 비밀번호는 금방 뚫려요. 짐작하기 어렵게 만들고 남에게 알려 주지 않아요.',
}

export default item
