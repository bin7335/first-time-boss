// 개발 서버용. jsx-runtime.ts와 같은 일을 합니다.
import { Fragment, jsxDEV as reactJsxDEV } from 'react/jsx-dev-runtime'
import { withTossface } from './tossface'

export type { JSX } from 'react/jsx-runtime'
export { Fragment }

export const jsxDEV: typeof reactJsxDEV = (type, props, ...rest) => reactJsxDEV(type, withTossface(type, props), ...rest)
