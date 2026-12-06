// 뱃지 보상: 받은 뱃지의 이득을 모두 더합니다.
import { badgeById } from '../../data'
import type { BadgePerk, GameState } from '../types'

export type Perks = Required<BadgePerk>

const ZERO: Perks = { energy: 0, loanRate: 0, rent: 0, ingredient: 0, promo: 0, cash: 0 }

export function perksOf(g: GameState): Perks {
  const sum = { ...ZERO }
  for (const b of g.badges) {
    const p = badgeById[b.id]?.perk
    if (!p) continue
    for (const k of Object.keys(sum) as (keyof Perks)[]) sum[k] += p[k] ?? 0
  }
  // 할인은 너무 커지지 않게 막아 둬요.
  sum.rent = Math.min(0.15, sum.rent)
  sum.ingredient = Math.min(0.12, sum.ingredient)
  return sum
}

/** 보상 한 줄 설명. 보상이 없으면 빈 문자열 */
export function perkText(p?: BadgePerk): string {
  if (!p) return ''
  const out: string[] = []
  if (p.energy) out.push(`행동력 최대 +${p.energy}`)
  if (p.loanRate) out.push(`대출 이자 월 -${(p.loanRate * 100).toFixed(1)}%p`)
  if (p.rent) out.push(`월세 -${Math.round(p.rent * 100)}%`)
  if (p.ingredient) out.push(`재료값 -${Math.round(p.ingredient * 100)}%`)
  if (p.promo) out.push(`홍보 효과 +${Math.round(p.promo * 100)}%`)
  if (p.cash) out.push(`축하금 +${p.cash}만원`)
  return out.join(' · ')
}
