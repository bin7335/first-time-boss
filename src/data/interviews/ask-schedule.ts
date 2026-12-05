import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-schedule',
  kind: 'ask',
  prompt: '일할 수 있는 시간을 알아야 해요. 어떻게 물어볼까요?',
  choices: [
    {
      text: '일주일에 어느 요일, 몇 시간쯤 일할 수 있어요?',
      score: 2,
      reply: '평일 오후에는 언제든 괜찮아요. 주말은 하루만 할 수 있어요.',
      why: '일과 바로 이어지는 것만 물으면 필요한 답도 얻고 사생활도 지켜요.',
    },
    {
      text: '결혼은 했어요? 아이가 생기면 그만둘 거죠?',
      score: 0,
      reply: '그건 일할 수 있는 시간과는 다른 이야기 같아요…',
      why: '결혼이나 아이 계획을 묻는 것은 사생활을 캐는 일이고 차별이 돼요.',
    },
    {
      text: '시간 많아요?',
      score: 1,
      reply: '어… 많은 편이에요?',
      why: '무엇을 알고 싶은지 흐릿해서 일정을 짜기 어려워요.',
    },
  ],
}

export default item
