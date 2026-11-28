import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-experience',
  kind: 'ask',
  prompt: '지원자의 실력을 알고 싶어요. 어떻게 물어볼까요?',
  choices: [
    {
      text: '전에 해 본 일 중에 가장 뿌듯했던 일을 이야기해 줄래요?',
      score: 2,
      reply: '바자회에서 쿠키 100개를 구워서 전부 팔았어요!',
      why: '실제로 해 본 일을 들으면 실력을 가장 잘 알 수 있어요.',
    },
    {
      text: '뭐든지 잘할 수 있죠?',
      score: 1,
      reply: '네… 열심히 할게요!',
      why: '답이 정해진 질문이라 실력을 알기 어려워요.',
    },
    {
      text: '몇 살이에요? 너무 어린 것 아니에요?',
      score: 0,
      reply: '나이보다 실력을 봐 주시면 좋겠어요…',
      why: '나이로 사람을 판단하는 것은 차별이에요.',
    },
  ],
}

export default item
