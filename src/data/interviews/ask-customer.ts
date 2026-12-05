import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-customer',
  kind: 'ask',
  prompt: '손님을 직접 만나는 일이에요. 무엇을 물어볼까요?',
  choices: [
    {
      text: '손님이 화내면 무조건 참고 다 들어줘야 해요. 할 수 있죠?',
      score: 0,
      reply: '무조건이요…?',
      why: '직원도 존중받아야 해요. 무리한 요구까지 참으라고 하면 안 돼요.',
    },
    {
      text: '손님이 음료가 잘못 나왔다고 하면 어떻게 할 거예요?',
      score: 2,
      reply: '먼저 사과드리고, 바로 다시 만들어 드릴게요.',
      why: '실제로 생길 수 있는 일을 물으면 손님을 대하는 태도가 보여요.',
    },
    {
      text: '손님한테 친절하게 할 수 있죠?',
      score: 1,
      reply: '네, 그럼요!',
      why: "누구나 '네'라고 답할 질문이라 알 수 있는 것이 적어요.",
    },
  ],
}

export default item
