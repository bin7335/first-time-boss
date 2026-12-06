// 화면 공용 부품: 버튼·패널·수치 알약. 모든 화면이 이 모양을 씁니다.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

type Tone = 'primary' | 'soft' | 'leaf' | 'ghost'

const TONES: Record<Tone, string> = {
  primary: 'bg-accent text-white border-accent-deep shadow-[0_4px_0_0_var(--color-accent-deep)]',
  leaf: 'bg-leaf text-white border-leaf-deep shadow-[0_4px_0_0_var(--color-leaf-deep)]',
  soft: 'bg-paper text-ink border-line shadow-[0_4px_0_0_var(--color-line)]',
  ghost: 'bg-transparent text-ink-soft border-transparent shadow-none',
}

export function Btn({
  tone = 'soft',
  size = 'md',
  className,
  children,
  ...rest
}: { tone?: Tone; size?: 'sm' | 'md' | 'lg' } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      // 창이 열릴 때 '주 버튼'을 찾아 미리 골라 둘(포커스) 수 있도록 표시해 둡니다.
      data-tone={tone}
      {...rest}
      className={cx(
        'inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-2 font-display leading-none transition-transform',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/35',
        'active:translate-y-[3px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-45 disabled:active:translate-y-0',
        size === 'sm' && 'px-3 py-1.5 text-sm',
        size === 'md' && 'px-4 py-2.5 text-base',
        size === 'lg' && 'px-7 py-3.5 text-xl',
        TONES[tone],
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cx(
        'rounded-3xl border-2 border-line bg-paper/95 shadow-[0_6px_0_0_rgba(91,70,54,0.12)] backdrop-blur-sm',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** 움직임 줄이기(접근성 설정)를 켠 사람인지 */
export const reducedMotion = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const ROLL_MS = 400
const HOLD_MS = 380

/**
 * 숫자가 바뀌면 0.4초 동안 굴러가듯 새 값으로 바뀌고, 오르면 초록·내리면 장밋빛으로 잠깐 반짝여요.
 * pulse(대표가 한 행동의 번호)가 함께 바뀔 때만 굴려요. 결산·불러오기처럼 pulse 없이 바뀌면 바로 새 값을 보여 줘요.
 */
function useRoll(num: number | undefined, pulse: number | undefined) {
  const [anim, setAnim] = useState<{ value: number; to: number; dir: 1 | -1 } | null>(null)
  const last = useRef({ num, pulse })
  const shown = useRef(num)
  useEffect(() => {
    const before = last.current
    const was = before.num
    last.current = { num, pulse }
    const from = shown.current
    shown.current = num
    if (num === undefined || from === undefined || was === undefined || pulse === undefined || pulse === before.pulse || num === was) {
      // 굴리던 게 남아 있으면 치워요(같은 값으로 다시 돌아왔을 때 옛 반짝임이 되살아나지 않도록).
      setAnim((a) => (a ? null : a))
      return
    }
    const dir: 1 | -1 = num > was ? 1 : -1
    let raf = 0
    let timer = 0
    if (reducedMotion()) {
      // 움직임은 빼고 색만 잠깐 바꿔요.
      setAnim({ value: num, to: num, dir })
      timer = window.setTimeout(() => setAnim(null), ROLL_MS + HOLD_MS)
    } else {
      const t0 = performance.now()
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / ROLL_MS)
        const value = from + (num - from) * (1 - (1 - k) ** 3)
        shown.current = value
        setAnim({ value, to: num, dir })
        if (k < 1) raf = requestAnimationFrame(tick)
        else timer = window.setTimeout(() => setAnim(null), HOLD_MS)
      }
      raf = requestAnimationFrame(tick)
    }
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [num, pulse])
  // 굴리는 도중에 값이 다른 이유로 바뀌었으면(결산 등) 굴리기를 버리고 새 값을 보여 줘요.
  const live = anim && anim.to === num ? anim : null
  return { value: live ? live.value : num, dir: live ? live.dir : 0, bump: !!live && !reducedMotion() }
}

const FLASH = {
  up: 'border-leaf-deep text-leaf-deep',
  down: 'border-rose text-rose',
}

/** 상단 HUD의 수치 한 칸. num을 주면 바뀔 때 숫자가 굴러가요(pulse가 함께 바뀔 때만). */
export function Stat({
  icon,
  label,
  value,
  num,
  fmt = (n) => String(Math.round(n)),
  pulse,
  warn,
  onClick,
}: {
  icon: string
  label: string
  value?: ReactNode
  num?: number
  fmt?: (n: number) => string
  pulse?: number
  warn?: boolean
  onClick?: () => void
}) {
  const roll = useRoll(num, pulse)
  const flash = roll.dir > 0 ? FLASH.up : roll.dir < 0 ? FLASH.down : null
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'flex items-center gap-2 rounded-2xl border-2 bg-paper/95 px-3 py-1.5 text-left shadow-[0_4px_0_0_rgba(91,70,54,0.1)]',
        'transition-[scale,border-color] duration-200 ease-out',
        roll.bump && 'scale-[1.08]',
        flash ?? (warn ? 'border-rose' : 'border-line'),
        onClick ? 'cursor-pointer' : 'cursor-default',
      )}
    >
      <span aria-hidden="true" className="text-lg leading-none">
        {icon}
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[11px] font-semibold text-ink-soft">{label}</span>
        <span className={cx('font-display text-[15px] tabular-nums transition-colors duration-200', flash ?? (warn && 'text-rose'))}>
          {num !== undefined && roll.value !== undefined ? fmt(roll.value) : value}
        </span>
      </span>
    </button>
  )
}

