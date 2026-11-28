import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-first',
  kind: 'ask',
  prompt: '면접을 시작해요. 첫 질문으로 무엇을 물어볼까요?',
  choices: [
    {
      text: '우리 가게에서 어떤 일을 해 보고 싶어요?',
      score: 2,
      reply: '손님이 웃으면서 나가는 가게를 만들고 싶어요!',
      why: '하고 싶은 일을 물으면 지원자의 마음과 강점을 알 수 있어요.',
    },
    {
      text: '커피 좋아해요?',
      score: 1,
      reply: '네, 좋아해요!',
      why: "나쁘진 않지만 '네/아니요'로 끝나서 알 수 있는 것이 적어요.",
    },
    {
      text: '집이 어디예요? 가족은 몇 명이에요?',
      score: 0,
      reply: '어… 그건 일하는 것과 상관이 있나요?',
      why: '사는 곳이나 가족 같은 사생활은 일과 상관이 없어서 묻지 않아요.',
    },
  ],
}

export default item
