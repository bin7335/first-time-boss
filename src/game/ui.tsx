// 게임 창(모달)들이 함께 쓰는 부품.
import { useEffect, useState, type ReactNode } from 'react'
import { Btn, cx, Panel } from '../components/kit'
import { GLOSSARY } from '../data/glossary'

/** 지금 열린 창들의 '닫기'. Esc는 맨 위 창의 닫기 버튼과 똑같이 동작해요(원래 창으로 돌아가기 등). */
const closers: (() => void)[] = []
export const topCloser = (): (() => void) | undefined => closers[closers.length - 1]

/** 화면 가운데에 뜨는 창 */
export function Sheet({
  icon,
  title,
  sub,
  onClose,
  wide,
  footer,
  children,
}: {
  icon?: string
  title: string
  sub?: ReactNode
  onClose?: () => void
  wide?: boolean
  footer?: ReactNode
  children: ReactNode
}) {
  useEffect(() => {
    if (!onClose) return
    closers.push(onClose)
    return () => {
      const i = closers.lastIndexOf(onClose)
      if (i >= 0) closers.splice(i, 1)
    }
  }, [onClose])
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/30 p-3" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cx('w-full', wide ? 'max-w-3xl' : 'max-w-xl')} onClick={(e) => e.stopPropagation()}>
        <Panel className="pop-in flex max-h-[calc(100dvh-1.5rem)] flex-col p-4">
          <div className="mb-2 flex items-center gap-2">
            {icon && (
              <span aria-hidden="true" className="text-2xl leading-none">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-xl leading-tight">{title}</h2>
              {sub && <div className="text-xs text-ink-soft">{sub}</div>}
            </div>
            {onClose && (
              <Btn size="sm" className="ml-auto shrink-0" onClick={onClose}>
                닫기
              </Btn>
            )}
          </div>
          <div className="soft-scroll min-h-0 flex-1 overflow-y-auto pr-1">{children}</div>
          {footer && <div className="mt-3 flex flex-wrap items-center gap-2">{footer}</div>}
        </Panel>
      </div>
    </div>
  )
}

/** 누르면 한 줄 풀이가 나오는 경영 용어 */
export function Term({ k, children }: { k: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const item = GLOSSARY[k]
  if (!item) return <>{children}</>
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="cursor-help underline decoration-dotted underline-offset-4"
      >
        {children ?? item.term}
      </button>
      {open && (
        <span
          onClick={() => setOpen(false)}
          className="absolute left-0 top-full z-20 mt-1 block w-56 rounded-xl border-2 border-line bg-paper p-2 text-left text-xs font-normal leading-snug text-ink shadow-[0_4px_0_0_rgba(91,70,54,0.14)]"
        >
          <b>{item.term}</b> · {item.text}
        </span>
      )}
    </span>
  )
}

/** 이름과 값이 양쪽에 놓이는 한 줄 */
export function Row({ label, value, strong, tone }: { label: ReactNode; value: ReactNode; strong?: boolean; tone?: 'good' | 'bad' }) {
  return (
    <div className={cx('flex items-baseline justify-between gap-3 py-0.5', strong && 'font-bold')}>
      <span className={strong ? 'text-ink' : 'text-ink-soft'}>{label}</span>
      <span className={cx('font-display', strong && 'text-lg', tone === 'good' && 'text-leaf-deep', tone === 'bad' && 'text-rose')}>{value}</span>
    </div>
  )
}

/** 가로 막대 게이지. zone을 주면 그 구간을 연하게 칠합니다(황금비율 표시 등). */
export function Meter({
  value,
  max = 1,
  tone = 'accent',
  zone,
}: {
  value: number
  max?: number
  tone?: 'accent' | 'leaf' | 'rose' | 'sun'
  zone?: [number, number]
}) {
  const ratio = Math.min(1, Math.max(0, value / max))
  const fill = { accent: 'bg-accent', leaf: 'bg-leaf', rose: 'bg-rose', sun: 'bg-sun' }[tone]
  return (
    <div className="relative h-3 w-full overflow-hidden rounded-full border-2 border-line bg-cream">
      {zone && (
        <div className="absolute inset-y-0 bg-sun/50" style={{ left: `${(zone[0] / max) * 100}%`, width: `${((zone[1] - zone[0]) / max) * 100}%` }} />
      )}
      <div className={cx('absolute inset-y-0 left-0 rounded-full', fill)} style={{ width: `${ratio * 100}%` }} />
    </div>
  )
}

/** 작은 제목 */
export function Head({ children }: { children: ReactNode }) {
  return <div className="mb-1 mt-3 text-[11px] font-bold text-ink-soft first:mt-0">{children}</div>
}

/** 연한 바탕의 묶음 상자 */
export function Box({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-2xl border-2 border-line bg-cream/60 p-3 text-sm', className)}>{children}</div>
}