/**
 * 행동력 배터리. 많이 남으면 초록, 줄어들수록 노랑 → 빨강.
 * short를 주면 지금 하려는 일에 행동력이 모자란다고 장밋빛으로 알려 줘요.
 */
export function EnergyBar({ energy, max, pulse, short }: { energy: number; max: number; pulse?: number; short?: boolean }) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, energy / max)) : 0
  const tone = ratio > 0.5 ? 'bg-leaf' : ratio > 0.2 ? 'bg-sun' : 'bg-rose'
  const roll = useRoll(energy, pulse)
  const flash = roll.dir > 0 ? FLASH.up : roll.dir < 0 ? FLASH.down : null
  return (
    <div
      role="meter"
      aria-label={short ? '행동력 · 지금 할 일에 모자라요' : '행동력'}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={energy}
      title="하는 일마다 드는 행동력이 달라요. 결산하면 다시 가득 차요."
      className={cx(
        'flex items-center gap-2 rounded-2xl border-2 bg-paper/95 px-3 py-2 shadow-[0_4px_0_0_rgba(91,70,54,0.1)]',
        'transition-[scale,border-color] duration-200 ease-out',
        roll.bump && 'scale-[1.06]',
        flash ?? (short ? 'border-rose' : 'border-line'),
      )}
    >
      <span className={cx('text-[11px] font-semibold', short ? 'text-rose' : 'text-ink-soft')}>행동력</span>
      <div className="flex items-center">
        <div className={cx('h-[18px] w-[76px] rounded-md border-2 bg-cream p-[2px]', short ? 'border-rose' : 'border-ink/70')}>
          <div className={cx('h-full rounded-[3px] transition-[width] duration-300', tone)} style={{ width: `${ratio * 100}%` }} />
        </div>
        <div className={cx('h-2 w-[3px] rounded-r-sm', short ? 'bg-rose' : 'bg-ink/70')} />
      </div>
      <span className={cx('font-display text-sm leading-none tabular-nums transition-colors duration-200', flash ?? (short && 'text-rose'))}>
        {Math.round(roll.value ?? energy)}
        <span className="text-[11px] text-ink-soft">/{max}</span>
      </span>
      {short && <span className="rounded-full bg-rose/20 px-1.5 py-0.5 font-display text-xs leading-none text-rose">⚡부족</span>}
    </div>
  )
}

/** 화면 가장자리의 둥근 메뉴 버튼 */
export function DockBtn({
  icon,
  label,
  onClick,
  active,
  badge,
}: {
  icon: string
  label: string
  onClick?: () => void
  active?: boolean
  badge?: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'relative flex h-[58px] w-[58px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 transition-transform active:translate-y-[3px]',
        active
          ? 'border-accent-deep bg-accent text-white shadow-[0_4px_0_0_var(--color-accent-deep)]'
          : 'border-line bg-paper/95 text-ink shadow-[0_4px_0_0_rgba(91,70,54,0.12)]',
      )}
    >
      <span aria-hidden="true" className="text-xl leading-none">
        {icon}
      </span>
      <span className="mt-1 font-display text-xs leading-none">{label}</span>
      {badge !== undefined && (
        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose px-1 font-display text-xs text-white">
          {badge}
        </span>
      )}
    </button>
  )
}

export function Chip({ children, tone = 'cream' }: { children: ReactNode; tone?: 'cream' | 'accent' | 'leaf' | 'rose' }) {
  const tones = {
    cream: 'bg-cream text-ink',
    accent: 'bg-accent/20 text-accent-deep',
    leaf: 'bg-leaf/25 text-leaf-deep',
    rose: 'bg-rose/20 text-rose',
  }
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold', tones[tone])}>{children}</span>
}

export { cx }
