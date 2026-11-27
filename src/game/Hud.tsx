// 게임 화면 위에 얹히는 정보: 날짜·돈·행동력, 메뉴 버튼, [E] 안내, 조이스틱, 알림.
import { useEffect, useRef, useState } from 'react'
import { ApPips, Chip, cx, DockBtn, Stat } from '../components/kit'
import { eventById } from '../data'
import { TOWN_SPOTS } from '../engine/scene/Town'
import { calendar, levelOf, runway, TOTAL_TURNS } from '../engine/sim/economy'
import { won } from './fmt'
import { joy } from './input'
import { player, useGame } from './store'
import { TodoPanel } from './Todo'

function Joystick() {
  const base = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const R = 42
  const update = (e: React.PointerEvent) => {
    const box = base.current!.getBoundingClientRect()
    let dx = e.clientX - (box.left + box.width / 2)
    let dy = e.clientY - (box.top + box.height / 2)
    const len = Math.hypot(dx, dy)
    if (len > R) {
      dx = (dx / len) * R
      dy = (dy / len) * R
    }
    joy.x = dx / R
    joy.z = dy / R
    setKnob({ x: dx, y: dy })
  }
  const release = () => {
    joy.x = 0
    joy.z = 0
    setKnob({ x: 0, y: 0 })
  }
  useEffect(() => release, [])
  return (
    <div
      ref={base}
      className="absolute bottom-5 left-5 z-10 h-[120px] w-[120px] touch-none rounded-full border-2 border-line bg-paper/70 shadow-[0_4px_0_0_rgba(91,70,54,0.12)]"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        update(e)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e)
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full border-2 border-accent-deep bg-accent shadow-[0_3px_0_0_var(--color-accent-deep)]"
        style={{
          transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
        }}
      />
    </div>
  )
}

function Toasts() {
  const toasts = useGame((s) => s.toasts)
  // 창이 떠 있을 때는 창 내용을 가리지 않도록 화면 맨 위로 올립니다.
  const covered = useGame((s) => !!s.modal || (!!s.g && (s.g.phase !== 'explore' || !!s.g.announce)))
  return (
    <div
      className={cx(
        'pointer-events-none absolute inset-x-0 z-40 flex flex-col items-center gap-1.5 px-3',
        covered ? 'top-2' : 'top-[7.2rem]',
      )}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cx(
            'pop-in max-w-md rounded-2xl border-2 px-4 py-2 text-center text-sm font-semibold shadow-[0_4px_0_0_rgba(91,70,54,0.14)]',
            t.tone === 'good' && 'border-leaf-deep bg-leaf text-white',
            t.tone === 'bad' && 'border-rose bg-paper text-rose',
            t.tone === 'info' && 'border-line bg-paper text-ink',
          )}
        >
          {t.text}
        </div>
      ))}
    </div>
  )
}

/** 지금 서 있는 곳에서 가장 가까운 마을 장소 이름 */
function useNearSpot(active: boolean): string {
  const [name, setName] = useState('우리 가게')
  useEffect(() => {
    if (!active) return
    const tick = () => {
      let best = TOWN_SPOTS[0]
      for (const s of TOWN_SPOTS) if (Math.abs(s.x - player.town.x) < Math.abs(best.x - player.town.x)) best = s
      setName(best.name)
    }
    tick()
    const id = window.setInterval(tick, 400)
    return () => window.clearInterval(id)
  }, [active])
  return name
}

