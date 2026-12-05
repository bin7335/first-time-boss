// 행동력 배터리: 하는 일마다 드는 양이 달라요. 규칙·봇·할 일 목록·화면이 모두 이 표를 봅니다.
// 값을 바꾸면 `npm run sim`으로 난이도별 생존율을 꼭 다시 확인하세요.
import type { GameState } from '../types'

export const ENERGY_COST = {
  /** 방문자와 이야기하기 */
  meet: 10,
  /** 직원에게 커피 건네기 */
  care: 15,
  /** 전단지 돌리기 */
  promo: 25,
  /** 서빙 돕기 */
  serve: 30,
  /** 신메뉴 연구하기 */
  develop: 30,
  /** 창고 정리하기 */
  tidy: 15,
} as const

export type EnergyAction = keyof typeof ENERGY_COST

/** 전단지 한 번에 드는 홍보비(만원) */
export const PROMO_COST = 15

export const canAfford = (g: GameState, action: EnergyAction): boolean => g.energy >= ENERGY_COST[action]

/** 남은 행동력으로 지금 할 수 있는 일이 하나라도 있는지. 없으면 결산할 때예요. */
export function canStillAct(g: GameState): boolean {
  if (canAfford(g, 'develop')) return true
  if (canAfford(g, 'serve') && !g.month.helped) return true
  if (canAfford(g, 'promo') && g.cash >= PROMO_COST) return true
  if (canAfford(g, 'care') && g.staff.some((s) => s.condition < 95)) return true
  if (canAfford(g, 'tidy') && !g.month.tidy) return true
  return canAfford(g, 'meet') && g.visitors.some((v) => !v.met)
}
