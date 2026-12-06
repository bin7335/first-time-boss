import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'privacy-consent',
  topic: '개인정보 동의',
  theme: 'consumer',
  q: '쿠폰 이벤트를 하며 손님 전화번호를 받으려고 해요. 먼저 해야 할 일은 무엇일까요?',
  choices: ['손님 몰래 적어 둬요', '모은 번호를 다른 가게에 팔아요', '어디에 쓸지 알리고 동의를 받아요'],
  answer: 2,
  why: '개인정보는 쓰는 목적을 알리고 동의를 받은 만큼만 모아요. 목적이 끝나면 지워요.',
}

export default item