export function Hud() {
  const g = useGame((s) => s.g)!
  const map = useGame((s) => s.map)
  const target = useGame((s) => s.target)
  const edit = useGame((s) => s.edit)
  const modal = useGame((s) => s.modal)
  const open = useGame((s) => s.open)
  const go = useGame((s) => s.go)
  const enterEdit = useGame((s) => s.enterEdit)
  const interact = useGame((s) => s.interact)
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const near = useNearSpot(map === 'town')

  const cal = calendar(g.turn)
  const lv = levelOf(g)
  const left = runway(g)
  const waiting = g.visitors.filter((v) => !v.met).length
  const quiet = !!edit || !!modal || g.phase !== 'explore' || !!g.announce

  return (
    <>
      {/* 위에서 아래로 쌓습니다: 수치 → 지금 있는 곳 → 메뉴. 좁은 화면에서 수치가 두 줄이 되어도 서로 겹치지 않아요. */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col">
        {/* 위쪽: 날짜와 핵심 수치 */}
        <div className="flex flex-wrap items-start gap-2 p-3 pb-0">
          <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-accent-deep bg-accent px-3.5 py-2 text-white shadow-[0_4px_0_0_var(--color-accent-deep)]">
            <span className="font-display text-lg leading-none">{cal.label}</span>
            <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs font-bold">
              {cal.seasonName} · {g.turn < TOTAL_TURNS ? `${g.turn + 1}/${TOTAL_TURNS}` : '자유 모드'}
            </span>
          </div>
          <div className="pointer-events-auto contents">
            <Stat icon="💰" label="현금" value={won(g.cash)} warn={g.cash < 200} onClick={() => open({ id: 'finance' })} />
            <Stat
              icon="🛫"
              label="런웨이"
              value={left === null ? '흑자' : `${left}개월`}
              warn={left !== null && left <= 3}
              onClick={() => open({ id: 'finance' })}
            />
            <Stat icon="💛" label="신뢰도" value={Math.round(g.trust)} warn={g.trust < 35} onClick={() => open({ id: 'finance' })} />
            <Stat icon="🏢" label="기업가치" value={won(g.valuation)} onClick={() => open({ id: 'finance' })} />
          </div>
          <div className="pointer-events-auto ml-auto">
            <ApPips ap={g.ap} max={Math.max(lv.ap, g.ap)} />
          </div>
        </div>

        {/* 지금 있는 곳과 이번 달 소식 */}
        <div className={cx('flex-wrap items-center gap-1.5 px-3 pt-2.5', edit ? 'hidden' : 'flex')}>
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-paper/95 px-3 py-1 font-display text-sm shadow-[0_3px_0_0_rgba(91,70,54,0.12)]">
            <span>📍</span>
            {map === 'shop' ? (
              <>
                <span>{g.companyName}</span>
                <span className="text-xs text-ink-soft">
                  {lv.name} · {lv.w}×{lv.h}칸
                </span>
              </>
            ) : (
              <span>마을 큰길 · {near} 근처</span>
            )}
          </div>
          {g.events.map((e) => {
            const def = eventById[e.id]
            return def ? (
              <Chip key={e.id} tone={def.tone === 'bad' ? 'rose' : 'leaf'}>
                {def.emoji} {def.name} · {e.monthsLeft}개월
              </Chip>
            ) : null
          })}
          {waiting > 0 && <Chip tone="accent">🚪 기다리는 방문자 {waiting}명</Chip>}
          {g.month.helped && <Chip tone="leaf">🙋 서빙 돕는 중</Chip>}
        </div>

        {/* 오른쪽 메뉴 */}
        <div className="relative min-h-0 flex-1">
          {!edit && <TodoPanel />}
          {!edit && (
            <div className="pointer-events-auto absolute bottom-20 right-3 top-2.5 flex flex-col flex-wrap-reverse content-start gap-2">
              <DockBtn
                icon={map === 'shop' ? '🗺️' : '☕'}
                label={map === 'shop' ? '마을' : '가게'}
                onClick={() => go(map === 'shop' ? 'town' : 'shop')}
              />
              {map === 'shop' && <DockBtn icon="🪑" label="배치" onClick={enterEdit} />}
              <DockBtn icon="📦" label="발주" onClick={() => open({ id: 'order' })} />
              <DockBtn icon="📋" label="메뉴" onClick={() => open({ id: 'menu' })} />
              <DockBtn icon="🤖" label="AI 도구" onClick={() => open({ id: 'ai' })} badge={g.aiTools.length || undefined} />
              <DockBtn icon="📊" label="재무" onClick={() => open({ id: 'finance' })} />
              <DockBtn icon="🏅" label="뱃지" onClick={() => open({ id: 'badges' })} badge={g.badges.length || undefined} />
              <DockBtn icon="⚙️" label="설정" onClick={() => open({ id: 'system' })} />
            </div>
          )}
        </div>
      </div>

      {/* 아래 가운데: 지금 할 수 있는 일 */}
      {!quiet && (
        <div
          className={cx(
            'pointer-events-none absolute right-0 bottom-5 z-10 flex flex-col items-center gap-2 px-3',
            // 좁은 터치 화면에서는 왼쪽 아래 조이스틱 자리를 비워 둡니다.
            touch ? 'left-36 min-[720px]:left-0' : 'left-0',
          )}
        >
          {g.ap === 0 && (
            <button
              type="button"
              onClick={() => open({ id: 'desk' })}
              className="pointer-events-auto cursor-pointer rounded-full border-2 border-leaf-deep bg-leaf px-4 py-1.5 font-display text-sm text-white shadow-[0_3px_0_0_var(--color-leaf-deep)]"
            >
              행동력을 다 썼어요 · 결산하러 가기 →
            </button>
          )}
          {target ? (
            <button
              type="button"
              onClick={interact}
              className={cx(
                'pointer-events-auto flex items-center gap-2.5 rounded-full border-2 border-line bg-paper/95 py-2 pl-2 pr-4 shadow-[0_4px_0_0_rgba(91,70,54,0.14)]',
                target.disabled ? 'opacity-70' : 'cursor-pointer active:translate-y-[3px] active:shadow-none',
              )}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink font-display text-white">E</span>
              <span className="font-display text-base">{target.label}</span>
              {target.ap ? <Chip tone="accent">행동력 {target.ap}</Chip> : null}
              {target.note ? <Chip>{target.note}</Chip> : null}
            </button>
          ) : (
            <div className="rounded-full bg-paper/80 px-3 py-1 text-xs text-ink-soft">
              {touch ? '왼쪽 아래 동그라미를 밀어 걸어 다녀요' : 'WASD 또는 방향키로 걸어 다녀요 · 가까이 가면 E'}
            </div>
          )}
        </div>
      )}

      {touch && !quiet && <Joystick />}
      <Toasts />
    </>
  )
}
