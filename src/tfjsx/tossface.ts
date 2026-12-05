// 그림 문자(이모지)를 기기마다 다른 기본 그림 대신 토스페이스 그림으로 바꿔 그립니다.
// 화면을 만드는 함수(jsx)를 한 겹 감싸, 글자 속 그림 문자를 <img>로 갈아 끼우는 방식이라
// 데이터(`emoji: '☕'`)나 문장('🎉 축하해요') 쪽은 손대지 않아도 됩니다.
import { Fragment, jsx, type JSX } from 'react/jsx-runtime'
import { TOSSFACE } from './list'

/** 변형 선택자: '그림으로 보여 달라'는 표시라, 있든 없든 같은 그림 문자로 봅니다. */
const VARIATION = '\uFE0F'
/** 목록에 변형 선택자까지 적힌 것(글자 기호로도 쓰는 ✖ 같은 것)은 붙여 쓴 곳만, 나머지는 있든 없든 맞춥니다. */
const pattern = (emoji: string) =>
  Array.from(emoji.replaceAll(VARIATION, ''), (c) => `\\u{${c.codePointAt(0)!.toString(16)}}\\uFE0F${emoji.includes(VARIATION) ? '' : '?'}`).join('')
/** 긴 것부터 맞춰야 이어 붙인 그림 문자(요리사 = 사람 + 프라이팬)가 조각나지 않습니다. */
const FIND = new RegExp(
  [...TOSSFACE]
    .sort((a, b) => b.length - a.length)
    .map(pattern)
    .join('|'),
  'gu',
)
const BASE = `${import.meta.env.BASE_URL}tossface/`
/** 글자만 넣을 수 있는 자리: 그림으로 바꾸면 안 됩니다. */
const TEXT_ONLY = new Set(['option', 'textarea', 'title', 'style', 'script', 'text', 'tspan', 'textPath'])

export function tossfaceUrl(emoji: string): string {
  const name = Array.from(emoji.replaceAll(VARIATION, ''), (c) => `u${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`)
  return `${BASE}${name.join('_')}.svg`
}

/** 글 한 줄을 '글자 · 그림 · 글자…'로 나눕니다. 그림 문자가 없으면 null. */
function split(text: string): (string | JSX.Element)[] | null {
  FIND.lastIndex = 0
  let hit = FIND.exec(text)
  if (!hit) return null
  const parts: (string | JSX.Element)[] = []
  let at = 0
  while (hit) {
    if (hit.index > at) parts.push(text.slice(at, hit.index))
    parts.push(jsx('img', { className: 'tf', src: tossfaceUrl(hit[0]), alt: hit[0], draggable: false }, parts.length))
    at = hit.index + hit[0].length
    hit = FIND.exec(text)
  }
  if (at < text.length) parts.push(text.slice(at))
  return parts
}

/** 화면 요소의 글자 자식에서 그림 문자를 토스페이스 그림으로 바꾼 props를 돌려줍니다. */
export function withTossface<P>(type: unknown, props: P): P {
  if (type !== Fragment && (typeof type !== 'string' || TEXT_ONLY.has(type))) return props
  const kids = (props as { children?: unknown } | null)?.children
  if (typeof kids === 'string') {
    const parts = split(kids)
    return parts ? { ...props, children: parts } : props
  }
  if (!Array.isArray(kids)) return props
  let next: unknown[] | null = null
  for (let i = 0; i < kids.length; i++) {
    const parts = typeof kids[i] === 'string' ? split(kids[i]) : null
    if (!parts) continue
    next ??= kids.slice()
    next[i] = parts
  }
  return next ? { ...props, children: next } : props
}
