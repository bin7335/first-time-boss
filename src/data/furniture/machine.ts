import type { FurnitureDef } from '../../engine/types'

const item: FurnitureDef = {
  id: 'machine',
  name: '에스프레소 머신',
  kind: 'machine',
  w: 2,
  h: 1,
  price: 300,
  required: true,
  makeBoost: 0.15,
  desc: '음료와 디저트를 만드는 제조대. 하나 더 놓으면 동시에 만들 수 있어 제조량 +15%.'
}

export default item
