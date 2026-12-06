// 운영 창: 발주 · 메뉴 · AI 도구 · 재무 · 은행 · 게시판 · 뱃지 · 설정
import { useMemo, useState } from 'react'
import { Btn, Chip, cx } from '../../components/kit'
import { AI_TOOLS, BADGES_SORTED, eventById, INGREDIENTS, MENUS, menuById } from '../../data'
import { buyAiTool, borrow, cancelAiTool, promote, repay, setManualOrder, setOrderMode, toggleMenu } from '../../engine/sim/actions'
import {
  aiLimit,
  calendar,
  capacity,
  creditLeft,
  difficultyOf,
  eventMods,
  fixedCosts,
  GOLDEN,
  ingredientPrice,
  layoutOf,
  levelOf,
  loanRateOf,
  runway,
  seasonOf,
  suggestOrder,
} from '../../engine/sim/economy'
import { ENERGY_COST, PROMO_COST } from '../../engine/sim/energy'
import type { GameState } from '../../engine/types'
import { perksOf, perkText } from '../../engine/sim/perks'
import { pct, price, signed, won } from '../fmt'
import { setSound, soundOn } from '../sfx'
import { useGame } from '../store'
import { Box, Head, Meter, Row, Sheet, Term } from '../ui'

const useG = () => useGame((s) => s.g)!
const close = () => useGame.getState().close()
const act = (fn: (g: GameState) => ReturnType<typeof promote>, quiet = false) => useGame.getState().act(fn, quiet)

// ───────── 발주 ─────────

/** 창고 정리: 재료 짝 잇기 미니게임으로 월말에 버려질 신선 재료를 살려요. */
function TidyCard() {
  const g = useG()
  const last = g.history[g.history.length - 1]
  const lastWaste = last ? Math.round(last.wasteValue) : 0
  const kept = g.month.tidy
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border-2 border-line bg-cream px-3 py-2">
      <span className="text-2xl">🧹</span>
      <div className="min-w-0 flex-1">
        <div className="font-display">창고 정리</div>
        <div className="text-xs text-ink-soft">
          {kept
            ? `정리 끝! 이번 달에 남는 신선 재료 ${Math.round(kept * 100)}%를 다음 달로 살려요.`
            : lastWaste > 0
              ? `지난달에 신선 재료 ${won(lastWaste)}어치를 버렸어요. 정리하면 일부를 살릴 수 있어요.`
              : '재료 짝 잇기로 창고를 정리하면, 월말에 버려질 신선 재료 일부를 살려요.'}
        </div>
      </div>
      {!kept && (
        <>
          <Chip tone="accent">행동력 {ENERGY_COST.tidy}</Chip>
          <Btn size="sm" tone="primary" onClick={() => useGame.getState().play('tidy')}>
            정리하기
          </Btn>
        </>
      )}
    </div>
  )
}

