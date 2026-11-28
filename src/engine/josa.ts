// 받침에 맞는 조사 고르기. 규칙의 안내 문구와 화면이 같이 씁니다.

/** 마지막 글자의 받침 번호(0이면 받침 없음). 한글로 끝나지 않으면 null */
function finalOf(word: string): number | null {
  const code = word.charCodeAt(word.length - 1)
  if (Number.isNaN(code) || code < 0xac00 || code > 0xd7a3) return null
  return (code - 0xac00) % 28
}

/** 받침에 맞는 조사를 붙입니다. josa('모카', '을', '를') → '모카를', josa('솜이', '과', '와') → '솜이와' */
export function josa(word: string, withFinal: string, without: string): string {
  const final = finalOf(word)
  // 한글로 끝나지 않으면 둘 다 보여 줍니다.
  if (final === null) return `${word}${withFinal}(${without})`
  return word + (final > 0 ? withFinal : without)
}

/** '(으)로'를 붙입니다. 받침이 없거나 ㄹ이면 '로'. josaRo('은행') → '은행으로', josaRo('넓은 매장') → '넓은 매장으로' */
export function josaRo(word: string): string {
  const final = finalOf(word)
  if (final === null) return `${word}(으)로`
  return word + (final === 0 || final === 8 ? '로' : '으로')
}
