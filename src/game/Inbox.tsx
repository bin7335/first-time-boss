// 한 달 안에 들어오는 업무 알림: 📞 전화(10초 안에 받기) · 💬 메신저 · 😠 컴플레인, 그리고 🔔 알림 띠.
// 규칙(언제 들어오고 무엇이 바뀌는지)은 engine/sim/inbox.ts, 여기는 보여 주기와 대표의 몸동작만 맡습니다.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Btn, Chip, cx } from '../components/kit'
import { ingredientById, inboxById } from '../data'
import { answerInbox, missCall, senderName } from '../engine/sim/inbox'
import type { GameState, InboxDef, InboxEffect, InboxItem } from '../engine/types'
import { sfx } from './sfx'
import { useGame } from './store'

/** 전화벨이 울리는 시간(초) */
const RING_SEC = 10
/** 알림 띠 간격(밀리초) */
const BANNER_MS = 90_000

const hiddenNow = (s: ReturnType<typeof useGame.getState>) =>
  !s.g || s.g.phase !== 'explore' || !!s.g.announce || !!s.modal || !!s.edit || !!s.fade

function choose(item: InboxItem, idx: number, after?: () => void) {
  const api = useGame.getState()
  const res = api.act((g) => answerInbox(g, item.uid, idx), true)
  if (!res.ok) {
    api.toast(res.reason, 'bad')
    return
  }
  // toast('good')가 효과음도 함께 내요.
  if (res.message) api.toast(res.message, 'good')
  else sfx('good')
  api.setInboxOpen(null)
  after ? after() : api.setPlayerAct(null)
}

/** 고르면 얻는 것. 손해(신뢰 하락 등)는 미리 알려 주지 않고 결과로 보여 줘요. */
function gains(e: InboxEffect): string[] {
  const out: string[] = []
  if ((e.cash ?? 0) > 0) out.push(`+${e.cash}만`)
  if ((e.trust ?? 0) > 0) out.push(`신뢰 +${e.trust}`)
  if ((e.awareness ?? 0) > 0) out.push(`인지도 +${e.awareness}`)
  if ((e.regulars ?? 0) > 0) out.push(`단골 +${e.regulars}`)
  if ((e.condition ?? 0) > 0) out.push(`컨디션 +${e.condition}`)
  for (const [id, qty] of Object.entries(e.stock ?? {})) if ((qty ?? 0) > 0) out.push(`${ingredientById[id]?.name ?? id} +${qty}`)
  return out
}

