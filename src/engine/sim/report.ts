// 5년 최종 성적표(또는 폐업 성적표) 계산
import { badgeById, BADGES } from '../../data'
import type { GameState } from '../types'
import { difficultyOf, GOLDEN, TOTAL_TURNS } from './economy'

export interface FinalReport {
  survived: boolean
  months: number
  grade: 'S' | 'A' | 'B' | 'C'
  score: number
  /** 예: "황금비율을 찾은 따뜻한 가게 주인" */
  title: string
  style: string
  avgAutomation: number
  valuation: number
  /** 기업가치 × 내 지분율 */
  founderValue: number
  founderEquity: number
  badgeCount: number
  badgeTotal: number
  totalProfit: number
  bestMonthProfit: number
  breakdown: { label: string; points: number }[]
}

function styleOf(avg: number): string {
  if (avg < 0.12) return '손맛 장인'
  if (avg < GOLDEN.lo) return '따뜻한 가게 주인'
  if (avg <= GOLDEN.hi) return '황금비율 경영자'
  if (avg < GOLDEN.over) return '효율 설계자'
  return '자동화 선구자'
}

export function finalReport(g: GameState): FinalReport {
  const survived = g.phase !== 'bankrupt' && g.turn >= TOTAL_TURNS
  const months = Math.min(g.history.length, TOTAL_TURNS)
  const span = g.history.slice(0, TOTAL_TURNS)
  const avgAutomation = span.length > 0 ? span.reduce((s, h) => s + h.automation, 0) / span.length : 0
  const founderValue = Math.round((g.valuation * g.equity.founder) / 100)
  const totalProfit = Math.round(span.reduce((s, h) => s + h.profit, 0))
  const bestMonthProfit = Math.round(span.reduce((m, h) => Math.max(m, h.profit), 0))

  const valuePoints =
    founderValue >= 40000 ? 30 : founderValue >= 20000 ? 24 : founderValue >= 10000 ? 18 : founderValue >= 5000 ? 12 : founderValue >= 2000 ? 6 : 0
  const big = g.badges.filter((b) => !badgeById[b.id]?.small).length
  const breakdown = [
    { label: `큰 뱃지 ${big}개`, points: big * 5 },
    { label: survived ? '5년 생존' : `${months}개월 운영`, points: survived ? 20 : Math.round((months / TOTAL_TURNS) * 8) },
    { label: '내 지분 가치', points: valuePoints },
    { label: '고객 신뢰도', points: Math.round(g.trust / 10) },
    { label: `난이도 ${difficultyOf(g).name}`, points: difficultyOf(g).tier * 4 },
  ]
  const score = breakdown.reduce((s, b) => s + b.points, 0)
  let grade: FinalReport['grade'] = score >= 100 ? 'S' : score >= 80 ? 'A' : score >= 55 ? 'B' : 'C'
  if (!survived && grade !== 'C') grade = grade === 'S' ? 'A' : grade === 'A' ? 'B' : 'C'

  // 가장 어렵게 얻은 뱃지의 칭호를 앞에 붙입니다.
  const order = ['hell-no-loan', 'golden-ratio', 'trust-90', 'survive-60', 'crisis', 'investment', 'first-expansion', 'first-profit']
  const top = order.find((id) => g.badges.some((b) => b.id === id))
  const style = styleOf(avgAutomation)
  const title = top && badgeById[top] ? `${badgeById[top].title} ${style}` : `초보 ${style}`

  return {
    survived,
    months,
    grade,
    score,
    title,
    style,
    avgAutomation,
    valuation: g.valuation,
    founderValue,
    founderEquity: g.equity.founder,
    badgeCount: g.badges.length,
    badgeTotal: BADGES.length,
    totalProfit,
    bestMonthProfit,
    breakdown,
  }
}
