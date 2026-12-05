import type { InboxDef } from '../../engine/types'

const item: InboxDef = {
  id: 'wifi',
  channel: 'complaint',
  from: '노트북 손님',
  emoji: '💻',
  text: '와이파이가 안 돼요. 일하러 왔는데 곤란하네요.',
  options: [
    { label: '바로 공유기를 확인해요', energy: 5, effect: { trust: 1 }, reply: '공유기를 껐다 켜니 다시 잘 돼요!', best: true },
    { label: '비밀번호 안내문을 붙여요', effect: {}, reply: '안내문을 보고 직접 연결했어요.' },
  ],
}

export default item
