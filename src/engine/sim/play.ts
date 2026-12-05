// 미니게임 결과(등급)에 따른 보상표. 규칙(actions.ts)과 화면(안내 문구)이 같은 표를 봅니다.
// '아쉬워요'는 미니게임 없이 그냥 했을 때와 똑같아서, 미니게임을 해서 손해 보는 일은 없어요.
import type { Grade } from '../types'

export type PlayKind = 'serve' | 'menu' | 'promo' | 'care' | 'interview' | 'tidy'

export const GRADES: Grade[] = ['great', 'good', 'poor']

export const GRADE_LABEL: Record<Grade, { emoji: string; name: string }> = {
  great: { emoji: '🌟', name: '최고예요' },
  good: { emoji: '👍', name: '좋아요' },
  poor: { emoji: '🙂', name: '아쉬워요' },
}

export const PLAY = {
  /** 서빙 돕기: 추가 서빙 처리량(손님 수)과 팁(만원) */
  serve: {
    great: { capacity: 120, tip: 8 },
    good: { capacity: 60, tip: 3 },
    poor: { capacity: 0, tip: 0 },
  },
  /** 신메뉴 연구: 연구 횟수와 덤으로 오르는 품질 */
  menu: {
    great: { steps: 2, quality: 0 },
    good: { steps: 1, quality: 0.01 },
    poor: { steps: 1, quality: 0 },
  },
  /** 전단지: 인지도 상승 배율 */
  promo: { great: 1.5, good: 1.25, poor: 1 },
  /** 커피 건네기: 오르는 컨디션 */
  care: {
    great: { condition: 50 },
    good: { condition: 40 },
    poor: { condition: 30 },
  },
  /** 면접: 채용했을 때의 첫 컨디션과 월급 배율 */
  interview: {
    great: { condition: 95, salaryMult: 0.95 },
    good: { condition: 88, salaryMult: 1 },
    poor: { condition: 80, salaryMult: 1 },
  },
  /** 창고 정리: 월말에 버려질 신선 재료 중 다음 달로 살리는 비율 */
  tidy: { great: 0.5, good: 0.3, poor: 0.15 },
} as const satisfies Record<PlayKind, Record<Grade, unknown>>

/** 점수 비율로 등급을 매깁니다: 80% 이상 최고, 50% 이상 좋아요. */
export function gradeOf(score: number, max: number): Grade {
  const ratio = max > 0 ? score / max : 0
  return ratio >= 0.8 ? 'great' : ratio >= 0.5 ? 'good' : 'poor'
}

/** 등급별 보상을 한 줄로 풀어 씁니다(미니게임 안내·결과 화면용). */
export function rewardText(kind: PlayKind, grade: Grade): string {
  switch (kind) {
    case 'serve': {
      const r = PLAY.serve[grade]
      return r.capacity > 0 ? `서빙 처리량 +${r.capacity}명 더 · 팁 ${r.tip}만원` : '기본 효과만'
    }
    case 'menu': {
      const r = PLAY.menu[grade]
      return r.steps > 1 ? '연구 2번 효과(한 번에 결과!)' : r.quality > 0 ? `품질 +${Math.round(r.quality * 100)}% 덤` : '기본 효과만'
    }
    case 'promo': {
      const mult = PLAY.promo[grade]
      return mult > 1 ? `인지도 상승 ${mult}배` : '기본 효과만'
    }
    case 'care': {
      const r = PLAY.care[grade]
      return grade === 'poor' ? `컨디션 +${r.condition}(기본)` : `컨디션 +${r.condition}`
    }
    case 'tidy': {
      const keep = Math.round(PLAY.tidy[grade] * 100)
      return grade === 'poor' ? `남는 신선 재료 ${keep}% 살리기(기본)` : `남는 신선 재료 ${keep}% 살리기`
    }
    case 'interview': {
      const r = PLAY.interview[grade]
      const pay = r.salaryMult < 1 ? ` · 월급 ${Math.round((1 - r.salaryMult) * 100)}% 절약` : ''
      return grade === 'poor' ? `첫 컨디션 ${r.condition}(기본)` : `첫 컨디션 ${r.condition}${pay}`
    }
  }
}
