// "이번 달 할 일" 패널과, 다음 할 곳을 가리키는 노란 표식.
// 무엇을 할지는 engine/sim/todo.ts가 정하고, 여기서는 보여 주기만 합니다.
import { useEffect, useMemo, useState } from 'react'
import { Btn, Chip, cx, Panel } from '../components/kit'
import { Label } from '../engine/scene/labels'
import { monthTodos, type Todo } from '../engine/sim/todo'
import type { Hotspot } from './cast'
import { josaRo } from './fmt'
import { guideTargetId, todoSpot, trackedTodo, type TodoSpot } from './guide'
import { player, useGame, type MapId } from './store'
import { Pinned } from './walk'

/** 지금 안내 중인 할 일과 그 자리 */
function useGuide(): { todos: Todo[]; current: Todo | null; spot: TodoSpot | null } {
  const g = useGame((s) => s.g)
  const track = useGame((s) => s.track)
  return useMemo(() => {
    const todos = g ? monthTodos(g) : []
    const current = trackedTodo(todos, track)
    return { todos, current, spot: g && current ? todoSpot(g, current) : null }
  }, [g, track])
}

/** 3D 화면 안, 다음에 갈 곳 위에 뜨는 노란 표식. 가게와 마을이 같이 씁니다. */
export function GuideMark({ spots, map }: { spots: Hotspot[]; map: MapId }) {
  const { current, spot } = useGuide()
  const nearId = useGame((s) => s.target?.id)
  if (!current || !spot) return null
  const id = guideTargetId(spot, map)
  // 바로 앞에 서면 [E] 표식이 대신 뜨므로 숨깁니다.
  if (id === nearId) return null
  const hit = spots.find((s) => s.target.id === id)
  if (!hit) return null
  const [x, y, z] = hit.target.pos
  const detour = spot.map !== map
  return (
    <Pinned key={id} id={id} pos={[x, y + 0.35, z]}>
      <Label>
        <div className="flex animate-bounce flex-col items-center">
          <div className="flex items-center gap-1 whitespace-nowrap rounded-full border-2 border-ink bg-sun px-2.5 py-1 font-display text-sm text-ink shadow-[0_3px_0_0_rgba(91,70,54,0.25)]">
            <span>{detour ? '🚪' : current.icon}</span>
            <span>{detour ? (map === 'shop' ? '마을로 나가요' : '가게로 들어가요') : '여기예요'}</span>
          </div>
          <div className="-mt-0.5 h-0 w-0 border-x-[7px] border-t-[9px] border-x-transparent border-t-ink" />
        </div>
      </Label>
    </Pinned>
  )
}

/** 마을에서 갈 곳이 화면 밖에 있으면 어느 쪽인지 알려 줍니다. */
function useTownSide(x: number | null): -1 | 0 | 1 {
  const [side, setSide] = useState<-1 | 0 | 1>(0)
  useEffect(() => {
    if (x === null) return
    const tick = () => {
      const dx = x - player.town.x
      setSide(Math.abs(dx) < 11 ? 0 : dx < 0 ? -1 : 1)
    }
    tick()
    const id = window.setInterval(tick, 300)
    return () => window.clearInterval(id)
  }, [x])
  return x === null ? 0 : side
}

function where(spot: TodoSpot | null, map: MapId): string {
  if (!spot) return ''
  if (spot.map === 'town')
    return map === 'town' ? `마을 ${spot.town?.name ?? ''} 앞 노란 표식으로 가요.` : `문으로 나가 마을 ${spot.town ? josaRo(spot.town.name) : '큰길로'} 가요.`
  return map === 'shop' ? '가게 안 노란 표식으로 걸어가면 버튼이 나와요.' : '먼저 가게로 돌아가요.'
}

