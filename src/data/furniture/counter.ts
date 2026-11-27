import type { FurnitureDef } from '../../engine/types'

const item: FurnitureDef = {
  id: 'counter',
  name: '카운터',
  kind: 'counter',
  w: 2,
  h: 1,
  price: 200,
  required: true,
  desc: '주문을 받는 곳. 손님이 문에서 여기까지 올 수 있어야 해요.'
}

export default item
