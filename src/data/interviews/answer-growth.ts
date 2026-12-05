import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'answer-growth',
  kind: 'answer',
  prompt: '여기서 오래 일하면 저도 성장할 수 있을까요?',
  choices: [
    {
      text: '그런 건 기대하지 말고 하던 일이나 잘해요.',
      score: 0,
      reply: '…',
      why: '성장할 기회가 없다고 느끼면 좋은 직원은 오래 머물지 않아요.',
    },
    {
      text: '열심히 하면 좋은 일이 있겠죠.',
      score: 1,
      reply: '좋은 일이요… 네.',
      why: '응원은 되지만, 무엇이 어떻게 좋아지는지 알 수 없어요.',
    },
    {
      text: '그럼요. 일이 손에 익으면 새 메뉴 만들기도 맡기고, 월급도 함께 의논해요.',
      score: 2,
      reply: '목표가 생겼어요. 열심히 배울게요!',
      why: '앞으로 걸어갈 길이 보이면 사람은 더 힘을 내서 일해요.',
    },
  ],
}

export default item
