// 동물 캐릭터를 코드로 그립니다(외부 그림 파일 0개).
// 나중에 정식 일러스트가 생기면 animalUrl()이 돌려주는 주소만 그림 파일 경로로 바꾸면 됩니다.
import type { AnimalKind, AvatarLook } from '../types'

export type Mood = 'normal' | 'happy' | 'tired'

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (shift: number) => {
    const x = (pa >> shift) & 255
    const y = (pb >> shift) & 255
    return Math.round(x + (y - x) * t)
  }
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`
}

interface Parts {
  /** 머리 뒤에 그릴 귀·뿔 */
  back: string
  /** 머리 앞에 덧그릴 것(늘어진 귀, 얼굴 무늬 등) */
  front: string
  /** 주둥이·코·입. 비우면 기본형 */
  muzzle?: string
  eyeY?: number
}

function parts(kind: AnimalKind, fur: string, accent: string, ink: string): Parts {
  const st = (w = 5) => `stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
  const s = st()
  const pink = '#f7b6c2'
  switch (kind) {
    case 'dog':
      return {
        back: '',
        front: `<ellipse cx="36" cy="92" rx="17" ry="34" transform="rotate(14 36 92)" fill="${accent}" ${s}/>
          <ellipse cx="164" cy="92" rx="17" ry="34" transform="rotate(-14 164 92)" fill="${accent}" ${s}/>`,
      }
    case 'fox':
      return {
        back: `<path d="M50 60 L38 8 L92 36 Z" fill="${fur}" ${s}/><path d="M150 60 L162 8 L108 36 Z" fill="${fur}" ${s}/>
          <path d="M54 46 L48 24 L72 37 Z" fill="${accent}"/><path d="M146 46 L152 24 L128 37 Z" fill="${accent}"/>`,
        front: `<path d="M38 100 q18 38 62 40 q44 -2 62 -40 q-10 26 -62 26 q-52 0 -62 -26z" fill="${accent}" opacity="0.95"/>`,
      }
    case 'bear':
      return {
        back: `<circle cx="50" cy="42" r="20" fill="${fur}" ${s}/><circle cx="150" cy="42" r="20" fill="${fur}" ${s}/>
          <circle cx="50" cy="42" r="9" fill="${accent}"/><circle cx="150" cy="42" r="9" fill="${accent}"/>`,
        front: '',
      }
    case 'rabbit':
      return {
        back: `<ellipse cx="72" cy="22" rx="15" ry="40" transform="rotate(-8 72 22)" fill="${fur}" ${s}/>
          <ellipse cx="128" cy="22" rx="15" ry="40" transform="rotate(8 128 22)" fill="${fur}" ${s}/>
          <ellipse cx="72" cy="24" rx="6" ry="26" transform="rotate(-8 72 24)" fill="${accent}"/>
          <ellipse cx="128" cy="24" rx="6" ry="26" transform="rotate(8 128 24)" fill="${accent}"/>`,
        front: '',
      }
    case 'cat':
      return {
        back: `<path d="M48 62 L42 16 L88 38 Z" fill="${fur}" ${s}/><path d="M152 62 L158 16 L112 38 Z" fill="${fur}" ${s}/>
          <path d="M54 48 L51 30 L70 39 Z" fill="${pink}"/><path d="M146 48 L149 30 L130 39 Z" fill="${pink}"/>`,
        front: `<path d="M34 104 h-16 M36 114 h-14 M166 104 h16 M164 114 h14" ${st(3)} fill="none"/>`,
      }
    case 'penguin':
      return {
        back: '',
        front: `<path d="M100 44 c-36 0 -50 26 -50 50 c0 28 22 44 50 44 c28 0 50 -16 50 -44 c0 -24 -14 -50 -50 -50z" fill="${accent}"/>`,
        muzzle: `<path d="M88 104 q12 -8 24 0 q-12 14 -24 0z" fill="#f6b25c" ${st(4)}/>`,
        eyeY: 90,
      }
    case 'otter':
      return {
        back: `<circle cx="44" cy="62" r="12" fill="${fur}" ${s}/><circle cx="156" cy="62" r="12" fill="${fur}" ${s}/>`,
        front: '',
        muzzle: `<ellipse cx="100" cy="110" rx="32" ry="19" fill="${accent}"/>
          <ellipse cx="100" cy="101" rx="8" ry="5.5" fill="${ink}"/>
          <path d="M92 112 q8 8 16 0" fill="none" ${st(3.5)}/>`,
      }
    case 'owl':
      return {
        back: `<path d="M52 52 L44 18 L80 38 Z" fill="${fur}" ${s}/><path d="M148 52 L156 18 L120 38 Z" fill="${fur}" ${s}/>`,
        front: `<circle cx="74" cy="90" r="24" fill="${accent}"/><circle cx="126" cy="90" r="24" fill="${accent}"/>`,
        muzzle: `<path d="M92 104 L108 104 L100 120 Z" fill="#f6b25c" ${st(4)}/>`,
        eyeY: 90,
      }
    case 'deer':
      return {
        back: `<path d="M70 40 q-8 -20 -20 -28 M62 26 q-10 0 -16 -8 M130 40 q8 -20 20 -28 M138 26 q10 0 16 -8" fill="none" stroke="#a9825f" stroke-width="7" stroke-linecap="round"/>
          <ellipse cx="34" cy="70" rx="20" ry="11" transform="rotate(-24 34 70)" fill="${fur}" ${s}/>
          <ellipse cx="166" cy="70" rx="20" ry="11" transform="rotate(24 166 70)" fill="${fur}" ${s}/>`,
        front: `<circle cx="62" cy="62" r="4" fill="${accent}"/><circle cx="76" cy="52" r="3.5" fill="${accent}"/><circle cx="130" cy="54" r="4" fill="${accent}"/>`,
      }
    case 'hamster':
      return {
        back: `<circle cx="52" cy="46" r="15" fill="${fur}" ${s}/><circle cx="148" cy="46" r="15" fill="${fur}" ${s}/>
          <circle cx="52" cy="46" r="7" fill="${pink}"/><circle cx="148" cy="46" r="7" fill="${pink}"/>`,
        front: `<ellipse cx="62" cy="112" rx="24" ry="18" fill="${accent}"/><ellipse cx="138" cy="112" rx="24" ry="18" fill="${accent}"/>`,
      }
  }
}

