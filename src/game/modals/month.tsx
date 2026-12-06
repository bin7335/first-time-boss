// 한 달의 흐름을 잇는 창: 대표 자리(계획·결산) · 결산 보고서 · 긴급 구제 · 성적표 · 마을 소식
import { useEffect, useMemo, useRef, useState } from 'react'
import { Btn, Chip, cx } from '../../components/kit'
import { badgeById, eventById, INGREDIENTS, ingredientById, menuById } from '../../data'
import { expandOffice, rescueAmount, rescueEquity } from '../../engine/sim/actions'
import {
  calendar,
  difficultyOf,
  eventMods,
  forecastMonth,
  fixedCosts,
  ingredientPrice,
  levelOf,
  nextLevelOf,
  previewMonth,
  suggestOrder,
  TOTAL_TURNS,
  loanRateOf,
} from '../../engine/sim/economy'
import { canStillAct, ENERGY_COST, type EnergyAction } from '../../engine/sim/energy'
import { finalReport } from '../../engine/sim/report'
import type { Bottleneck, GameState, MonthReport } from '../../engine/types'
import { pct, signed, won } from '../fmt'
import { sfx } from '../sfx'
import { useGame } from '../store'
import { Box, Head, Meter, Row, Sheet, Term } from '../ui'

/** 행동력을 쓰는 일(대표 자리 창에서 값과 함께 보여 줍니다) */
const ENERGY_USES: { key: EnergyAction; text: string }[] = [
  { key: 'develop', text: '☕ 머신에서 신메뉴 연구' },
  { key: 'serve', text: '🧾 카운터에서 서빙 돕기' },
  { key: 'promo', text: '📣 간판·게시판 홍보' },
  { key: 'care', text: '🧑‍🍳 직원에게 커피 건네기' },
  { key: 'meet', text: '💬 방문자와 이야기' },
]

/** text = 결산 뒤 돌아보는 말, plan = 결산 전 내다보는 말 */
const BOTTLENECK: Record<Bottleneck, { name: string; text: string; plan: string }> = {
  demand: {
    name: '손님 수',
    text: '찾아온 손님은 모두 맞이했어요. 더 벌려면 홍보와 신뢰도로 손님을 늘려야 해요.',
    plan: '찾아오는 손님은 모두 받을 수 있어요. 더 벌려면 홍보와 신뢰도로 손님을 늘려야 해요.',
  },
  seats: {
    name: '좌석',
    text: '자리가 모자라 손님이 돌아갔어요. 테이블을 더 놓거나 매장을 넓혀 보세요.',
    plan: '자리가 모자라 손님이 돌아갈 거예요. 테이블을 더 놓거나 매장을 넓혀 보세요.',
  },
  make: {
    name: '제조',
    text: '만드는 속도가 주문을 못 따라갔어요. 직원·로봇 바리스타를 늘리거나 머신 동선을 줄여 보세요.',
    plan: '만드는 속도가 주문을 못 따라가요. 직원·로봇 바리스타를 늘리거나 머신 동선을 줄여 보세요.',
  },
  serve: {
    name: '서빙',
    text: '서빙이 밀렸어요. 직원·키오스크를 늘리거나 카운터와 테이블 사이 동선을 줄여 보세요.',
    plan: '서빙이 밀릴 거예요. 직원·키오스크를 늘리거나, 카운터에서 직접 서빙을 도와 보세요.',
  },
  blocked: {
    name: '입구',
    text: '문 앞이 막혀 손님이 들어오지 못했어요. 가구 배치를 고쳐 주세요.',
    plan: '문 앞이 막혀 손님이 들어올 수 없어요. 가구 배치를 고쳐 주세요.',
  },
}

// ───────── 대표 자리 ─────────

