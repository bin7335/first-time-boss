// 게임에 쓰인 그림 문자를 훑어, 토스페이스 원본 그림을 public/tossface/에 받아 두고
// 목록(src/tfjsx/list.ts)을 다시 만듭니다. 새 그림 문자를 쓰기 시작했으면 `npm run tossface`를 돌리세요.
// 그림 파일은 토스팀이 배포한 원본 그대로 둡니다(고치거나 다른 형식으로 바꾸지 않습니다).
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const VERSION = 'v1.6.1'
const OUT = 'public/tossface'
const LIST = 'src/tfjsx/list.ts'
/**
 * 글자 기호로도 쓰는 것들(↔ ▶ ◀ ✔ ✖): 버튼 속 화살표·체크는 글자 그대로 둡니다.
 * 뒤에 변형 선택자(FE0F)를 붙여 '그림으로' 쓴 곳만 토스페이스로 바꿉니다.
 */
const KEEP_TEXT = new Set(['↔', '▶', '◀', '✔', '✖'])
/** 국기 · 키캡 · 그림 문자(+변형 선택자·피부색, ZWJ로 이어 붙인 것까지) */
const FIND =
  /(?:\p{RI}{2}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*)/gu

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })

const bare = (emoji) => emoji.replaceAll('\uFE0F', '')
const fileOf = (emoji) =>
  Array.from(bare(emoji), (c) => 'u' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join('_') + '.svg'

const found = new Set()
for (const path of [...walk('src'), 'index.html']) {
  if (!/\.(tsx?|html)$/.test(path) || path.endsWith('list.ts')) continue
  for (const hit of readFileSync(path, 'utf8').match(FIND) ?? []) {
    if (!KEEP_TEXT.has(bare(hit))) found.add(bare(hit))
    else if (hit !== bare(hit)) found.add(bare(hit) + '\uFE0F')
  }
}

mkdirSync(OUT, { recursive: true })
const ready = []
const missing = []
for (const emoji of [...found].sort()) {
  const file = fileOf(emoji)
  if (!existsSync(join(OUT, file))) {
    const res = await fetch(`https://cdn.jsdelivr.net/gh/toss/tossface@${VERSION}/dist/svg/${file}`)
    if (!res.ok) {
      missing.push(emoji)
      continue
    }
    writeFileSync(join(OUT, file), Buffer.from(await res.arrayBuffer()))
    console.log('받음', emoji, file)
  }
  ready.push(emoji)
}

writeFileSync(
  LIST,
  `// scripts/tossface.mjs가 만든 파일입니다. 직접 고치지 말고 \`npm run tossface\`를 돌리세요.\n` +
    `/** 토스페이스 그림이 준비된 그림 문자. 변형 선택자(FE0F)는 빼고 적되, 적혀 있으면 '붙여 쓴 곳만' 바꾼다는 뜻입니다. */\n` +
    `export const TOSSFACE: readonly string[] = [\n${ready.map((e) => `  '${e.replaceAll('\uFE0F', '\\uFE0F')}',`).join('\n')}\n]\n`,
)
console.log(`토스페이스 그림 ${ready.length}종 준비됨.`)
if (missing.length) console.log('토스페이스에 없어 글자 그대로 두는 것:', missing.join(' '))