export function TodoPanel() {
  const g = useGame((s) => s.g)!
  const map = useGame((s) => s.map)
  const wide = useGame((s) => s.todoOpen)
  const { setTrack, setTodoOpen: setWide, enterEdit, open, go } = useGame.getState()
  const { todos, current, spot } = useGuide()
  const side = useTownSide(map === 'town' && spot?.map === 'town' ? (spot.town?.x ?? null) : null)
  if (todos.length === 0) return null
  const left = todos.filter((t) => !t.done).length

  const start = (todo: Todo) => {
    if (todo.place.kind === 'edit') {
      if (map !== 'shop') go('shop')
      else enterEdit()
    } else if (todo.place.kind === 'window') open({ id: todo.place.window })
    else if (todo.place.kind === 'inbox') useGame.getState().setInboxOpen(todo.place.uid)
  }

  return (
    <>
      <Panel
        className={cx(
          'pointer-events-auto absolute left-3 top-2.5 z-10 flex max-h-[calc(100%-6.5rem)] flex-col',
          wide ? 'w-[272px] max-w-[calc(100%-1.5rem)]' : 'max-w-[calc(100%-6rem)]',
        )}
      >
        <button type="button" onClick={() => setWide(!wide)} className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left">
          <span className="font-display text-base">📝 이번 달 할 일</span>
          <Chip tone={left > 1 ? 'accent' : 'leaf'}>{left}개</Chip>
          <span className="ml-auto text-xs text-ink-soft">{wide ? '접기 ▴' : '펼치기 ▾'}</span>
        </button>

        {!wide && current && (
          <button
            type="button"
            onClick={() => setWide(true)}
            className="flex cursor-pointer items-center gap-1.5 border-t-2 border-line px-3 py-1.5 text-left"
          >
            <span className="text-xs font-bold text-ink-soft">지금</span>
            <span className="truncate font-display text-sm">
              {current.icon} {current.title}
            </span>
          </button>
        )}

        {wide && (
          <div className="soft-scroll min-h-0 flex-1 space-y-1.5 overflow-y-auto border-t-2 border-line p-2">
            <div className="px-1 text-[11px] text-ink-soft">
              {g.turn === 0 ? '첫 달이에요. 위에서부터 하나씩 해 보세요!' : '위에서부터 하나씩 하면 돼요. 눌러서 길 안내를 바꿀 수 있어요.'}
            </div>
            {todos.map((t) => {
              const on = !t.done && current?.id === t.id
              if (t.done)
                return (
                  <div key={t.id} className="flex items-center gap-2 rounded-2xl bg-leaf/15 px-2.5 py-1.5 text-leaf-deep">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf text-xs text-white">✓</span>
                    <span className="font-display text-sm">{t.title}</span>
                  </div>
                )
              return (
                <div
                  key={t.id}
                  className={cx(
                    'rounded-2xl border-2',
                    on ? 'border-accent-deep bg-accent/10' : t.urgent ? 'border-rose/60 bg-paper' : 'border-line bg-paper',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setTrack(t.id)}
                    className="flex w-full cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left"
                  >
                    <span className="text-lg leading-none">{t.icon}</span>
                    <span className="min-w-0 flex-1 font-display text-sm leading-tight">{t.title}</span>
                    {t.urgent && <Chip tone="rose">급해요</Chip>}
                    {t.energy ? <Chip tone="accent">⚡{t.energy}</Chip> : null}
                  </button>
                  {on && (
                    <div className="space-y-1.5 px-2.5 pb-2 text-xs leading-snug text-ink-soft">
                      <div>{t.why}</div>
                      {spot ? (
                        <div className="font-bold text-accent-deep">📍 {where(spot, map)}</div>
                      ) : (
                        <Btn size="sm" tone="primary" onClick={() => start(t)}>
                          {t.place.kind === 'edit' ? '🪑 배치 열기 →' : '바로 열기 →'}
                        </Btn>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
            <div className="px-1 text-[11px] text-ink-soft">⚡ = 드는 행동력이에요. 하는 일마다 달라요.</div>
          </div>
        )}
      </Panel>

      {side !== 0 && spot?.town && (
        <div className="pointer-events-none absolute inset-x-0 bottom-24 z-10 flex justify-center">
          <div className="animate-pulse rounded-full border-2 border-ink bg-sun px-3 py-1 font-display text-sm text-ink shadow-[0_3px_0_0_rgba(91,70,54,0.25)]">
            {side < 0 ? `◀ 왼쪽으로 가면 ${spot.town.name}` : `오른쪽으로 가면 ${spot.town.name} ▶`}
          </div>
        </div>
      )}
    </>
  )
}
