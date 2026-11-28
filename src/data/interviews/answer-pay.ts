import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'answer-pay',
  kind: 'answer',
  prompt: '월급은 매달 제때 받을 수 있나요?',
  choices: [
    {
      text: '네, 결산할 때 월급부터 가장 먼저 챙겨요.',
      score: 2,
      reply: '믿고 일할 수 있겠어요!',
      why: '월급은 꼭 지켜야 하는 약속이에요. 분명하게 말해 줘요.',
    },
    {
      text: '아마 그럴 거예요.',
      score: 1,
      reply: '아마요…?',
      why: "'아마'는 약속이 아니에요. 듣는 사람은 불안해요.",
    },
    {
      text: '장사가 잘되면요.',
      score: 0,
      reply: '장사가 안되면 못 받는 건가요…?',
      why: '월급은 장사와 상관없이 줘야 하는 고정비예요.',
    },
  ],
}

export default item