export function OrderModal({ from }: { from?: 'market' }) {
  const g = useG()
  const plan = useMemo(() => suggestOrder(g), [g])
  const mods = useMemo(() => eventMods(g), [g])
  const manual = g.order.mode === 'manual'
  const qtyOf = (id: string) => (manual ? (g.order.manual[id] ?? 0) : (plan.order[id] ?? 0))
  const cost = INGREDIENTS.reduce((sum, i) => sum + qtyOf(i.id) * ingredientPrice(g, i.id, mods), 0)
  const set = (id: string, qty: number) => act((s) => setManualOrder(s, id, qty), true)

  return (
    <Sheet
      icon={from === 'market' ? '🧺' : '📦'}
      title={from === 'market' ? '도매시장' : '재료 발주'}
      sub="결산할 때 이만큼 사 와요. 🧊 표시 재료는 월말에 남으면 버려져요."
      onClose={close}
      wide
      footer={
        <>
          <span className="text-sm text-ink-soft">이번 달 재료비 예상</span>
          <span className="font-display text-lg">{won(cost)}</span>
          <span className="ml-auto text-xs text-ink-soft">현금 {won(g.cash)}</span>
        </>
      }
    >
      <TidyCard />
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => act((s) => setOrderMode(s, 'auto'), true)}
          className={cx('flex-1 cursor-pointer rounded-xl border-2 px-3 py-2 text-left', !manual ? 'border-ink bg-cream' : 'border-line bg-paper')}
        >
          <div className="font-display">알아서 주문</div>
          <div className="text-xs text-ink-soft">
            {plan.basis === 'ai' ? 'AI 발주 예측이 이번 달 손님 수에 딱 맞춰요.' : '지난달 손님 수를 보고 넉넉하게 시켜요.'}
          </div>
        </button>
        <button
          type="button"
          onClick={() => act((s) => setOrderMode(s, 'manual', plan.order), true)}
          className={cx('flex-1 cursor-pointer rounded-xl border-2 px-3 py-2 text-left', manual ? 'border-ink bg-cream' : 'border-line bg-paper')}
        >
          <div className="font-display">직접 정하기</div>
          <div className="text-xs text-ink-soft">추천 수량에서 시작해 내가 고쳐요.</div>
        </button>
      </div>

      <Head>예상 손님 {plan.expectedCustomers.toLocaleString()}명 기준</Head>
      <div className="space-y-1.5">
        {INGREDIENTS.map((ing) => {
          const unit = ingredientPrice(g, ing.id, mods)
          const ratio = unit / ing.unitPrice
          const users = g.activeMenus.map((id) => menuById[id]).filter((m) => m && m.recipe[ing.id])
          const qty = qtyOf(ing.id)
          return (
            <div key={ing.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border-2 border-line bg-paper px-3 py-2">
              <div className="min-w-[9rem] flex-1">
                <div className="font-display">
                  {ing.emoji} {ing.name} {ing.perishable && <span title="신선 재료">🧊</span>}
                </div>
                <div className="text-xs text-ink-soft">
                  1개 {price(unit)}
                  {ratio > 1.04 && <span className="ml-1 font-bold text-rose">▲ {Math.round((ratio - 1) * 100)}%</span>}
                  {ratio < 0.96 && <span className="ml-1 font-bold text-leaf-deep">▼ {Math.round((1 - ratio) * 100)}%</span>}
                  <span className="ml-1.5">{users.length > 0 ? users.map((m) => m.emoji).join('') : '쓰는 메뉴 없음'}</span>
                </div>
              </div>
              <div className="text-center text-xs text-ink-soft">
                창고
                <div className="font-display text-sm text-ink">{Math.round(g.stock[ing.id] ?? 0)}</div>
              </div>
              <div className="text-center text-xs text-ink-soft">
                필요
                <div className="font-display text-sm text-ink">{Math.ceil(plan.needs[ing.id] ?? 0)}</div>
              </div>
              {manual ? (
                <div className="flex items-center gap-1">
                  <Btn size="sm" onClick={() => set(ing.id, qty - 50)}>
                    −50
                  </Btn>
                  <Btn size="sm" onClick={() => set(ing.id, qty - 10)}>
                    −10
                  </Btn>
                  <span className="w-12 text-center font-display text-base">{qty}</span>
                  <Btn size="sm" onClick={() => set(ing.id, qty + 10)}>
                    +10
                  </Btn>
                  <Btn size="sm" onClick={() => set(ing.id, qty + 50)}>
                    +50
                  </Btn>
                </div>
              ) : (
                <div className="w-20 text-center text-xs text-ink-soft">
                  주문
                  <div className="font-display text-base text-ink">{qty}</div>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {!g.aiTools.includes('forecast') && (
        <div className="mt-2 text-xs text-ink-soft">
          💡 알아서 주문은 계절이 바뀌거나 이벤트가 터지면 한 박자 늦어요. 남으면 <Term k="waste">폐기</Term>, 모자라면 품절이 생겨요.
        </div>
      )}
    </Sheet>
  )
}

// ───────── 메뉴 ─────────

export function MenuModal() {
  const g = useG()
  const lv = levelOf(g)
  const season = seasonOf(g.turn)
  const mods = eventMods(g)
  const locked = MENUS.filter((m) => !g.unlockedMenus.includes(m.id)).length
  return (
    <Sheet
      icon="📋"
      title="메뉴판"
      sub={`판매 중 ${g.activeMenus.length}/${lv.menuSlots}칸 · 매장을 넓히면 칸이 늘어요`}
      onClose={close}
      wide
    >
      <div className="grid gap-1.5 sm:grid-cols-2">
        {MENUS.filter((m) => g.unlockedMenus.includes(m.id)).map((m) => {
          const on = g.activeMenus.includes(m.id)
          const cost = Object.entries(m.recipe).reduce((sum, [id, qty]) => sum + qty * ingredientPrice(g, id, mods), 0)
          const boost = m.seasonAppeal?.[season] ?? 1
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => act((s) => toggleMenu(s, m.id), true)}
              className={cx(
                'flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 px-3 py-2 text-left',
                on ? 'border-leaf-deep bg-leaf/15' : 'border-line bg-paper opacity-75',
              )}
            >
              <span className="text-2xl">{m.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-display leading-tight">
                  {m.name}
                  {boost > 1.05 && <span className="ml-1 text-xs text-leaf-deep">제철 인기 ↑</span>}
                  {boost < 0.95 && <span className="ml-1 text-xs text-ink-soft">비수기 ↓</span>}
                </span>
                <span className="block text-xs text-ink-soft">
                  {price(m.price)} · 원가 {price(cost)} · 남는 돈 {price(m.price - cost)}
                </span>
              </span>
              <Chip tone={on ? 'leaf' : 'cream'}>{on ? '판매 중' : '쉬는 중'}</Chip>
            </button>
          )
        })}
      </div>
      <div className="mt-2 rounded-xl bg-cream px-3 py-2 text-xs text-ink-soft">
        {locked > 0
          ? `아직 개발하지 않은 메뉴가 ${locked}개 있어요. 커피 머신 앞에서 [신메뉴 연구하기]를 두 번 하면 하나가 완성돼요.`
          : '모든 메뉴를 개발했어요! 이제 연구하면 품질이 올라 판매가가 조금씩 올라요.'}
        {g.quality > 0 && ` 지금 품질 보너스: 판매가 +${Math.round(g.quality * 100)}%`}
      </div>
    </Sheet>
  )
}

// ───────── AI 도구 ─────────

export function AiModal() {
  const g = useG()
  const cap = capacity(g, layoutOf(g))
  const a = cap.automation
  const state =
    a >= GOLDEN.over
      ? { text: '기계가 너무 많아 가게가 썰렁해요. 신뢰도가 크게 떨어져요.', tone: 'rose' as const }
      : a > GOLDEN.hi
        ? { text: '효율은 좋지만 사람 냄새가 조금 부족해요.', tone: 'sun' as const }
        : a >= GOLDEN.lo
          ? { text: '황금비율이에요! 판매가와 신뢰도에 보너스가 붙어요.', tone: 'leaf' as const }
          : { text: '사람 손이 대부분이에요. 따뜻하지만 처리량이 한계에 닿기 쉬워요.', tone: 'accent' as const }
  return (
    <Sheet icon="🤖" title="AI 도구" sub="설치비는 한 번, 구독료는 매달 고정비로 나가요." onClose={close}>
      <Box>
        <div className="flex items-baseline justify-between">
          <Term k="automation">자동화 비율</Term>
          <span className="font-display text-lg">{pct(a)}</span>
        </div>
        <div className="mt-1.5">
          <Meter value={a} tone={state.tone} zone={[GOLDEN.lo, GOLDEN.hi]} />
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-ink-soft">
          <span>사람 중심</span>
          <span>황금비율 30-50%</span>
          <span>기계 중심</span>
        </div>
        <div className="mt-1.5 text-xs">{state.text}</div>
      </Box>
      <div className="mt-2 space-y-1.5">
        {AI_TOOLS.map((tool) => {
          const count = g.aiTools.filter((id) => id === tool.id).length
          const owned = count > 0
          const limit = aiLimit(g, tool.id)
          return (
            <div key={tool.id} className={cx('flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2', owned ? 'border-leaf-deep bg-leaf/15' : 'border-line bg-paper')}>
              <span className="text-2xl">{tool.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="font-display leading-tight">
                  {tool.name}
                  {limit > 1 && (
                    <span className="ml-1.5 text-xs font-bold text-ink-soft">
                      {count}/{limit}대
                    </span>
                  )}
                </div>
                <div className="text-xs text-ink-soft">{tool.desc}</div>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {tool.make > 0 && <Chip>제조 +{tool.make}</Chip>}
                  {tool.serve > 0 && <Chip>서빙 +{tool.serve}</Chip>}
                  <Chip tone="accent">
                    설치 {won(tool.install)} · 월 {won(tool.monthly)}
                  </Chip>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-stretch gap-1">
                {count < limit && (
                  <Btn size="sm" tone="primary" disabled={g.cash < tool.install} onClick={() => act((s) => buyAiTool(s, tool.id))}>
                    {owned ? '+1대' : '도입'}
                  </Btn>
                )}
                {owned && (
                  <Btn size="sm" onClick={() => act((s) => cancelAiTool(s, tool.id))}>
                    {count > 1 ? '-1대' : '해지'}
                  </Btn>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}

// ───────── 재무 ─────────

function ProfitChart({ g }: { g: GameState }) {
  const span = g.history.slice(-12)
  if (span.length === 0) return <div className="py-4 text-center text-xs text-ink-soft">첫 결산을 하면 그래프가 생겨요.</div>
  const max = Math.max(1, ...span.map((h) => Math.abs(h.profit)))
  const bw = 240 / 12
  return (
    <svg viewBox="0 0 240 92" className="w-full">
      <line x1="0" y1="40" x2="240" y2="40" stroke="#ead6b5" strokeWidth="1" />
      {span.map((h, i) => {
        const size = (Math.abs(h.profit) / max) * 36
        return (
          <g key={h.turn}>
            <rect x={i * bw + 3} y={h.profit >= 0 ? 40 - size : 40} width={bw - 6} height={Math.max(1, size)} rx="2" fill={h.profit >= 0 ? '#7fbf92' : '#e9788a'} />
            <text x={i * bw + bw / 2} y="90" textAnchor="middle" fontSize="7" fill="#927a66">
              {calendar(h.turn).month}월
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function FinanceModal() {
  const g = useG()
  const fixed = fixedCosts(g)
  const left = runway(g)
  const last = g.history[g.history.length - 1]
  const mine = Math.round((g.valuation * g.equity.founder) / 100)
  return (
    <Sheet icon="📊" title="재무" sub="밑줄 친 낱말을 누르면 뜻이 나와요." onClose={close} wide>
      <div className="grid gap-2 sm:grid-cols-2">
        <Box>
          <Row label="현금" value={won(g.cash)} strong />
          <Row label={<Term k="loan">대출</Term>} value={won(g.debt)} tone={g.debt > 0 ? 'bad' : undefined} />
          <Row label={<Term k="valuation" />} value={won(g.valuation)} />
          <Row label={<Term k="equity">내 지분</Term>} value={`${g.equity.founder}% · ${won(mine)}`} />
          <Row label={<Term k="runway" />} value={left === null ? '흑자라 걱정 없음' : `${left}개월`} tone={left !== null && left <= 3 ? 'bad' : 'good'} />
        </Box>
        <Box>
          <div className="mb-1 font-display">
            매달 나가는 <Term k="fixedCost" />
          </div>
          <Row label="월세" value={won(fixed.rent)} />
          <Row label="월급" value={won(fixed.salaries)} />
          <Row label="AI 구독료" value={won(fixed.aiFees)} />
          <Row label={<Term k="interest" />} value={won(fixed.interest)} />
          <Row label="합계" value={won(fixed.total)} strong />
        </Box>
      </div>

      <Head>
        최근 12개월 <Term k="profit" />
      </Head>
      <Box>
        <ProfitChart g={g} />
        {last && (
          <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-ink-soft">
            <span>
              지난달 <Term k="revenue" /> {won(last.revenue)}
            </span>
            <span>순이익 {signed(last.profit)}</span>
            <span>손님 {last.served.toLocaleString()}명</span>
          </div>
        )}
      </Box>

      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Head>
            <Term k="equity">지분</Term> 나눔
          </Head>
          <Box>
            <div className="flex h-4 overflow-hidden rounded-full border-2 border-line">
              <div className="bg-accent" style={{ width: `${g.equity.founder}%` }} />
              <div className="flex-1 bg-sky" />
            </div>
            <div className="mt-1 text-xs">
              <span className="font-bold text-accent-deep">나 {g.equity.founder}%</span>
              <span className="ml-2 text-ink-soft">투자자 {Math.round((100 - g.equity.founder) * 10) / 10}%</span>
            </div>
            {g.investors.length === 0 ? (
              <div className="mt-1 text-xs text-ink-soft">아직 투자받지 않았어요. 회사는 온전히 내 거예요.</div>
            ) : (
              g.investors.map((inv, i) => (
                <div key={i} className="mt-1 text-xs text-ink-soft">
                  {calendar(inv.turn).label} · {inv.name} · {won(inv.amount)} ↔ {inv.equityPercent}%
                </div>
              ))
            )}
          </Box>
        </div>
        <div>
          <Head>
            <Term k="contract" />
          </Head>
          <Box>
            {g.contracts.length === 0 ? (
              <div className="text-xs text-ink-soft">진행 중인 계약이 없어요.</div>
            ) : (
              g.contracts.map((c) => (
                <div key={c.id} className="text-xs">
                  {c.fromName} · {menuById[c.menuId].name} 월 {c.qtyPerMonth}개 · 월 {won(c.payPerMonth)} · {c.monthsLeft}개월 남음
                </div>
              ))
            )}
            <div className="mt-1.5 text-xs text-ink-soft">
              <Term k="trust" /> {Math.round(g.trust)} · <Term k="regulars" /> {g.regulars}명 · <Term k="awareness" /> {Math.round(g.awareness)}
            </div>
          </Box>
        </div>
      </div>
      <div className="mt-2 text-xs text-ink-soft">🏦 대출과 상환은 마을의 은행에서 할 수 있어요.</div>
    </Sheet>
  )
}

// ───────── 은행 ─────────

export function BankModal() {
  const g = useG()
  const rate = loanRateOf(g)
  const credit = creditLeft(g)
  const lend = [100, 300, 1000].filter((n) => n <= credit)
  const pay = [100, 500].filter((n) => n < g.debt && n <= g.cash)
  return (
    <Sheet icon="🏦" title="은행" sub="돈을 빌리면 지분은 그대로지만, 갚을 때까지 매달 이자가 나가요." onClose={close}>
      <Box>
        <Row label="지금 빌린 돈" value={won(g.debt)} strong />
        <Row label={<Term k="interest">매달 이자</Term>} value={`${won(g.debt * rate)} (월 ${(rate * 100).toFixed(1)}%)`} />
        <Row label="더 빌릴 수 있는 한도" value={won(credit)} />
        <Row label="현금" value={won(g.cash)} />
      </Box>
      <Head>빌리기</Head>
      <div className="flex flex-wrap gap-1.5">
        {lend.map((n) => (
          <Btn key={n} size="sm" onClick={() => act((s) => borrow(s, n))}>
            +{won(n)}
          </Btn>
        ))}
        {credit > 0 ? (
          <Btn size="sm" tone="primary" onClick={() => act((s) => borrow(s, credit))}>
            한도까지 {won(credit)}
          </Btn>
        ) : (
          <span className="text-xs text-ink-soft">한도를 다 썼어요. 기업가치가 오르면 한도도 늘어요.</span>
        )}
      </div>
      <Head>갚기</Head>
      <div className="flex flex-wrap gap-1.5">
        {pay.map((n) => (
          <Btn key={n} size="sm" onClick={() => act((s) => repay(s, n))}>
            −{won(n)}
          </Btn>
        ))}
        {g.debt > 0 ? (
          <Btn size="sm" tone="leaf" disabled={g.cash < 1} onClick={() => act((s) => repay(s, s.debt))}>
            갚을 수 있는 만큼 갚기
          </Btn>
        ) : (
          <span className="text-xs text-ink-soft">갚을 돈이 없어요. 깔끔해요!</span>
        )}
      </div>
      <div className="mt-3 rounded-xl bg-cream px-3 py-2 text-xs text-ink-soft">
        💡 <b>대출</b>은 이자를 내는 대신 회사를 온전히 지켜요. <b>투자</b>는 이자가 없지만 <Term k="dilution">지분을 나눠</Term> 줘야 해요. 가게에 찾아오는
        투자자(💼)의 조건과 비교해 보세요.
      </div>
    </Sheet>
  )
}

// ───────── 광장 게시판 ─────────

export function BoardModal() {
  const g = useG()
  return (
    <Sheet icon="📌" title="마을 게시판" sub="마을 소식을 보고 우리 가게를 알려요." onClose={close}>
      <Box>
        <div className="flex items-baseline justify-between">
          <Term k="awareness" />
          <span className="font-display text-lg">{Math.round(g.awareness)}</span>
        </div>
        <div className="mt-1.5">
          <Meter value={g.awareness} max={120} tone="sun" />
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Btn tone="primary" size="sm" disabled={g.energy < ENERGY_COST.promo || g.cash < PROMO_COST} onClick={() => useGame.getState().play('promo')}>
            전단지 붙이기
          </Btn>
          <Chip tone="accent">행동력 {ENERGY_COST.promo}</Chip>
          <Chip>홍보비 {PROMO_COST}만</Chip>
          <Chip tone="leaf">퀴즈</Chip>
        </div>
        <div className="mt-1 text-xs text-ink-soft">인지도가 높을수록 처음 오는 손님이 늘어요. 이미 유명할수록 오르는 폭은 줄어요.</div>
      </Box>
      <Head>이번 달 마을 소식</Head>
      {g.events.length === 0 ? (
        <Box className="text-xs text-ink-soft">조용한 달이에요. 큰 소식은 분기마다(3·6·9·12월) 찾아와요.</Box>
      ) : (
        g.events.map((e) => {
          const def = eventById[e.id]
          return (
            <Box key={e.id} className="mb-1.5">
              <div className="font-display">
                {def.emoji} {def.name} <Chip tone={def.tone === 'bad' ? 'rose' : 'leaf'}>{e.monthsLeft}개월 남음</Chip>
              </div>
              <div className="text-xs text-ink-soft">{def.desc}</div>
            </Box>
          )
        })
      )}
      <Head>우리 가게 한 줄 소개</Head>
      <Box>
        <div className="font-display">“{g.pitchLine}”</div>
        <div className="mt-1 text-xs text-ink-soft">가게 문을 열며 손님들께 건넨 약속이에요.</div>
      </Box>
    </Sheet>
  )
}

// ───────── 뱃지 수첩 ─────────

const BADGE_GROUPS = [
  { id: 'growth', icon: '🌱', name: '성장' },
  { id: 'balance', icon: '⚖️', name: '균형' },
  { id: 'challenge', icon: '🔥', name: '도전' },
] as const

export function BadgesModal() {
  const g = useG()
  const got = useMemo(() => new Map(g.badges.map((b) => [b.id, b.turn])), [g.badges])
  /** 가장 최근에 받은 뱃지를 먼저 펼쳐 보여 줍니다. */
  const latest = g.badges.at(-1)?.id ?? BADGES_SORTED[0].id
  const [picked, setPicked] = useState(latest)
  const pick = BADGES_SORTED.find((b) => b.id === picked) ?? BADGES_SORTED[0]
  const pickTurn = got.get(pick.id)
  const total = BADGES_SORTED.length

  return (
    <Sheet icon="🏅" title="뱃지 수첩" sub="뱃지마다 가게에 도움이 되는 보상이 붙어 있어요." onClose={close} wide>
      <div className="flex items-center gap-2.5">
        <div className="font-display text-lg leading-none">
          {g.badges.length}
          <span className="text-sm text-ink-soft">/{total}</span>
        </div>
        <div className="flex-1">
          <Meter value={g.badges.length} max={total} tone="sun" />
        </div>
      </div>
      {(() => {
        const now = perkText({ ...perksOf(g), cash: 0 })
        return (
          <div className="mt-2 rounded-2xl bg-leaf/15 px-3 py-2 text-xs">
            <b>🎁 지금 받는 보상</b> <span className="text-ink-soft">{now || '아직 없어요. 뱃지를 모으면 생겨요.'}</span>
          </div>
        )
      })()}

      {/* 고른 뱃지: 아래쪽 뱃지를 눌러도 보이도록 위에 붙여 둡니다. */}
      <div
        className={cx(
          'sticky top-0 z-10 mt-2.5 flex items-center gap-3 rounded-2xl border-2 p-3 text-sm',
          pickTurn !== undefined ? 'border-sun bg-[#fbecc0]' : 'border-line bg-cream',
        )}
      >
        <BadgeMedal emoji={pick.emoji} earned={pickTurn !== undefined} small={pick.small} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="font-display text-base leading-tight">{pick.name}</div>
          <div className="mt-0.5 text-xs text-ink-soft">{pickTurn !== undefined ? pick.desc : pick.hint}</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {pickTurn !== undefined ? <Chip tone="leaf">{calendar(pickTurn).label}에 받았어요</Chip> : <Chip>아직 못 받았어요</Chip>}
            {!pick.small && <Chip tone="accent">성적표 +5점</Chip>}
            {pick.perk && <Chip tone={pickTurn !== undefined ? 'leaf' : 'cream'}>🎁 {perkText(pick.perk)}</Chip>}
          </div>
        </div>
      </div>

      {BADGE_GROUPS.map((group) => {
        const list = BADGES_SORTED.filter((b) => b.group === group.id)
        return (
          <div key={group.id}>
            <Head>
              {group.icon} {group.name} {list.filter((b) => got.has(b.id)).length}/{list.length}
            </Head>
            <div className="grid grid-cols-4 gap-x-1 gap-y-2 sm:grid-cols-6">
              {list.map((b) => {
                const earned = got.has(b.id)
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={b.id === pick.id}
                    aria-label={`${b.name}, ${earned ? '받은 뱃지' : '아직 못 받은 뱃지'}`}
                    onClick={() => setPicked(b.id)}
                    className={cx('flex flex-col items-center gap-1 rounded-2xl px-1 py-1.5 transition', b.id === pick.id ? 'bg-cream' : 'hover:bg-cream/60')}
                  >
                    <BadgeMedal emoji={b.emoji} earned={earned} small={b.small} />
                    <span className={cx('line-clamp-2 text-center text-[11px] leading-tight', earned ? 'font-bold' : 'text-ink-soft')}>{b.name}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </Sheet>
  )
}

/** 둥근 메달. 받은 뱃지는 노랗게, 못 받은 뱃지는 흐리게. 큰 뱃지는 테두리가 두 겹이에요. */
function BadgeMedal({ emoji, earned, small, size = 'md' }: { emoji: string; earned: boolean; small?: boolean; size?: 'md' | 'lg' }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'grid shrink-0 place-items-center rounded-full border-2 leading-none',
        size === 'lg' ? 'size-16 text-3xl' : 'size-12 text-2xl',
        earned ? 'border-sun bg-sun/35 shadow-[inset_0_-3px_0_rgba(0,0,0,0.06)]' : 'border-dashed border-line bg-paper',
        !small && (earned ? 'ring-2 ring-sun/50 ring-offset-2 ring-offset-paper' : 'ring-2 ring-line/60 ring-offset-2 ring-offset-paper'),
      )}
    >
      <span className={cx(!earned && 'opacity-60 grayscale')}>{emoji}</span>
    </span>
  )
}

// ───────── 설정·도움말 ─────────

export function SystemModal() {
  const g = useG()
  const [sure, setSure] = useState(false)
  const [sound, setSoundOn] = useState(soundOn)
  const { toTitle, eraseSave } = useGame.getState()
  return (
    <Sheet icon="⚙️" title="설정 · 도움말" sub={`${g.companyName} · ${difficultyOf(g).name}`} onClose={close}>
      <Box>
        <div className="font-display">이렇게 해요</div>
        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-ink-soft">
          <li>WASD·방향키(또는 화면 조이스틱)로 걷고, 가까이 가서 E를 눌러요.</li>
          <li>
            행동력 배터리는 하는 일마다 다르게 줄어요: 신메뉴 연구·서빙 돕기 {ENERGY_COST.develop}, 전단지 {ENERGY_COST.promo}, 커피 건네기{' '}
            {ENERGY_COST.care}, 방문자와 말하기 {ENERGY_COST.meet}. 결산하면 다시 가득 차요.
          </li>
          <li>가구 배치·발주·메뉴·AI 도구는 행동력 없이 언제든 바꿀 수 있어요.</li>
          <li>할 일을 마치면 대표 자리(책상)에 앉아 결산해요. 60개월을 버티면 성적표가 나와요.</li>
          <li>문으로 나가면 마을이에요. 은행·도매시장·광장 게시판이 있어요.</li>
        </ul>
      </Box>
      <div className="mt-2 text-xs text-ink-soft">💾 진행 상황은 이 기기 브라우저에 자동으로 저장돼요.</div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Btn
          size="sm"
          aria-pressed={sound}
          onClick={() => {
            setSound(!sound)
            setSoundOn(!sound)
          }}
        >
          {sound ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'}
        </Btn>
        <Btn size="sm" onClick={toTitle}>
          처음 화면으로
        </Btn>
        {sure ? (
          <>
            <Btn size="sm" tone="primary" onClick={eraseSave}>
              정말 지울게요
            </Btn>
            <Btn size="sm" tone="ghost" onClick={() => setSure(false)}>
              아니요
            </Btn>
          </>
        ) : (
          <Btn size="sm" onClick={() => setSure(true)}>
            저장 지우고 새로 시작
          </Btn>
        )}
      </div>
      <div className="mt-3 text-[11px] text-ink-soft">
        이 게임에는 토스팀에서 제공한 토스페이스가 적용되어 있습니다. ·{' '}
        <a className="underline" href={`${import.meta.env.BASE_URL}tossface/NOTICE.txt`} target="_blank" rel="noreferrer">
          저작권 안내
        </a>
      </div>
    </Sheet>
  )
}
