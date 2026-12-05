import type { FurnitureDef } from '../../engine/types'

const item: FurnitureDef = {
  id: 'oven',
  name: '베이킹 오븐',
  kind: 'oven',
  w: 2,
  h: 1,
  price: 320,
  dessertBoost: 0.2,
  makeBoost: 0.1,
  minLevel: 1,
  desc: '디저트를 직접 구워요. 디저트 인기 +20%, 제조량 +10%.',
}

export default item
