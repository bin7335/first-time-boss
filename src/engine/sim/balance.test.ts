// 난이도 수치 검증: 봇이 난이도별로 여러 판을 돌려 60개월 생존율을 확인합니다.
// `npm run sim`으로 표를 볼 수 있어요.
import { describe, expect, it } from 'vitest'
import { DIFFICULTIES } from '../../data'
import { runBot } from './bot'
import { finalReport } from './report'

const RUNS = 120

/** 목표 생존율: 초급 95% · 중급 70% · 고급 40% · 헬 10% (허용 범위) */
const BANDS: Record<string, [number, number]> = {
  easy: [0.88, 1],
  normal: [0.55, 0.85],
  hard: [0.25, 0.55],
  hell: [0.03, 0.22],
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0

describe('난이도 밸런스', () => {
  const rows = DIFFICULTIES.map((diff) => {
    const games = Array.from({ length: RUNS }, (_, i) => runBot(diff.id, 1000 + i * 7919))
    const alive = games.filter((g) => g.turn >= 60 && g.phase !== 'bankrupt')
    const reports = games.map(finalReport)
    return {
      id: diff.id,
      name: diff.name,
      survival: alive.length / RUNS,
      medianMonths: median(games.map((g) => g.history.length)),
      medianValuation: median(alive.map((g) => g.valuation)),
      medianBadges: median(games.map((g) => g.badges.length)),
      medianLevel: median(alive.map((g) => g.officeLevel)),
      grades: ['S', 'A', 'B', 'C'].map((gr) => `${gr}${reports.filter((r) => r.grade === gr).length}`).join(' '),
    }
  })

  it('표 출력', () => {
    console.log('\n난이도  생존율  운영개월  기업가치(중앙)  뱃지  매장단계  등급분포')
    for (const r of rows) {
      console.log(
        `${r.name.padEnd(4)}  ${(r.survival * 100).toFixed(0).padStart(4)}%  ${String(r.medianMonths).padStart(6)}  ${String(r.medianValuation).padStart(12)}  ${String(r.medianBadges).padStart(4)}  ${String(r.medianLevel).padStart(6)}  ${r.grades}`,
      )
    }
    expect(rows).toHaveLength(4)
  })

  it('어려울수록 생존율이 낮다', () => {
    for (let i = 1; i < rows.length; i++) expect(rows[i].survival).toBeLessThanOrEqual(rows[i - 1].survival)
  })

  for (const r of rows) {
    it(`${r.name} 생존율이 목표 범위 안`, () => {
      const [lo, hi] = BANDS[r.id]
      expect(r.survival).toBeGreaterThanOrEqual(lo)
      expect(r.survival).toBeLessThanOrEqual(hi)
    })
  }
})
