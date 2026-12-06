import type { AiToolDef } from '../../engine/types'

const item: AiToolDef = {
  id: 'serving-bot',
  name: '서빙 로봇',
  emoji: '🤖',
  install: 250,
  monthly: 60,
  make: 0,
  serve: 600,
  max: 3,
  desc: '테이블까지 음료를 날라요.'
}

export default item
