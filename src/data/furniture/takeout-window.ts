import type { FurnitureDef } from '../../engine/types'

const item: FurnitureDef = {
  id: 'takeout-window',
  name: '포장 창구',
  kind: 'takeout',
  w: 1,
  h: 1,
  price: 260,
  takeout: 0.1,
  serveBoost: 0.1,
  minLevel: 1,
  desc: '들고 가는 손님이 늘어 자리가 덜 필요해요. 포장 손님 +10%p, 서빙량 +10%.',
}

export default item