export function DeskModal() {
  const g = useGame((s) => s.g)!
  const { act, close, settleNow, respawn } = useGame.getState()
  const [sure, setSure] = useState(false)
  const [grow, setGrow] = useState(false)
  const view = useMemo(() => {
    const mods = eventMods(g)
    const { cap, demand, tight, served } = forecastMonth(g)
    const plan = g.order.mode === 'auto' ? suggestOrder(g).order : g.order.manual
    const orderCost = INGREDIENTS.reduce((sum, i) => sum + Math.max(0, plan[i.id] ?? 0) * ingredientPrice(g, i.id, mods), 0)
    const est = previewMonth(g)
    return { cap, demand, tight, served, orderCost, est }
  }, [g])
  const fixed = fixedCosts(g)
  const lv = levelOf(g)
  const next = nextLevelOf(g)
  const top = Math.max(1, view.demand, view.cap.seatCap, view.cap.makeCap, view.cap.serveCap)
  const est = view.est
  // 넓힌 뒤의 살림: 월세가 얼마나 늘고, 지금 벌이로 감당이 되는지
  const rentUp = next ? (fixed.rent / lv.rent) * next.rent - fixed.rent : 0
  const cashAfterGrow = next ? g.cash - next.expandCost : g.cash
  const monthsAfterGrow = fixed.total + rentUp > 0 ? cashAfterGrow / (fixed.total + rentUp) : 0
  const growAdvice =
    view.tight === 'demand'
      ? '지금은 손님 수가 모자라요. 넓혀도 손님은 그대로라 월세만 늘 수 있어요. 홍보로 손님을 먼저 늘려 보세요.'
      : est.profit < rentUp
        ? '지금 버는 돈으로는 늘어나는 월세를 감당하기 빠듯해요. 넓힌 뒤 좌석·직원을 바로 늘릴 돈이 남는지 살펴보세요.'
        : monthsAfterGrow < 3
          ? '넓히고 나면 통장이 얇아져요. 석 달 치 고정비는 남겨 두는 편이 안전해요.'
          : '손님을 다 받지 못하고 있고 여유 자금도 있어요. 넓히기 좋은 때예요.'
  const growRisky = view.tight === 'demand' || est.profit < rentUp || monthsAfterGrow < 3
  const bars: { key: Bottleneck; icon: string; label: string; value: number }[] = [
    { key: 'demand', icon: '🚶', label: '찾아올 손님', value: view.demand },
    { key: 'seats', icon: '🪑', label: '좌석이 받는 손님', value: view.cap.seatCap },
    { key: 'make', icon: '☕', label: '만들 수 있는 양', value: view.cap.makeCap },
    { key: 'serve', icon: '🍽️', label: '서빙할 수 있는 양', value: view.cap.serveCap },
  ]

  return (
    <Sheet
      icon="🪑"
      title="대표 자리"
      sub={`${calendar(g.turn).label} 계획을 살펴보고, 준비가 되면 결산해요.`}
      onClose={close}
      wide
      footer={
        sure ? (
          <>
            <span className="text-sm">행동력이 {g.energy} 남았어요. 그래도 결산할까요?</span>
            <Btn tone="primary" className="ml-auto" onClick={settleNow}>
              네, 결산해요
            </Btn>
            <Btn tone="ghost" onClick={() => setSure(false)}>
              더 둘러볼게요
            </Btn>
          </>
        ) : (
          <>
            <span className="text-xs text-ink-soft">결산하면 한 달 장사가 한 번에 계산되고 다음 달로 넘어가요.</span>
            <Btn tone="primary" size="lg" className="ml-auto" onClick={() => (canStillAct(g) ? setSure(true) : settleNow())}>
              📅 이번 달 결산하기
            </Btn>
          </>
        )
      }
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Head>이번 달 예상</Head>
          <Box>
            <div className="space-y-1.5">
              {bars.map((b) => (
                <div key={b.key}>
                  <div className="flex justify-between text-xs">
                    <span className={cx(view.tight === b.key && 'font-bold text-rose')}>
                      {b.icon} {b.label}
                      {view.tight === b.key && b.key !== 'demand' && ' ← 여기서 막혀요'}
                    </span>
                    <span className="font-display">{Math.round(b.value).toLocaleString()}명</span>
                  </div>
                  <Meter value={b.value} max={top} tone={view.tight === b.key ? 'rose' : b.key === 'demand' ? 'accent' : 'leaf'} />
                </div>
              ))}
            </div>
            <div className="mt-2 text-xs">
              <b>예상 손님 {view.served.toLocaleString()}명.</b>{' '}
              <span className="text-ink-soft">
                네 가지 중 가장 작은 값만큼만 팔 수 있어요(<Term k="bottleneck" />
                ). {BOTTLENECK[view.tight].plan}
              </span>
            </div>
          </Box>
          <div
            className={cx(
              'mt-2 flex items-center justify-between rounded-2xl border-2 px-3 py-2',
              est.profit >= 0 ? 'border-leaf-deep bg-leaf/20' : 'border-rose bg-rose/10',
            )}
          >
            <div>
              <div className="text-xs font-bold text-ink-soft">
                이대로 결산하면 <Term k="profit" />
              </div>
              <div className="text-[11px] text-ink-soft">
                매출 {won(est.revenue + est.contractIncome)} · 그날그날 운에 따라 조금 달라져요
              </div>
            </div>
            <div className={cx('font-display text-2xl', est.profit >= 0 ? 'text-leaf-deep' : 'text-rose')}>약 {signed(est.profit)}</div>
          </div>
        </div>
        <div>
          <Head>이번 달 나갈 돈</Head>
          <Box>
            <Row label="월세" value={won(fixed.rent)} />
            <Row label="월급" value={won(fixed.salaries)} />
            <Row label="AI 구독료" value={won(fixed.aiFees)} />
            <Row label="대출 이자" value={won(fixed.interest)} />
            <Row label={`재료비 (${g.order.mode === 'auto' ? '알아서 주문' : '직접 정함'})`} value={won(view.orderCost)} />
            <Row label="합계" value={won(fixed.total + view.orderCost)} strong />
            <Row label="지금 현금" value={won(g.cash)} tone={g.cash < fixed.total + view.orderCost ? 'bad' : 'good'} />
          </Box>
        </div>
      </div>

      <Head>남은 행동력 ⚡{g.energy} · 이런 데 쓸 수 있어요</Head>
      <div className="flex flex-wrap gap-1.5 text-xs">
        {ENERGY_USES.map((u) => (
          <span key={u.key} className={cx(g.energy < ENERGY_COST[u.key] && 'opacity-45')}>
            <Chip>
              {u.text} · ⚡{ENERGY_COST[u.key]}
            </Chip>
          </span>
        ))}
      </div>
      <div className="mt-1 text-[11px] text-ink-soft">하는 일마다 드는 행동력이 달라요. 흐린 것은 지금 남은 행동력으로는 못 해요.</div>

      <Head>매장 넓히기</Head>
      <Box>
        {next ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-display">
                {lv.name} → {next.name}
              </div>
              <div className="text-xs text-ink-soft">
                {lv.w}×{lv.h}칸 → {next.w}×{next.h}칸 · 직원 정원 {lv.maxStaff} → {next.maxStaff}명 · 메뉴 {lv.menuSlots} → {next.menuSlots}칸 · 월세{' '}
                {won(fixed.rent)} → {won((fixed.rent / lv.rent) * next.rent)}
              </div>
            </div>
            {!grow && (
              <Btn tone="leaf" disabled={g.cash < next.expandCost} onClick={() => setGrow(true)}>
                넓히기 · {won(next.expandCost)}
              </Btn>
            )}
            {grow && (
              <div className="w-full rounded-xl bg-paper px-3 py-2">
                <Row label="현금" value={`${won(g.cash)} → ${won(cashAfterGrow)}`} tone={monthsAfterGrow < 3 ? 'bad' : undefined} />
                <Row label="매달 월세" value={`+${won(rentUp)}`} tone="bad" />
                <Row label="넓힌 뒤 버틸 수 있는 기간" value={`고정비 ${Math.max(0, Math.floor(monthsAfterGrow))}개월 치`} />
                <div className={cx('mt-1 text-xs', growRisky ? 'font-bold text-rose' : 'text-leaf-deep')}>
                  {growRisky ? '⚠️' : '👍'} {growAdvice}
                </div>
                <div className="mt-1 text-[11px] text-ink-soft">넓히고 나면 되돌릴 수 없어요.</div>
                <div className="mt-2 flex gap-2">
                  <Btn
                    tone="leaf"
                    onClick={() => {
                      if (act(expandOffice).ok) {
                        respawn()
                        close()
                      }
                    }}
                  >
                    네, 넓힐게요
                  </Btn>
                  <Btn tone="ghost" onClick={() => setGrow(false)}>
                    조금 더 생각해 볼게요
                  </Btn>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-xs text-ink-soft">이미 가장 큰 매장이에요. 🎉</div>
        )}
      </Box>
    </Sheet>
  )
}

// ───────── 결산 보고서 ─────────

function fallbackReport(g: GameState): MonthReport | null {
  const last = g.history[g.history.length - 1]
  if (!last) return null
  return { ...last, trustDelta: 0, regularsDelta: 0, sales: [], purchased: {}, wasted: {}, notes: [], newBadges: [], golden: false }
}

/** 보고서 줄이 하나씩 나타나는 간격과, 이익 숫자가 굴러 올라가는 시간(밀리초) */
const REVEAL_FIRST_MS = 150
const REVEAL_STEP_MS = 250
const ROLL_MS = 600

/** 움직임 줄이기를 켜 둔 사람에게는 처음부터 다 보여 줘요. */
function prefersCalm(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * 결산 보고서 연출: 들어온 돈 → 나간 돈 → 이익 순서로 보여 주고, 이익 숫자를 굴려 올려요.
 * 화면에 보여 주는 순서만 바꿀 뿐, 결산 계산·저장과는 상관없어요.
 * 아무 곳이나 누르거나 아무 키나 치면 바로 끝 장면으로 넘어가요.
 */
function useSettleReveal(profit: number, waiting: boolean) {
  const [skipped, setSkipped] = useState(prefersCalm)
  const [stage, setStage] = useState(0)
  const [rolled, setRolled] = useState(0)
  const shown = skipped ? 3 : stage
  const roll = skipped ? 1 : rolled
  const done = shown >= 3 && roll >= 1

  // 문 닫는 막이 걷히면 한 줄씩 차례로 꺼내요.
  useEffect(() => {
    if (waiting || skipped || stage >= 3) return
    const t = setTimeout(() => setStage((s) => s + 1), stage === 0 ? REVEAL_FIRST_MS : REVEAL_STEP_MS)
    return () => clearTimeout(t)
  }, [waiting, skipped, stage])

  // 이익이 나타나면 숫자를 0부터 굴려 올려요(처음엔 빠르게, 끝에서 천천히).
  useEffect(() => {
    if (skipped || stage < 3) return
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ROLL_MS)
      setRolled(p)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [skipped, stage])

  // 흑자·적자 소리는 창이 열릴 때가 아니라 이익 숫자가 보일 때 한 번만 울려요.
  const rang = useRef(false)
  const profitUp = profit >= 0
  useEffect(() => {
    if (waiting || shown < 3 || rang.current) return
    rang.current = true
    sfx(profitUp ? 'profit' : 'loss')
  }, [waiting, shown, profitUp])

  // 건너뛰기: 연출 중에 누른 클릭은 건너뛰기에만 쓰고, 아래 단추(다음 달로)까지 눌리지 않게 막아요.
  const doneRef = useRef(done)
  useEffect(() => {
    doneRef.current = done
  }, [done])
  useEffect(() => {
    let swallow = false
    const onDown = () => {
      swallow = !doneRef.current
      if (swallow) setSkipped(true)
    }
    const onClick = (e: MouseEvent) => {
      if (!swallow) return
      swallow = false
      e.stopPropagation()
      e.preventDefault()
    }
    const onKey = (e: KeyboardEvent) => {
      if (doneRef.current) return
      e.stopPropagation()
      e.preventDefault()
      setSkipped(true)
    }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('click', onClick, true)
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [])

  // 처음엔 빠르게, 끝에서 천천히 멈추는 곡선
  const eased = 1 - (1 - roll) ** 3
  return { shown, eased, done }
}

/** 단계가 되면 살짝 떠오르며 나타나는 묶음 */
function reveal(on: boolean): string {
  return cx('transition duration-300 motion-reduce:transition-none', on ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0')
}

export function ReportModal() {
  const g = useGame((s) => s.g)!
  const stored = useGame((s) => s.report)
  const nextMonth = useGame((s) => s.nextMonth)
  const r = stored ?? fallbackReport(g)
  if (!r) {
    return (
      <Sheet icon="📅" title="결산" footer={<Btn tone="primary" className="ml-auto" onClick={nextMonth}>다음 달로 →</Btn>}>
        <Box>결산이 끝났어요.</Box>
      </Sheet>
    )
  }
  return <ReportSheet g={g} r={r} />
}

function ReportSheet({ g, r }: { g: GameState; r: MonthReport }) {
  const nextMonth = useGame((s) => s.nextMonth)
  // '가게 문을 닫는 중' 막이 덮여 있는 동안에는 보고서를 꺼내지 않아요.
  const closing = useGame((s) => s.fade === 'closing')
  const { shown, eased } = useSettleReveal(r.profit, closing)
  if (closing) return null
  const lost = Math.max(0, r.demand - r.served)
  const wasted = Object.entries(r.wasted).filter(([, qty]) => qty > 0)
  const sales = [...r.sales].sort((a, b) => b.sold - a.sold)
  const last = g.turn + 1 >= TOTAL_TURNS && !g.finalSeen
  return (
    <Sheet
      icon="📅"
      title={`${calendar(r.turn).label} 결산`}
      sub={shown < 3 ? '장부를 한 줄씩 맞춰 보고 있어요…' : r.profit >= 0 ? '이번 달은 흑자예요!' : '이번 달은 적자예요. 어디서 샜는지 살펴봐요.'}
      wide
      footer={
        <>
          {r.cashAfter < 0 && <span className="text-sm font-bold text-rose">현금이 바닥났어요!</span>}
          <Btn tone="primary" size="lg" className="ml-auto" onClick={nextMonth}>
            {r.cashAfter < 0 ? '대책 세우기 →' : last ? '5년 성적표 보기 →' : '다음 달로 →'}
          </Btn>
        </>
      }
    >
      {/* 이익은 들어온 돈·나간 돈을 다 보여 준 다음에 굴러 올라가며 나타나요. */}
      <div
        className={cx('mb-2 rounded-2xl border-2 px-4 py-3 text-center', r.profit >= 0 ? 'border-leaf-deep bg-leaf/20' : 'border-rose bg-rose/10', reveal(shown >= 3))}
      >
        <div className="text-xs font-bold text-ink-soft">
          이번 달 <Term k="profit" />
        </div>
        <div className={cx('font-display text-4xl tabular-nums', r.profit >= 0 ? 'text-leaf-deep' : 'text-rose')}>
          {(r.profit >= 0 ? '+' : '-') + won(Math.abs(r.profit) * eased)}
        </div>
        <div className="text-xs text-ink-soft">남은 현금 {won(r.cashAfter)}</div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Box>
          <div className={reveal(shown >= 1)}>
            <div className="mb-1 font-display">들어온 돈</div>
            <Row label={<Term k="revenue">손님 매출</Term>} value={`+${won(r.revenue)}`} tone="good" />
            {r.contractIncome > 0 && <Row label="납품 수입" value={`+${won(r.contractIncome)}`} tone="good" />}
          </div>
          <div className={reveal(shown >= 2)}>
            <div className="mb-1 mt-2 font-display">나간 돈</div>
            <Row label="재료비" value={`−${won(r.ingredientCost)}`} />
            <Row label="월세" value={`−${won(r.rent)}`} />
            <Row label="월급" value={`−${won(r.salaries)}`} />
            {r.aiFees > 0 && <Row label="AI 구독료" value={`−${won(r.aiFees)}`} />}
            {r.interest > 0 && <Row label="대출 이자" value={`−${won(r.interest)}`} />}
            {r.penalties > 0 && <Row label="위약금" value={`−${won(r.penalties)}`} tone="bad" />}
            {r.wasteValue >= 1 && (
              <div className="mt-1 text-xs text-rose">
                🗑️ 재료비 중 {won(r.wasteValue)}어치는 남아서 버렸어요(<Term k="waste" />)
                {wasted.length > 0 && `: ${wasted.map(([id, qty]) => `${ingredientById[id]?.name ?? id} ${Math.round(qty)}`).join(', ')}`}
              </div>
            )}
          </div>
        </Box>
        <Box className={reveal(shown >= 2)}>
          <div className="mb-1 font-display">손님</div>
          <Row label="찾아온 손님" value={`${r.demand.toLocaleString()}명`} />
          <Row label="맞이한 손님" value={`${r.served.toLocaleString()}명`} strong />
          {lost > 0 && <Row label="돌아간 손님" value={`${lost.toLocaleString()}명`} tone="bad" />}
          <div className="mt-1 rounded-xl bg-paper px-2 py-1.5 text-xs">
            <b>
              <Term k="bottleneck">막힌 곳</Term>: {BOTTLENECK[r.bottleneck].name}
            </b>
            <div className="text-ink-soft">{BOTTLENECK[r.bottleneck].text}</div>
          </div>
          <Row
            label={<Term k="trust" />}
            value={`${Math.round(r.trust)} (${r.trustDelta >= 0 ? '+' : ''}${Math.round(r.trustDelta * 10) / 10})`}
            tone={r.trustDelta < 0 ? 'bad' : 'good'}
          />
          <Row
            label={<Term k="regulars" />}
            value={`${r.regulars}명 (${r.regularsDelta >= 0 ? '+' : ''}${r.regularsDelta})`}
            tone={r.regularsDelta < 0 ? 'bad' : 'good'}
          />
          <Row label={<Term k="automation">자동화 비율</Term>} value={pct(r.automation)} />
          {r.golden && <div className="mt-1 text-xs font-bold text-leaf-deep">✨ 사람과 AI의 황금비율! 판매가·신뢰도 보너스를 받았어요.</div>}
        </Box>
      </div>

      <div className={reveal(shown >= 3)}>
        {sales.length > 0 && (
          <>
            <Head>많이 팔린 메뉴</Head>
            <div className="flex flex-wrap gap-1.5">
              {sales.map((s) => {
                const menu = menuById[s.menuId]
                const short = s.wanted - s.sold
                return (
                  <div key={s.menuId} className="rounded-xl border-2 border-line bg-paper px-2.5 py-1 text-xs">
                    <span className="font-display text-sm">
                      {menu.emoji} {menu.name}
                    </span>{' '}
                    {s.sold.toLocaleString()}개
                    {short > s.wanted * 0.05 && <span className="ml-1 font-bold text-rose">품절 {Math.round(short).toLocaleString()}개</span>}
                  </div>
                )
              })}
            </div>
          </>
        )}

        {(r.notes.length > 0 || r.newBadges.length > 0) && (
          <>
            <Head>이번 달 있었던 일</Head>
            <Box>
              {r.newBadges.map((id) => (
                <div key={id} className="font-display text-leaf-deep">
                  {badgeById[id]?.emoji} 뱃지 획득! {badgeById[id]?.name}
                </div>
              ))}
              {r.notes.map((n) => (
                <div key={n} className="text-xs">
                  · {n}
                </div>
              ))}
            </Box>
          </>
        )}
      </div>
    </Sheet>
  )
}

// ───────── 긴급 구제 ─────────

export function RescueModal() {
  const g = useGame((s) => s.g)!
  const rescue = useGame((s) => s.rescue)
  const amount = rescueAmount(g)
  const equity = rescueEquity(g)
  const diff = difficultyOf(g)
  const after = Math.round(g.equity.founder * (1 - equity / 100) * 10) / 10
  const left = diff.rescueLimit === null ? null : diff.rescueLimit - g.stats.rescuesUsed
  return (
    <Sheet
      icon="🚨"
      title="현금이 바닥났어요"
      sub={`지금 현금 ${won(g.cash)} · 가게를 계속 열려면 ${won(amount)}이 필요해요.`}
      wide
    >
      <div className="mb-2 text-sm">
        괜찮아요, 진짜 사장님들도 겪는 일이에요. 두 가지 방법 중 하나를 골라요.
        {left !== null && <b className="ml-1 text-rose">({diff.name}: 긴급 구제 {left}번 남음)</b>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Box>
          <div className="font-display text-lg">🏦 긴급 대출</div>
          <Row label="받는 돈" value={`+${won(amount)}`} tone="good" />
          <Row label={<Term k="interest">매달 이자</Term>} value={`+${won(amount * loanRateOf(g))}`} tone="bad" />
          <Row label="내 지분" value={`${g.equity.founder}% 그대로`} />
          <div className="mt-1 text-xs text-ink-soft">회사는 온전히 내 것으로 남아요. 대신 다 갚을 때까지 이자가 고정비에 더해져요.</div>
          <Btn tone="primary" className="mt-2 w-full" onClick={() => rescue('loan')}>
            대출받기
          </Btn>
        </Box>
        <Box>
          <div className="font-display text-lg">🦉 긴급 투자</div>
          <Row label="받는 돈" value={`+${won(amount)}`} tone="good" />
          <Row label="매달 이자" value="없음" />
          <Row label="내 지분" value={`${g.equity.founder}% → ${after}%`} tone="bad" />
          <div className="mt-1 text-xs text-ink-soft">
            갚을 필요가 없지만 지분 {equity}%를 내줘요(<Term k="dilution" />
            ). 급할 때 받는 투자는 조건이 나빠요.
          </div>
          <Btn tone="leaf" className="mt-2 w-full" onClick={() => rescue('invest')}>
            투자받기
          </Btn>
        </Box>
      </div>
    </Sheet>
  )
}

// ───────── 성적표 (5년 완주 · 폐업) ─────────

const GRADE_TONE = { S: 'text-accent-deep', A: 'text-leaf-deep', B: 'text-ink', C: 'text-ink-soft' }

export function EndModal() {
  const g = useGame((s) => s.g)!
  const { endless, toTitle, eraseSave } = useGame.getState()
  const f = useMemo(() => finalReport(g), [g])
  const bankrupt = g.phase === 'bankrupt'
  return (
    <Sheet
      icon={bankrupt ? '🍂' : '🎓'}
      title={bankrupt ? `${g.companyName}, 문을 닫았어요` : `${g.companyName} 5년 성적표`}
      sub={bankrupt ? `${f.months}개월 동안 운영했어요. 실패도 훌륭한 경험이에요.` : '5년을 버텨 냈어요. 정말 대단해요!'}
      wide
      footer={
        bankrupt ? (
          <Btn tone="primary" size="lg" className="ml-auto" onClick={eraseSave}>
            새로 시작하기
          </Btn>
        ) : (
          <>
            <Btn onClick={toTitle}>처음 화면으로</Btn>
            <Btn tone="primary" size="lg" className="ml-auto" onClick={endless}>
              계속 운영하기 →
            </Btn>
          </>
        )
      }
    >
      <div className="mb-2 flex items-center gap-4 rounded-2xl border-2 border-line bg-cream px-4 py-3">
        <div className={cx('font-display text-7xl leading-none', GRADE_TONE[f.grade])}>{f.grade}</div>
        <div className="min-w-0">
          <div className="text-xs font-bold text-ink-soft">나는 어떤 사장님?</div>
          <div className="font-display text-2xl leading-tight">{f.title}</div>
          <div className="text-xs text-ink-soft">
            {f.score}점 · {difficultyOf(g).emoji} {difficultyOf(g).name} · 평균 자동화 {pct(f.avgAutomation)}
          </div>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Box>
          <div className="mb-1 font-display">점수</div>
          {f.breakdown.map((b) => (
            <Row key={b.label} label={b.label} value={`+${b.points}`} />
          ))}
          <Row label="합계" value={`${f.score}점`} strong />
        </Box>
        <Box>
          <div className="mb-1 font-display">회사 기록</div>
          <Row label={<Term k="valuation" />} value={won(f.valuation)} />
          <Row label={`내 몫 (지분 ${f.founderEquity}%)`} value={won(f.founderValue)} strong />
          <Row label="5년 동안 번 순이익" value={signed(f.totalProfit)} tone={f.totalProfit >= 0 ? 'good' : 'bad'} />
          <Row label="가장 잘 번 달" value={`+${won(f.bestMonthProfit)}`} />
          <Row label="뱃지" value={`${f.badgeCount}/${f.badgeTotal}개`} />
        </Box>
      </div>
      {g.badges.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {g.badges.map((b) => (
            <Chip key={b.id} tone="leaf">
              {badgeById[b.id]?.emoji} {badgeById[b.id]?.name}
            </Chip>
          ))}
        </div>
      )}
    </Sheet>
  )
}

// ───────── 마을 소식 ─────────

export function EventModal({ id }: { id: string }) {
  const act = useGame((s) => s.act)
  const def = eventById[id]
  const dismiss = () =>
    act((g) => {
      g.announce = null
      return { ok: true }
    }, true)
  if (!def) return null
  const fx = def.effects
  const names = (map?: Record<string, number>, pick?: (id: string) => string | undefined) =>
    Object.entries(map ?? {}).map(([key, mult]) => `${pick?.(key) ?? key} ${mult >= 1 ? '+' : '−'}${Math.round(Math.abs(mult - 1) * 100)}%`)
  const lines = [
    fx.demandMult ? `손님 수 ${fx.demandMult >= 1 ? '+' : '−'}${Math.round(Math.abs(fx.demandMult - 1) * 100)}%` : null,
    ...names(fx.ingredientPriceMult, (k) => (ingredientById[k] ? `${ingredientById[k].name} 값` : undefined)),
    ...names(fx.menuAppealMult, (k) => (menuById[k] ? `${menuById[k].name} 인기` : undefined)),
    fx.rentMult ? `월세 ${fx.rentMult >= 1 ? '+' : '−'}${Math.round(Math.abs(fx.rentMult - 1) * 100)}% (계속)` : null,
    fx.cashDelta ? `현금 ${signed(fx.cashDelta)}` : null,
    fx.trustDelta ? `신뢰도 ${fx.trustDelta > 0 ? '+' : ''}${fx.trustDelta}` : null,
    fx.awarenessDelta ? `인지도 ${fx.awarenessDelta > 0 ? '+' : ''}${fx.awarenessDelta}` : null,
  ].filter((x): x is string => !!x)
  return (
    <Sheet
      icon="📰"
      title="마을 소식"
      footer={
        <Btn tone="primary" className="ml-auto" onClick={dismiss}>
          알겠어요
        </Btn>
      }
    >
      <div className={cx('rounded-2xl border-2 px-4 py-4 text-center', def.tone === 'bad' ? 'border-rose bg-rose/10' : 'border-leaf-deep bg-leaf/20')}>
        <div className="text-5xl">{def.emoji}</div>
        <div className="mt-1 font-display text-2xl">{def.name}</div>
        <div className="mt-1 text-sm">{def.desc}</div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Chip tone={def.tone === 'bad' ? 'rose' : 'leaf'}>{def.duration}개월 동안</Chip>
        {lines.map((l) => (
          <Chip key={l}>{l}</Chip>
        ))}
      </div>
      <div className="mt-2 text-xs text-ink-soft">
        {def.tone === 'bad'
          ? '발주·메뉴·홍보를 이 소식에 맞게 바꿔 보세요. 위기를 흑자로 넘기면 뱃지를 받아요.'
          : '좋은 기회예요! 발주와 메뉴를 이 소식에 맞게 준비해 보세요.'}
      </div>
    </Sheet>
  )
}
