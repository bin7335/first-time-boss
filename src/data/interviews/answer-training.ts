import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'answer-training',
  kind: 'answer',
  prompt: '처음이라 서툴 텐데, 일은 어떻게 배우나요?',
  choices: [
    {
      text: '그런 건 알아서 배워 와야죠. 가르칠 시간 없어요.',
      score: 0,
      reply: '…',
      why: '가르치지 않고 잘하기만 바라면 실수가 늘고 사람도 떠나요.',
    },
    {
      text: '처음 며칠은 제가 옆에서 하나씩 알려 줄게요. 모르는 건 언제든 물어봐요.',
      score: 2,
      reply: '그럼 금방 배울 수 있을 것 같아요!',
      why: '배울 시간과 물어볼 사람이 있으면 새 직원이 빨리 자리를 잡아요.',
    },
    {
      text: '하다 보면 알게 돼요.',
      score: 1,
      reply: '네… 눈치껏 해 볼게요.',
      why: '틀린 말은 아니지만, 무엇을 어떻게 배울지 몰라 막막해요.',
    },
  ],
}

export default item
