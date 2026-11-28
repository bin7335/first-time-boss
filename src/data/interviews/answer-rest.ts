import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'answer-rest',
  kind: 'answer',
  prompt: '저… 일하다가 쉬는 시간은 있나요?',
  choices: [
    {
      text: '네, 정해진 쉬는 시간이 있어요. 지치면 꼭 말해 주세요.',
      score: 2,
      reply: '다행이에요! 열심히 할게요.',
      why: '지킬 수 있는 약속을 분명하게 말하면 믿음이 생겨요.',
    },
    {
      text: '바쁘면 없을 수도 있어요. 그때그때 달라요.',
      score: 1,
      reply: '아… 네.',
      why: '솔직하긴 하지만 지원자는 불안해져요.',
    },
    {
      text: '쉬는 시간이요? 일하러 온 것 아니에요?',
      score: 0,
      reply: '…',
      why: '쉬는 것은 일하는 사람의 권리예요. 이런 말은 믿음을 잃어요.',
    },
  ],
}

export default item
