// 가구 배치 모드의 옆 패널: 동선 효율을 바로 보여 주고, 가구를 사고팔고 돌립니다.
import { useMemo } from 'react'
import { Btn, Chip, cx, Panel } from '../components/kit'
import { FURNITURE, furnitureById } from '../data'
import { levelOf } from '../engine/sim/economy'
import { AMBIENCE_CAP, analyzeLayout } from '../engine/sim/layout'
import { pct, won } from './fmt'
import { heldValid, previewLayout, useGame } from './store'

function Delta({ now, base, percent }: { now: number; base: number; percent?: boolean }) {
  const d = now - base
  if (Math.abs(d) < (percent ? 0.005 : 0.5)) return null
  const text = percent ? `${d > 0 ? '+' : ''}${Math.round(d * 100)}%p` : `${d > 0 ? '+' : ''}${Math.round(d)}`
  return <span className={cx('ml-1 text-xs', d > 0 ? 'text-leaf-deep' : 'text-rose')}>{text}</span>
}

export function EditPanel() {
  const g = useGame((s) => s.g)!
  const held = useGame((s) => s.edit?.held ?? null)
  const { exitEdit, holdNew, rotateHeld, placeHeld, sellHeld, dropHeld } = useGame.getState()
  const lv = levelOf(g)
  const valid = held ? heldValid(g, held) : false
  const base = useMemo(() => analyzeLayout(lv.w, lv.h, g.furniture), [lv.w, lv.h, g.furniture])
  const preview = useMemo(
    () => (held && valid ? analyzeLayout(lv.w, lv.h, previewLayout(g, held)) : null),
    [lv.w, lv.h, g, held, valid],
  )
  const a = preview ?? base
  const heldDef = held ? furnitureById[held.defId] : null
  const lastRequired = !!(held?.uid && heldDef?.required && g.furniture.filter((f) => f.defId === held.defId).length <= 1)

  return (
    <Panel className="absolute inset-x-2 bottom-2 z-20 flex h-[46%] flex-col p-3 min-[720px]:inset-x-auto min-[720px]:bottom-3 min-[720px]:left-3 min-[720px]:top-24 min-[720px]:h-auto min-[720px]:w-[280px]">
      <div className="flex items-center justify-between">
        <div className="font-display text-lg">🪑 가구 배치</div>
        <Btn size="sm" tone="leaf" onClick={exitEdit}>
          완료
        </Btn>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-1.5 text-sm">
        <div className="rounded-xl bg-cream px-2 py-1.5">
          <div className="text-[10px] font-bold text-ink-soft">🟢 서빙 효율</div>
          <span className="font-display text-base">{pct(a.serveEff)}</span>
          <Delta now={a.serveEff} base={base.serveEff} percent />
          {a.serveBoost > 0 && <span className="ml-1 text-xs text-ink-soft">설비 +{Math.round(a.serveBoost * 100)}%</span>}
        </div>
        <div className="rounded-xl bg-cream px-2 py-1.5">
          <div className="text-[10px] font-bold text-ink-soft">🔵 제조 효율</div>
          <span className="font-display text-base">{pct(a.makeEff)}</span>
          <Delta now={a.makeEff} base={base.makeEff} percent />
          {a.makeBoost > 0 && <span className="ml-1 text-xs text-ink-soft">설비 +{Math.round(a.makeBoost * 100)}%</span>}
        </div>
        <div className="rounded-xl bg-cream px-2 py-1.5">
          <div className="text-[10px] font-bold text-ink-soft">좌석</div>
          <span className="font-display text-base">{a.seats}석</span>
          <Delta now={a.seats} base={base.seats} />
          {a.totalSeats > a.seats && <span className="ml-1 text-xs text-rose">막힘 {a.totalSeats - a.seats}</span>}
        </div>
        <div className="rounded-xl bg-cream px-2 py-1.5">
          <div className="text-[10px] font-bold text-ink-soft">분위기</div>
          <span className="font-display text-base">{Math.round(a.ambience)}</span>
          <Delta now={a.ambience} base={base.ambience} />
          <span className="ml-1 text-xs text-ink-soft">값 +{Math.round(a.priceBonus * 100)}%</span>
        </div>
      </div>
      {a.roomScale > 1.05 && a.ambience < AMBIENCE_CAP - 0.5 && (
        <div className="mt-1 text-[11px] text-ink-soft">매장이 넓어져서 같은 장식으로는 분위기가 덜 살아요. 여러 가지로 골고루 꾸며 보세요.</div>
      )}
      {a.warnings.length > 0 && (
        <div className="mt-1.5 space-y-0.5 rounded-xl border-2 border-rose/50 bg-rose/10 px-2 py-1.5 text-xs text-rose">
          {a.warnings.map((w) => (
            <div key={w}>⚠️ {w}</div>
          ))}
        </div>
      )}

      {held && heldDef ? (
        <div className="mt-2 rounded-2xl border-2 border-accent-deep bg-accent/15 p-2.5">
          <div className="flex items-center justify-between">
            <span className="font-display">{heldDef.name}</span>
            {held.uid ? <Chip>옮기는 중</Chip> : <Chip tone="accent">{won(heldDef.price)}</Chip>}
          </div>
          <div className="mt-0.5 text-xs text-ink-soft">
            {valid ? '바닥을 눌러 자리를 정하고 놓아요.' : '여기에는 놓을 수 없어요. 빈 칸으로 옮겨 주세요.'}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <Btn size="sm" tone="primary" disabled={!valid} onClick={placeHeld}>
              ✔ 놓기
            </Btn>
            <Btn size="sm" onClick={rotateHeld}>
              ↻ 돌리기 (R)
            </Btn>
            {held.uid && (
              <Btn size="sm" disabled={lastRequired} onClick={sellHeld}>
                팔기 +{won(Math.floor(heldDef.price / 2))}
              </Btn>
            )}
            <Btn size="sm" tone="ghost" onClick={dropHeld}>
              취소
            </Btn>
          </div>
        </div>
      ) : (
        <div className="mt-2 rounded-xl bg-cream px-2 py-1.5 text-xs text-ink-soft">
          가구를 누르면 들어서 옮길 수 있어요. 점선은 동선이에요: 🟡 손님 · 🔵 제조 · 🟢 서빙. 짧을수록 효율이 올라요.
        </div>
      )}

      <div className="mt-2 text-[11px] font-bold text-ink-soft">가구 들이기 · 현금 {won(g.cash)}</div>
      <div className="soft-scroll mt-1 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {FURNITURE.filter((def) => def.price > 0)
          .sort((x, y) => (x.minLevel ?? 0) - (y.minLevel ?? 0) || x.price - y.price)
          .map((def) => (
            <button
              key={def.id}
              type="button"
              disabled={g.cash < def.price || (def.minLevel ?? 0) > g.officeLevel}
              onClick={() => holdNew(def.id)}
              className={cx(
                'flex w-full cursor-pointer items-center gap-2 rounded-xl border-2 px-2 py-1.5 text-left disabled:cursor-not-allowed disabled:opacity-45',
                held && !held.uid && held.defId === def.id ? 'border-accent-deep bg-accent/15' : 'border-line bg-paper',
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm leading-tight">
                  {def.name}
                  <span className="ml-1 text-[10px] text-ink-soft">
                    {def.w}×{def.h}칸
                  </span>
                </span>
                <span className="block truncate text-[11px] text-ink-soft">{def.desc}</span>
              </span>
              <span className="shrink-0 text-right font-display text-sm">
                {won(def.price)}
                {(def.minLevel ?? 0) > g.officeLevel && <span className="block text-[10px] text-ink-soft">🔒 더 넓은 매장에서</span>}
              </span>
            </button>
          ))}
      </div>
    </Panel>
  )
}
