import type { AiToolDef } from '../../engine/types'

const item: AiToolDef = {
  id: 'forecast',
  name: 'AI 발주 예측',
  emoji: '📈',
  install: 50,
  monthly: 20,
  make: 0,
  serve: 0,
  forecast: true,
  desc: '이번 달 필요한 재료 양을 정확히 추천해요.'
}

export default item
