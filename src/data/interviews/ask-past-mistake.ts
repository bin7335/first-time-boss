import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-past-mistake',
  kind: 'ask',
  prompt: '어려움을 어떻게 넘기는지 알고 싶어요. 무엇을 물어볼까요?',
  choices: [
    {
      text: '전에 일하던 곳은 왜 그만뒀어요? 문제 있는 사람 아니에요?',
      score: 0,
      reply: '그게 아니라 가게가 문을 닫았어요…',
      why: '넘겨짚어 몰아붙이면 지원자가 마음을 닫아요. 사실을 차분히 물어요.',
    },
    {
      text: '실수 같은 건 안 하죠?',
      score: 1,
      reply: '네… 안 하려고 노력해요.',
      why: '실수를 숨기게 만드는 질문이에요. 솔직한 답을 듣기 어려워요.',
    },
    {
      text: '일하다가 실수했던 적이 있나요? 그때 어떻게 했어요?',
      score: 2,
      reply: '주문을 잘못 받은 적이 있어요. 바로 말씀드리고 다시 만들었어요.',
      why: '실수한 뒤의 행동을 물으면 책임감과 솔직함을 알 수 있어요.',
    },
  ],
}

export default item
