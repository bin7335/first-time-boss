import { describe, expect, it } from 'vitest'
import { josa } from './fmt'

describe('조사 붙이기', () => {
  it('받침이 있으면 앞의 조사, 없으면 뒤의 조사를 쓴다', () => {
    expect(josa('모카', '을', '를')).toBe('모카를')
    expect(josa('솜이', '과', '와')).toBe('솜이와')
    expect(josa('단풍', '을', '를')).toBe('단풍을')
    expect(josa('단풍', '과', '와')).toBe('단풍과')
  })

  it('한글로 끝나지 않으면 둘 다 보여 준다', () => {
    expect(josa('Mocha', '을', '를')).toBe('Mocha을(를)')
    expect(josa('', '을', '를')).toBe('을(를)')
  })
})
