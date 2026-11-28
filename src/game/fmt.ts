// 숫자를 화면 글자로 바꾸는 곳. 돈의 단위는 전부 "만원"입니다.

export function won(value: number): string {
  const v = Math.round(value)
  if (Math.abs(v) >= 10000) return `${(v / 10000).toFixed(1).replace(/\.0$/, '')}억`
  return `${v.toLocaleString()}만`
}

export function signed(value: number): string {
  return (value >= 0 ? '+' : '-') + won(Math.abs(value))
}

export function pct(ratio: number): string {
  return `${Math.round(ratio * 100)}%`
}

/** 소수 가격(메뉴·재료 단가)을 원 단위로 */
export function price(manwon: number): string {
  return `${Math.round(manwon * 10000).toLocaleString()}원`
}

export { josa, josaRo } from '../engine/josa'
