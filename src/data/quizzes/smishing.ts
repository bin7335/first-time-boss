import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'smishing',
  topic: '수상한 문자',
  theme: 'digital',
  q: "'택배가 안 왔어요. 이 링크를 눌러 주소를 확인하세요'라는 모르는 문자가 왔어요. 어떻게 할까요?",
  choices: ['얼른 링크를 눌러 봐요', '친구들에게도 보내 줘요', '누르지 않고, 택배 회사의 공식 앱이나 번호로 확인해요'],
  answer: 2,
  why: '모르는 링크는 개인정보를 훔치는 사기 문자(스미싱)일 수 있어요. 공식 경로로 확인해요.',
}

export default item
