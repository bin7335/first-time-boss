import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'deposit',
  topic: '보증금',
  theme: 'money',
  q: '가게 자리를 빌릴 때 건물 주인에게 맡겨 두었다가, 계약이 끝나면 돌려받는 돈은 무엇일까요?',
  choices: ['월세', '이자', '보증금'],
  answer: 2,
  why: '보증금은 맡겨 둔 돈이라 별일이 없으면 돌려받아요. 월세는 빌려 쓴 값이라 돌려받지 않아요.',
}

export default item
