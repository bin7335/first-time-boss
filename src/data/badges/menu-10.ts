import type { BadgeDef } from '../../engine/types'

const item: BadgeDef = {
  id: 'menu-10',
  name: '메뉴판 가득',
  emoji: '📖',
  group: 'growth',
  desc: '메뉴를 10가지나 만들 수 있어요.',
  hint: '새 메뉴를 배워 10가지를 채워 보세요.',
  small: true,
  title: '메뉴가 풍성한',
  perk: { ingredient: 0.02 },
  check: (g) => g.unlockedMenus.length >= 10,
}

export default item
