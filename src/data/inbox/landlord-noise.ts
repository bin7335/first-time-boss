import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'landlord-noise',
  channel: 'call',
  from: '건물주 할머니',
  emoji: '🏠',
  text: '계단 공사 때문에 이틀 정도 시끄러울 거예요. 미안해요, 사장님.',
  options: [
    { label: '문 앞에 안내문 붙일게요', energy: 5, effect: { trust: 1 }, reply: '안내문 덕분에 손님들이 이해해 줬어요.', best: true },
    { label: '알겠어요', effect: { awareness: -1 }, reply: '공사 소리에 몇몇 손님이 발길을 돌렸어요.' },
  ],
}

export default item
