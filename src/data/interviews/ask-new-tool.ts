import type { InterviewDef } from '../../engine/types'

const item: InterviewDef = {
  id: 'ask-new-tool',
  kind: 'ask',
  prompt: '우리 가게에는 AI 도구도 있어요. 무엇을 물어볼까요?',
  choices: [
    {
      text: '기계 잘 다뤄요?',
      score: 1,
      reply: '보통이에요.',
      why: "'잘한다, 못한다'만 듣게 되어 실제 모습은 알기 어려워요.",
    },
    {
      text: '기계가 다 하니까 당신은 언제든 바꿀 수 있어요. 알죠?',
      score: 0,
      reply: '…그럼 저는 왜 뽑으시는 거예요?',
      why: '사람을 쉽게 바꾸는 부품처럼 말하면 믿음이 생기지 않아요.',
    },
    {
      text: '처음 보는 기계나 도구를 익혀야 할 때 어떻게 배우는 편이에요?',
      score: 2,
      reply: '설명서를 먼저 읽고, 모르는 건 바로 여쭤볼게요.',
      why: '배우는 방식을 물으면 새 일에 적응하는 모습을 알 수 있어요.',
    },
  ],
}

export default item
