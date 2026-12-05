import type { FurnitureDef } from '../../engine/types'

const item: FurnitureDef = {
  id: 'roaster',
  name: '원두 로스팅기',
  kind: 'roaster',
  w: 2,
  h: 2,
  price: 900,
  ambience: 3,
  priceBoost: 0.06,
  minLevel: 2,
  desc: '원두를 직접 볶아 향이 가득해요. 판매가 +6%, 분위기 +3.',
}

export default item
