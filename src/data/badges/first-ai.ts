import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'first-ai',
  name: '첫 AI 도구 도입',
  emoji: '🤖',
  group: 'balance',
  desc: 'AI 도구를 처음 도입했어요.',
  hint: 'AI 도구를 하나 들여 보세요.',
  title: '기술을 받아들인',
  perk: { energy: 5 },
  check: (g) => g.stats.aiAdopted > 0,
}

export default item