function Options({ def, item, after }: { def: InboxDef; item: InboxItem; after?: () => void }) {
  const energy = useGame((s) => s.g?.energy ?? 0)
  return (
    <div className="flex flex-col gap-1.5">
      {def.options.map((o, i) => {
        const short = (o.energy ?? 0) > energy
        return (
          <button
            key={i}
            type="button"
            disabled={short}
            onClick={() => choose(item, i, after)}
            className={cx(
              'flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-sm font-semibold',
              short ? 'cursor-not-allowed border-line bg-cream/60 text-ink-soft' : 'cursor-pointer border-line bg-paper hover:border-ink active:translate-y-[1px]',
            )}
          >
            <span className="flex-1">{o.label}</span>
            <span className="flex shrink-0 flex-wrap justify-end gap-1">
              {gains(o.effect).map((t) => (
                <Chip key={t} tone="leaf">
                  {t}
                </Chip>
              ))}
              {o.energy ? <Chip tone="accent">⚡{o.energy}</Chip> : null}
              {o.effect.cash && o.effect.cash < 0 ? <Chip>-{-o.effect.cash}만</Chip> : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** 화면 오른쪽 아래의 카드 틀 */
function Card({ tone, children }: { tone: 'call' | 'chat' | 'complaint'; children: ReactNode }) {
  return (
    <div
      className={cx(
        'pop-in pointer-events-auto w-[min(320px,calc(100vw-1.5rem))] rounded-2xl border-2 bg-paper p-3 shadow-[0_6px_0_0_rgba(91,70,54,0.16)]',
        tone === 'call' && 'border-leaf-deep',
        tone === 'chat' && 'border-accent-deep',
        tone === 'complaint' && 'border-rose',
      )}
    >
      {children}
    </div>
  )
}

// ───────── 📞 전화 ─────────

function CallCard({ item, def, paused }: { item: InboxItem; def: InboxDef; paused: boolean }) {
  const [talking, setTalking] = useState(false)
  const [left, setLeft] = useState(RING_SEC)

  // 창이 열려 가려진 동안에는 벨이 멈췄다가, 창을 닫으면 남은 시간부터 이어서 울려요.
  useEffect(() => {
    if (talking || paused) return
    if (left % 2 === 0) sfx('ring')
    if (left <= 0) {
      const api = useGame.getState()
      api.act((g) => {
        missCall(g, item.uid)
        return { ok: true }
      }, true)
      api.toast(`📞 부재중 전화 · ${def.from}`, 'info')
      return
    }
    const id = window.setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => window.clearTimeout(id)
  }, [left, talking, paused, item.uid, def.from])

  // 통화 중에는 대표가 휴대폰을 귀에 댑니다. 카드가 사라지면(창이 열려 가려지면) 내려놓아요.
  useEffect(() => {
    if (!talking) return
    useGame.getState().setPlayerAct('phone')
    return () => useGame.getState().setPlayerAct(null)
  }, [talking])

  if (!talking) {
    return (
      <Card tone="call">
        <div className="flex items-center gap-3">
          <span className="ring-shake flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-leaf text-2xl">📞</span>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-ink-soft">전화가 왔어요 · {left}초</div>
            <div className="truncate font-display">
              {def.emoji} {def.from}
            </div>
          </div>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full bg-leaf transition-[width] duration-1000 ease-linear" style={{ width: `${(left / RING_SEC) * 100}%` }} />
        </div>
        <div className="mt-2 flex gap-2">
          <Btn tone="primary" className="flex-1" onClick={() => setTalking(true)}>
            받기
          </Btn>
          <Btn
            tone="ghost"
            onClick={() => {
              const api = useGame.getState()
              api.act((g) => {
                missCall(g, item.uid)
                return { ok: true }
              }, true)
            }}
          >
            거절
          </Btn>
        </div>
      </Card>
    )
  }
  return (
    <Card tone="call">
      <div className="mb-1 flex items-center gap-2 text-xs text-ink-soft">
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-leaf" /> 통화 중 · {def.emoji} {def.from}
      </div>
      <div className="mb-2 rounded-xl bg-cream px-3 py-2 text-sm">“{def.text}”</div>
      <Options def={def} item={item} />
    </Card>
  )
}

// ───────── 💬 메신저 ─────────

function ChatCard({ item, def, g }: { item: InboxItem; def: InboxDef; g: GameState }) {
  const open = useGame((s) => s.inboxOpen === item.uid)
  const name = senderName(g, item)

  useEffect(() => {
    sfx('chat')
  }, [item.uid])

  useEffect(() => {
    if (!open) return
    useGame.getState().setPlayerAct('text')
    return () => useGame.getState().setPlayerAct(null)
  }, [open])

  if (!open) {
    return (
      <button type="button" onClick={() => useGame.getState().setInboxOpen(item.uid)} className="pop-in pointer-events-auto block cursor-pointer text-left">
        <Card tone="chat">
          <div className="flex items-center gap-2">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-xl">
              💬
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose text-[10px] font-bold text-white">1</span>
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-ink-soft">{name} · 방금</div>
              <div className="truncate text-sm font-semibold">{def.text}</div>
            </div>
          </div>
        </Card>
      </button>
    )
  }
  return (
    <Card tone="chat">
      <div className="mb-2 flex items-center gap-2 border-b-2 border-line pb-2">
        <span className="text-lg">💬</span>
        <span className="flex-1 font-display">{name}</span>
        <button type="button" className="cursor-pointer text-xs text-ink-soft underline" onClick={() => useGame.getState().setInboxOpen(null)}>
          나중에
        </button>
      </div>
      <div className="mb-2 flex">
        <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-cream px-3 py-2 text-sm">{def.text}</div>
      </div>
      <Options def={def} item={item} />
      <div className="mt-1.5 text-[11px] text-ink-soft">결산 전에 답하지 않으면 {name}의 기분이 조금 상해요.</div>
    </Card>
  )
}

// ───────── 😠 컴플레인 ─────────

function ComplaintCard({ item, def }: { item: InboxItem; def: InboxDef }) {
  const open = useGame((s) => s.inboxOpen === item.uid)
  const tracked = useGame((s) => s.track === 'complaint')

  useEffect(() => {
    sfx('bad')
  }, [item.uid])

  if (!open) {
    return (
      <Card tone="complaint">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{def.emoji ?? '😠'}</span>
          <div className="min-w-0 flex-1">
            <div className="text-xs text-rose">손님이 불편을 말하고 있어요</div>
            <div className="truncate text-sm font-semibold">{def.from}에게 가 보세요</div>
          </div>
          {!tracked && (
            <Btn size="sm" onClick={() => useGame.getState().setTrack('complaint')}>
              길 안내
            </Btn>
          )}
        </div>
      </Card>
    )
  }
  // 답을 고르면 고개 숙여 사과한 뒤 일어납니다.
  const bow = () => {
    const api = useGame.getState()
    api.setPlayerAct('bow')
    window.setTimeout(() => {
      if (useGame.getState().playerAct === 'bow') useGame.getState().setPlayerAct(null)
    }, 1800)
  }
  return (
    <Card tone="complaint">
      <div className="mb-1 flex items-center gap-2 text-xs text-rose">
        <span className="text-lg">{def.emoji ?? '😠'}</span> {def.from}
        <button type="button" className="ml-auto cursor-pointer text-ink-soft underline" onClick={() => useGame.getState().setInboxOpen(null)}>
          닫기
        </button>
      </div>
      <div className="mb-2 rounded-xl bg-rose/10 px-3 py-2 text-sm">“{def.text}”</div>
      <Options def={def} item={item} after={bow} />
    </Card>
  )
}

// ───────── 🔔 알림 띠(수치 영향 없음) ─────────

function bannerText(g: GameState, n: number): string {
  const stars = g.trust >= 80 ? '★★★★★' : g.trust >= 60 ? '★★★★☆' : g.trust >= 40 ? '★★★☆☆' : '★★☆☆☆'
  const pool = [
    `새 리뷰 ${stars} “${g.trust >= 60 ? '분위기가 좋아서 또 올게요' : '조금만 더 친절하면 좋겠어요'}”`,
    '오후 3시, 손님이 몰리는 시간이에요',
    g.regulars > 0 ? `단골손님 ${Math.round(g.regulars)}명 중 몇 분이 오늘도 들렀어요` : '처음 온 손님이 메뉴판을 한참 구경했어요',
    `행동력이 ${g.energy} 남았어요. 남은 일을 챙겨 보세요`,
  ]
  return '🔔 ' + pool[n % pool.length]
}

function useBanner() {
  const count = useRef(0)
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = useGame.getState()
      if (hiddenNow(s) || (s.g?.inbox?.length ?? 0) > 0) return
      s.toast(bannerText(s.g!, count.current++), 'info')
    }, BANNER_MS)
    return () => window.clearInterval(id)
  }, [])
}

export function InboxLayer() {
  const g = useGame((s) => s.g)
  const hidden = useGame(hiddenNow)
  useBanner()
  const item = g?.inbox?.[0]
  if (!g || !item) return null
  const def = inboxById[item.defId]
  if (!def) return null
  // 창이 열려도 카드를 없애지 않고 숨겨 둬요. 그래야 통화 중이던 상태와 남은 벨 시간이 그대로 남아요.
  return (
    <div
      className={cx(
        'pointer-events-none absolute bottom-[4.25rem] right-[4.6rem] z-30 flex flex-col items-end gap-2 max-sm:bottom-24 max-sm:right-3',
        hidden && 'hidden',
      )}
    >
      {def.channel === 'call' && <CallCard key={item.uid} item={item} def={def} paused={hidden} />}
      {def.channel === 'chat' && <ChatCard key={item.uid} item={item} def={def} g={g} />}
      {def.channel === 'complaint' && <ComplaintCard key={item.uid} item={item} def={def} />}
    </div>
  )
}
