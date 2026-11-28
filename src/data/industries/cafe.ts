import type { IndustryDef } from '../../engine/types'

const item: IndustryDef = {
  id: 'cafe',
  name: '요식업 · 카페',
  emoji: '☕',
  concept: '작은 카페·디저트 가게',
  locked: false,
  desc: '손님이 바로 오고 현금이 바로 돌아요. 재료와 폐기 관리가 관건.',
  officeLevels: [
    {
      name: '골목 작은 가게',
      w: 12,
      h: 8,
      rent: 240,
      maxStaff: 2,
      menuSlots: 4,
      expandCost: 0,
      energy: 100
    },
    {
      name: '넓은 매장',
      w: 16,
      h: 10,
      rent: 460,
      maxStaff: 4,
      menuSlots: 6,
      expandCost: 1500,
      energy: 130
    },
    {
      name: '대형 매장',
      w: 20,
      h: 12,
      rent: 800,
      maxStaff: 6,
      menuSlots: 8,
      expandCost: 4000,
      energy: 130
    }
  ]
}

export default item