function eyes(mood: Mood, y: number, ink: string): string {
  if (mood === 'happy') {
    return `<path d="M67 ${y + 2} q9 -11 18 0 M115 ${y + 2} q9 -11 18 0" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`
  }
  if (mood === 'tired') {
    return `<path d="M67 ${y} h18 M115 ${y} h18" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
      <path d="M70 ${y + 9} q6 4 12 0 M118 ${y + 9} q6 4 12 0" fill="none" stroke="${ink}" stroke-width="2.5" opacity="0.5" stroke-linecap="round"/>`
  }
  return `<ellipse cx="76" cy="${y}" rx="7.5" ry="9" fill="${ink}"/><ellipse cx="124" cy="${y}" rx="7.5" ry="9" fill="${ink}"/>
    <circle cx="78.5" cy="${y - 3.5}" r="2.8" fill="#fff"/><circle cx="126.5" cy="${y - 3.5}" r="2.8" fill="#fff"/>`
}

export function animalSvg(look: AvatarLook, mood: Mood = 'normal'): string {
  const { fur, accent, outfit } = look
  const ink = mix(fur, '#4a342b', 0.78)
  const outfitInk = mix(outfit, '#4a342b', 0.55)
  const st = (w = 5) => `stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
  const s = st()
  const p = parts(look.animal, fur, accent, ink)
  const eyeY = p.eyeY ?? 92
  const muzzle =
    p.muzzle ??
    `<ellipse cx="100" cy="110" rx="23" ry="16" fill="${accent}"/>
     <ellipse cx="100" cy="103" rx="6.5" ry="4.5" fill="${ink}"/>
     <path d="M93 112 q7 7 14 0" fill="none" ${st(3.5)}/>`
  const belly = look.animal === 'penguin' ? `<ellipse cx="100" cy="186" rx="26" ry="34" fill="${accent}"/>` : ''
  const sweat =
    mood === 'tired' ? `<path d="M158 58 q8 12 0 18 q-8 -6 0 -18z" fill="#9ed3f5" stroke="#6fb4dd" stroke-width="2"/>` : ''
  const sparkle =
    mood === 'happy'
      ? `<path d="M168 44 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3 l9 -3z" fill="#ffd966" stroke="#e9b93c" stroke-width="1.5"/>`
      : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 250" width="400" height="500">
  ${p.back}
  <ellipse cx="80" cy="234" rx="17" ry="10" fill="${fur}" ${s}/>
  <ellipse cx="120" cy="234" rx="17" ry="10" fill="${fur}" ${s}/>
  <ellipse cx="54" cy="176" rx="12" ry="24" transform="rotate(16 54 176)" fill="${fur}" ${s}/>
  <ellipse cx="146" cy="176" rx="12" ry="24" transform="rotate(-16 146 176)" fill="${fur}" ${s}/>
  <rect x="60" y="134" width="80" height="96" rx="34" fill="${fur}" ${s}/>
  ${belly}
  <path d="M68 162 h64 v46 a18 18 0 0 1 -18 18 h-28 a18 18 0 0 1 -18 -18z" fill="${outfit}" stroke="${outfitInk}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M78 162 v-18 M122 162 v-18" stroke="${outfitInk}" stroke-width="5" stroke-linecap="round"/>
  <rect x="88" y="184" width="24" height="18" rx="6" fill="#ffffff" opacity="0.55"/>
  <ellipse cx="100" cy="90" rx="68" ry="60" fill="${fur}" ${s}/>
  ${p.front}
  <ellipse cx="54" cy="112" rx="11" ry="7" fill="#ff9f9f" opacity="0.55"/>
  <ellipse cx="146" cy="112" rx="11" ry="7" fill="#ff9f9f" opacity="0.55"/>
  ${eyes(mood, eyeY, ink)}
  ${muzzle}
  ${sweat}${sparkle}
</svg>`
}

