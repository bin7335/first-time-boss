import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-closing',
  kind: 'ask',
  prompt: '면접이 거의 끝났어요. 마지막으로 무슨 말을 할까요?',
  choices: [
    {
      text: '혹시 저나 우리 가게에 대해 궁금한 것이 있나요?',
      score: 2,
      reply: '네! 처음에는 어떤 일부터 배우게 되나요?',
      why: '면접은 서로 알아보는 자리예요. 지원자에게도 물을 기회를 줘요.',
    },
    {
      text: '이제 끝났어요. 가 보세요.',
      score: 1,
      reply: '아, 네. 감사합니다.',
      why: '틀린 것은 아니지만, 지원자가 궁금한 것을 풀 기회가 없어요.',
    },
    {
      text: '종교가 뭐예요? 쉬는 날에는 주로 어디 가요?',
      score: 0,
      reply: '그건 일과 상관없는 제 개인적인 일인데요…',
      why: '종교는 개인의 자유예요. 면접에서 묻거나 따지면 안 돼요.',
    },
  ],
}

export default item
