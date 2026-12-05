// React의 화면 만들기 함수를 그대로 쓰되, 그림 문자만 토스페이스 그림으로 바꿉니다(tossface.ts).
import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from 'react/jsx-runtime'
import { withTossface } from './tossface'

export type { JSX } from 'react/jsx-runtime'
export { Fragment }

export const jsx: typeof reactJsx = (type, props, key) => reactJsx(type, withTossface(type, props), key)
export const jsxs: typeof reactJsxs = (type, props, key) => reactJsxs(type, withTossface(type, props), key)
