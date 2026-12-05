import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'milk-low',
  channel: 'chat',
  text: '사장님! 우유가 거의 떨어졌어요 😥 어떻게 할까요?',
  boostEvent: 'milk-shortage',
  needs: { staff: true, ingredient: 'milk' },
  options: [
    { label: '급하게 주문해요', effect: { cash: -6, stock: { milk: 50 } }, reply: '우유 50팩이 바로 왔어요. 조금 비쌌지만 안심! (6만원)', best: true },
    { label: '오늘은 있는 만큼만 팔아요', effect: { trust: -1 }, reply: '우유 메뉴를 몇 잔 못 팔았어요.' },
  ],
}

export default item
