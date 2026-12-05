import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'delivery-late',
  channel: 'call',
  from: '우유 납품 업체',
  emoji: '🚚',
  text: '죄송합니다, 길이 막혀서 오늘 우유 배송이 반나절 늦을 것 같아요.',
  boostEvent: 'road-work',
  needs: { ingredient: 'milk' },
  options: [
    { label: '마트에서 조금 사 올게요', energy: 10, effect: { cash: -2, stock: { milk: 20 } }, reply: '급한 만큼 사 와서 장사를 이어 갔어요.', best: true },
    { label: '기다릴게요', effect: { trust: -1 }, reply: '오전에 우유 메뉴를 못 판다고 안내했어요.' },
  ],
}

export default item
