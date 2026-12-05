// 효과음. 음원 파일 없이 브라우저가 짧은 음을 직접 만들어 냅니다.
export type SfxName = 'open' | 'good' | 'bad' | 'coin' | 'place' | 'door' | 'profit' | 'loss' | 'great' | 'ring' | 'chat'

type Wave = 'sine' | 'triangle' | 'square'
/** [주파수(Hz), 시작(초), 길이(초), 파형, 크기] */
type Note = [number, number, number, Wave?, number?]

const SOUNDS: Record<SfxName, Note[]> = {
  open: [[660, 0, 0.07, 'triangle', 0.35]],
  /** 전화벨: 따르릉 두 번 */
  ring: [
    [1319, 0, 0.05, 'square', 0.18],
    [1047, 0.05, 0.05, 'square', 0.18],
    [1319, 0.1, 0.05, 'square', 0.18],
    [1047, 0.15, 0.05, 'square', 0.18],
    [1319, 0.35, 0.05, 'square', 0.18],
    [1047, 0.4, 0.05, 'square', 0.18],
    [1319, 0.45, 0.05, 'square', 0.18],
    [1047, 0.5, 0.05, 'square', 0.18],
  ],
  /** 메신저 알림: 띠링 */
  chat: [
    [1175, 0, 0.08, 'sine', 0.5],
    [1568, 0.08, 0.16, 'sine', 0.5],
  ],
  good: [
    [660, 0, 0.09, 'triangle'],
    [880, 0.08, 0.14, 'triangle'],
  ],
  bad: [
    [262, 0, 0.12, 'sine'],
    [208, 0.1, 0.2, 'sine'],
  ],
  coin: [
    [988, 0, 0.07, 'square', 0.3],
    [1319, 0.07, 0.22, 'square', 0.3],
  ],
  place: [
    [196, 0, 0.08, 'triangle'],
    [147, 0.04, 0.1, 'sine'],
  ],
  door: [
    [523, 0, 0.12, 'sine', 0.6],
    [784, 0.1, 0.22, 'sine', 0.6],
  ],
  profit: [
    [523, 0, 0.1, 'triangle'],
    [659, 0.1, 0.1, 'triangle'],
    [784, 0.2, 0.1, 'triangle'],
    [1047, 0.3, 0.3, 'triangle'],
  ],
  loss: [
    [392, 0, 0.16, 'sine'],
    [330, 0.16, 0.16, 'sine'],
    [262, 0.32, 0.34, 'sine'],
  ],
  great: [
    [784, 0, 0.08, 'triangle'],
    [988, 0.08, 0.08, 'triangle'],
    [1175, 0.16, 0.08, 'triangle'],
    [1568, 0.24, 0.28, 'triangle'],
  ],
}

const KEY = 'first-time-boss/sound'
const VOLUME = 0.16

let ctx: AudioContext | null = null
let enabled: boolean | null = null

export function soundOn(): boolean {
  if (enabled === null) {
    try {
      enabled = localStorage.getItem(KEY) !== 'off'
    } catch {
      enabled = true
    }
  }
  return enabled
}

export function setSound(on: boolean): void {
  enabled = on
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // 저장이 막힌 브라우저에서는 이번 접속 동안만 기억합니다.
  }
  if (on) sfx('good')
}

export function sfx(name: SfxName): void {
  if (typeof window === 'undefined' || !soundOn()) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const now = ctx.currentTime
    for (const [freq, at, dur, wave = 'triangle', level = 1] of SOUNDS[name]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = wave
      osc.frequency.value = freq
      const peak = VOLUME * level
      gain.gain.setValueAtTime(0.0001, now + at)
      gain.gain.exponentialRampToValueAtTime(peak, now + at + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + at + dur)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + at)
      osc.stop(now + at + dur + 0.03)
    }
  } catch {
    // 소리를 낼 수 없는 환경이면 조용히 넘어갑니다.
  }
}