/** 서빙 로봇 */
export function robotSvg(): string {
  const ink = '#56657a'
  const st = (w = 5) => `stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
  const s = st()
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 250" width="400" height="500">
  <path d="M100 30 v-16" ${s}/><circle cx="100" cy="12" r="7" fill="#ffb86b" ${st(4)}/>
  <rect x="46" y="30" width="108" height="84" rx="30" fill="#eef3f8" ${s}/>
  <rect x="60" y="48" width="80" height="46" rx="20" fill="#3f4d63"/>
  <circle cx="82" cy="71" r="8" fill="#8ff0e0"/><circle cx="118" cy="71" r="8" fill="#8ff0e0"/>
  <rect x="56" y="124" width="88" height="14" rx="7" fill="#dbe4ee" ${st(4)}/>
  <rect x="62" y="146" width="76" height="62" rx="16" fill="#eef3f8" ${s}/>
  <rect x="74" y="160" width="52" height="10" rx="5" fill="#c9d6e4"/>
  <rect x="74" y="178" width="52" height="10" rx="5" fill="#c9d6e4"/>
  <circle cx="76" cy="226" r="14" fill="#56657a"/><circle cx="124" cy="226" r="14" fill="#56657a"/>
</svg>`
}

const cache = new Map<string, string>()

function toUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** <img src>나 3D 텍스처로 바로 쓸 수 있는 주소 */
export function animalUrl(look: AvatarLook, mood: Mood = 'normal'): string {
  const key = `${look.animal}|${look.fur}|${look.accent}|${look.outfit}|${mood}`
  let url = cache.get(key)
  if (!url) {
    url = toUrl(animalSvg(look, mood))
    cache.set(key, url)
  }
  return url
}

export function robotUrl(): string {
  let url = cache.get('robot')
  if (!url) {
    url = toUrl(robotSvg())
    cache.set('robot', url)
  }
  return url
}

/** 대표 캐릭터로 고를 수 있는 모습 */
export const FOUNDER_LOOKS: { name: string; look: AvatarLook }[] = [
  { name: '강아지', look: { animal: 'dog', fur: '#f6e7d2', accent: '#b98a66', outfit: '#f08f72' } },
  { name: '고양이', look: { animal: 'cat', fur: '#f4c98b', accent: '#fff6e6', outfit: '#8fb8de' } },
  { name: '곰', look: { animal: 'bear', fur: '#e6c3a0', accent: '#fbe9d6', outfit: '#8fc9a8' } },
  { name: '토끼', look: { animal: 'rabbit', fur: '#e9e4f5', accent: '#f7c6d0', outfit: '#f6c85f' } },
  { name: '사슴', look: { animal: 'deer', fur: '#dcb48e', accent: '#fbefe0', outfit: '#c5b4ea' } },
  { name: '햄스터', look: { animal: 'hamster', fur: '#f6d9a6', accent: '#ffffff', outfit: '#9fd3c0' } },
]
