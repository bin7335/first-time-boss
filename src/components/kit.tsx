// 화면 공용 부품: 버튼·패널·수치 알약. 모든 화면이 이 모양을 씁니다.
import type { ButtonHTMLAttributes, ReactNode } from 'react'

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
      {...rest}
      className={cx(
        'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 font-display leading-none transition-transform',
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

/** 상단 HUD의 수치 한 칸 */
export function Stat({
  icon,
  label,
  value,
  warn,
  onClick,
}: {
  icon: string
  label: string
  value: ReactNode
  warn?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'flex items-center gap-2 rounded-2xl border-2 bg-paper/95 px-3 py-1.5 text-left shadow-[0_4px_0_0_rgba(91,70,54,0.1)]',
        warn ? 'border-rose' : 'border-line',
        onClick ? 'cursor-pointer' : 'cursor-default',
      )}
    >
      <span aria-hidden="true" className="text-lg leading-none">
        {icon}
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[10px] font-semibold text-ink-soft">{label}</span>
        <span className={cx('font-display text-[15px]', warn && 'text-rose')}>{value}</span>
      </span>
    </button>
  )
}

/** 행동력 배터리. 많이 남으면 초록, 줄어들수록 노랑 → 빨강 */
export function EnergyBar({ energy, max }: { energy: number; max: number }) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, energy / max)) : 0
  const tone = ratio > 0.5 ? 'bg-leaf' : ratio > 0.2 ? 'bg-sun' : 'bg-rose'
  return (
    <div
      role="meter"
      aria-label="행동력"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={energy}
      title="하는 일마다 드는 행동력이 달라요. 결산하면 다시 가득 차요."
      className="flex items-center gap-2 rounded-2xl border-2 border-line bg-paper/95 px-3 py-2 shadow-[0_4px_0_0_rgba(91,70,54,0.1)]"
    >
      <span className="text-[10px] font-semibold text-ink-soft">행동력</span>
      <div className="flex items-center">
        <div className="h-[18px] w-[76px] rounded-md border-2 border-ink/70 bg-cream p-[2px]">
          <div className={cx('h-full rounded-[3px] transition-[width] duration-300', tone)} style={{ width: `${ratio * 100}%` }} />
        </div>
        <div className="h-2 w-[3px] rounded-r-sm bg-ink/70" />
      </div>
      <span className="font-display text-sm leading-none">
        {energy}
        <span className="text-[10px] text-ink-soft">/{max}</span>
      </span>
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
      <span className="mt-1 font-display text-[11px] leading-none">{label}</span>
      {badge !== undefined && (
        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose px-1 font-display text-[11px] text-white">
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
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold', tones[tone])}>{children}</span>
}

export { cx }
