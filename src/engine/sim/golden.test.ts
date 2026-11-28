// 결과 고정 테스트: 같은 시드로 60개월을 돌린 결과를 golden/ 폴더의 기록과 비교합니다.
// 규칙이나 데이터(메뉴·가구·사건 등)를 고쳐서 장사 결과가 달라지면 여기서 바로 드러나요.
//
// 일부러 바꾼 것이라면 `npm run golden`으로 기록을 새로 만들고,
// 달라진 줄(git diff)을 PR에 함께 올려 주세요. 뜻하지 않게 달라졌다면 고친 곳을 다시 살펴봐요.
import { describe, expect, it } from 'vitest'
import { DIFFICULTIES } from '../../data'
import type { GameState } from '../types'
import { runBot } from './bot'
import { calendar } from './economy'
import { finalReport } from './report'

/** 난이도마다 이 시드들로 한 판씩 돌립니다. */
const SEEDS = [11, 2026]

const n = (x: number) => String(Math.round(x))

/** 한 판의 흐름을 사람이 읽을 수 있는 글로 적습니다(한 달 = 한 줄). */
function describeRun(g: GameState, seed: number): string {
  const report = finalReport(g)
  const lines = [
    `시드 ${seed} · ${g.history.length}개월 운영 · 상태 ${g.phase} · 등급 ${report.grade}(${n(report.score)}점)`,
    `현금 ${n(g.cash)} · 빚 ${n(g.debt)} · 기업가치 ${n(g.valuation)} · 매장 ${g.officeLevel}단계 · 직원 ${g.staff.length}명 · 가구 ${g.furniture.length}개`,
    `메뉴 ${g.unlockedMenus.join(',')}`,
    `AI ${g.aiTools.join(',') || '-'} · 뱃지 ${g.badges.map((b) => b.id).join(',') || '-'}`,
    '월 | 손님(온/받은) | 매출 | 순이익 | 현금 | 병목 | 신뢰 | 인지도',
  ]
  for (const h of g.history) {
    lines.push(
      [
        calendar(h.turn).label,
        `${n(h.demand)}/${n(h.served)}`,
        n(h.revenue),
        n(h.profit),
        n(h.cashAfter),
        h.bottleneck,
        n(h.trust),
        n(h.awareness),
      ].join(' | '),
    )
  }
  return lines.join('\n') + '\n'
}

describe('결과 고정', () => {
  for (const diff of DIFFICULTIES) {
    it(`${diff.name}: 같은 시드면 기록과 똑같이 흘러간다`, async () => {
      const text = SEEDS.map((seed) => describeRun(runBot(diff.id, seed), seed)).join('\n')
      await expect(text).toMatchFileSnapshot(`./golden/${diff.id}.txt`)
    })
  }

  it('같은 시드로 두 번 돌리면 결과가 같다(운에 기대는 코드가 없다)', () => {
    expect(describeRun(runBot('normal', 77), 77)).toBe(describeRun(runBot('normal', 77), 77))
  })
})
