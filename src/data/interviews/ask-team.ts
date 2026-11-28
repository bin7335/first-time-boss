import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-team',
  kind: 'ask',
  prompt: '함께 일할 사람이에요. 무엇을 물어볼까요?',
  choices: [
    {
      text: '동료와 생각이 다를 때는 어떻게 해요?',
      score: 2,
      reply: '먼저 끝까지 듣고, 손님에게 더 좋은 쪽으로 정해요.',
      why: '함께 일하는 방식을 알 수 있는 좋은 질문이에요.',
    },
    {
      text: '친구 많아요?',
      score: 1,
      reply: '음, 적당히요?',
      why: '일하는 방식과는 조금 거리가 있는 질문이에요.',
    },
    {
      text: '혼자서 다 할 수 있죠? 다른 사람은 필요 없죠?',
      score: 0,
      reply: '혼자서는 다 못 할 것 같은데요…',
      why: '가게는 여럿이 함께 꾸려요. 혼자 다 하라는 것은 좋은 기대가 아니에요.',
    },
  ],
}

export default item
