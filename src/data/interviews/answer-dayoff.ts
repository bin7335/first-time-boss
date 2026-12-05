import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'answer-dayoff',
  kind: 'answer',
  prompt: '쉬는 날은 어떻게 정해지나요?',
  choices: [
    {
      text: '손님 없는 날에 쉬면 돼요.',
      score: 1,
      reply: '그날이 언제인지는 모르는 거네요…',
      why: '쉴 수는 있지만 언제인지 몰라서 계획을 세울 수 없어요.',
    },
    {
      text: '쉬는 날부터 찾는 걸 보니 일할 마음이 없군요?',
      score: 0,
      reply: '그런 뜻이 아닌데요…',
      why: '쉬는 날을 묻는 것은 당연한 권리예요. 물었다고 나무라면 안 돼요.',
    },
    {
      text: '매주 쉬는 날을 미리 정해서 알려 줘요. 일이 생기면 서로 의논해서 바꿔요.',
      score: 2,
      reply: '미리 알면 계획을 세울 수 있어서 좋아요!',
      why: '쉬는 날을 미리 알려 주면 직원이 일과 생활을 함께 꾸릴 수 있어요.',
    },
  ],
}

export default item
