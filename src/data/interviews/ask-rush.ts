import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-rush',
  kind: 'ask',
  prompt: '바쁜 가게에서는 힘든 순간도 있어요. 무엇을 물어볼까요?',
  choices: [
    {
      text: '손님이 한꺼번에 몰리면 어떻게 할 거예요?',
      score: 2,
      reply: '온 순서대로 차근차근 하고, 늦어지면 미리 말씀드릴게요.',
      why: '실제 상황을 물으면 일하는 모습을 미리 그려 볼 수 있어요.',
    },
    {
      text: '힘든 일은 잘 참는 편이에요?',
      score: 1,
      reply: '참는 건 잘해요!',
      why: '무난하지만, 문제를 어떻게 푸는지는 알 수 없어요.',
    },
    {
      text: '힘들어도 절대 불평하면 안 돼요. 알겠죠?',
      score: 0,
      reply: '…네.',
      why: '겁을 주면 솔직한 이야기를 들을 수 없어요. 면접은 서로 알아 가는 자리예요.',
    },
  ],
}

export default item
