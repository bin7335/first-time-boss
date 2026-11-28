import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'answer-mistake',
  kind: 'answer',
  prompt: '제가 실수하면 어떻게 되나요?',
  choices: [
    {
      text: '누구나 실수해요. 같이 까닭을 찾고 다음에는 안 하게 도울게요.',
      score: 2,
      reply: '마음이 놓여요. 실수해도 숨기지 않을게요!',
      why: '실수를 말할 수 있는 가게가 문제를 빨리 고쳐요.',
    },
    {
      text: '실수를 안 하면 되죠.',
      score: 1,
      reply: '네… 조심할게요.',
      why: '실수는 누구에게나 생겨요. 어떻게 할지 알려 주는 편이 좋아요.',
    },
    {
      text: '실수하면 월급에서 깎을 거예요.',
      score: 0,
      reply: '그건 너무해요…',
      why: '실수했다고 월급을 마음대로 깎으면 안 돼요.',
    },
  ],
}

export default item
