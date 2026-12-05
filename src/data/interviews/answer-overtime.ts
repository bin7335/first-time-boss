import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'answer-overtime',
  kind: 'answer',
  prompt: '가게가 바쁘면 더 오래 일하는 날도 있나요?',
  choices: [
    {
      text: '가끔 있어요. 그럴 땐 미리 물어보고, 더 일한 만큼 돈도 더 줘요.',
      score: 2,
      reply: '미리 말씀해 주시면 저도 맞춰 볼게요!',
      why: '약속한 시간보다 더 일하게 되면 먼저 뜻을 묻고, 그만큼 값을 치러야 해요.',
    },
    {
      text: '바쁘면 당연히 남아야죠. 돈은 따로 안 줘요.',
      score: 0,
      reply: '일한 만큼은 받아야 하지 않나요…?',
      why: '더 일한 시간에 돈을 주지 않는 것은 약속과 법을 어기는 일이에요.',
    },
    {
      text: '글쎄요, 그때 가 봐야 알아요.',
      score: 1,
      reply: '음… 그렇군요.',
      why: '거짓말은 아니지만, 기준이 없으면 지원자가 계획을 세우기 어려워요.',
    },
  ],
}

export default item
