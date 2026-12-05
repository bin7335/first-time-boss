import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'answer-contract',
  kind: 'answer',
  prompt: '일하기 전에 계약서를 쓰나요?',
  choices: [
    {
      text: '필요하면 나중에 써요.',
      score: 1,
      reply: '나중에요…? 언제쯤일까요?',
      why: '계약서는 일을 시작하기 전에 써야 해요. 미루면 약속이 흐려져요.',
    },
    {
      text: '네, 월급과 일하는 시간, 쉬는 날을 적어서 한 장씩 나눠 가져요.',
      score: 2,
      reply: '글로 남기니까 안심이 돼요!',
      why: '근로계약서는 꼭 써서 나눠 가져야 해요. 서로를 지켜 주는 약속이에요.',
    },
    {
      text: '우리 사이에 무슨 계약서예요. 그냥 믿고 일해요.',
      score: 0,
      reply: '믿음도 좋지만 글로 남기고 싶어요…',
      why: '말로만 한 약속은 다툼이 되기 쉬워요. 계약서를 안 쓰는 것은 법에도 어긋나요.',
    },
  ],
}

export default item
