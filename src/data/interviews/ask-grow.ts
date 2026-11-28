import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-grow',
  kind: 'ask',
  prompt: '하나만 더 물어볼 수 있어요. 무엇을 물어볼까요?',
  choices: [
    {
      text: '우리 가게에서 무엇을 배우고 싶어요?',
      score: 2,
      reply: '라테 아트를 배워서 손님을 놀라게 해 주고 싶어요!',
      why: '배우고 싶은 것이 있는 사람은 오래, 즐겁게 일해요.',
    },
    {
      text: '오래 다닐 거죠?',
      score: 1,
      reply: '네, 그럴게요.',
      why: "'네'라는 답밖에 할 수 없는 질문이에요.",
    },
    {
      text: '옷차림에 신경 좀 써야겠네요?',
      score: 0,
      reply: '…',
      why: '겉모습을 평가하는 말은 무례하고, 일과도 상관이 없어요.',
    },
  ],
}

export default item
