import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'answer-dream',
  kind: 'answer',
  prompt: '이 가게는 어떤 가게가 되고 싶어요?',
  choices: [
    {
      text: '동네 사람들이 편하게 쉬어 가는 가게요. 같이 만들어 봐요.',
      score: 2,
      reply: '저도 그런 가게에서 일하고 싶었어요!',
      why: '가게의 꿈을 나누면 같은 방향을 보고 일할 수 있어요.',
    },
    {
      text: '돈을 많이 버는 가게요.',
      score: 1,
      reply: '아, 네.',
      why: '틀린 말은 아니지만, 함께 일하고 싶은 까닭이 되기는 어려워요.',
    },
    {
      text: '그건 알 필요 없고, 시키는 일만 하면 돼요.',
      score: 0,
      reply: '…',
      why: '직원도 가게를 함께 만드는 사람이에요.',
    },
  ],
}

export default item
