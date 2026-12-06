import type { QuizDef } from '../../engine/types'

const item: QuizDef = {
  id: 'ai-private-data',
  topic: 'AI와 개인정보',
  theme: 'digital',
  q: 'AI 챗봇에 손님 명단(이름·전화번호)을 그대로 붙여 넣어도 될까요?',
  choices: ['이름·번호는 지우거나 가리고 써요', '편하니까 그대로 넣어도 괜찮아요', '손님에게 묻지 않고 마음대로 써도 돼요'],
  answer: 0,
  why: 'AI에 넣은 내용은 밖으로 나갈 수 있어요. 개인정보는 지우거나 가린 뒤 써요.',
}

export default item
