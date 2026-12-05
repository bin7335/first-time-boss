import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-strength',
  kind: 'ask',
  prompt: '지원자가 무엇을 잘하는지 알고 싶어요. 어떻게 물어볼까요?',
  choices: [
    {
      text: '잘하는 것 있어요?',
      score: 1,
      reply: '음… 이것저것요.',
      why: '질문이 너무 넓으면 답도 흐릿해져요.',
    },
    {
      text: '스스로 생각하는 가장 큰 강점은 무엇이고, 언제 그렇게 느꼈어요?',
      score: 2,
      reply: '꼼꼼한 편이에요. 동아리 회비를 한 번도 틀리지 않고 정리했어요!',
      why: '강점과 함께 실제로 있었던 일을 물으면 더 믿을 만한 답을 들어요.',
    },
    {
      text: '고향이 어디예요? 그 동네 사람은 일이 서툴던데.',
      score: 0,
      reply: '태어난 곳과 일하는 솜씨는 상관이 없는데요…',
      why: '태어난 곳으로 사람을 판단하는 것은 차별이에요.',
    },
  ],
}

export default item
