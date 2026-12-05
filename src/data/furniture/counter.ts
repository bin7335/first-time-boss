import type { FurnitureDef } from '../../engine/types'

const item: FurnitureDef = {
  id: 'counter',
  name: '카운터',
  kind: 'counter',
  w: 2,
  h: 1,
  price: 200,
  required: true,
  serveBoost: 0.15,
  desc: '주문을 받는 곳. 하나 더 놓으면 줄이 둘로 나뉘어 서빙량 +15%.'
}

export default item
