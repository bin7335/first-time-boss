// 게임 화면 전체가 바라보는 상태 저장소.
// 규칙(engine/sim/actions.ts)은 상태를 직접 고치는 순수 함수이므로, 여기서 복사본에 적용한 뒤 통째로 갈아 끼우고 자동 저장합니다.
import { create } from 'zustand'
import { localSave, type SaveData } from '../adapters/storage'
import { badgeById, furnitureById } from '../data'
import { cellToWorld, worldToCell } from '../engine/scene/coords'
import { crowd } from '../engine/scene/crowd'
import { FRONT } from '../engine/scene/Town'
import * as rules from '../engine/sim/actions'
import type { NewGameOptions, Result } from '../engine/sim/actions'
import { calendar, levelOf } from '../engine/sim/economy'
import { perkText } from '../engine/sim/perks'
import { canPlace, entryCell, footprint, occupancy } from '../engine/sim/layout'
import type { PlayKind } from '../engine/sim/play'
import type { Doing } from '../engine/scene/Character'
import type { GameState, MonthReport, Placed } from '../engine/types'
import { sfx } from './sfx'

export type MapId = 'shop' | 'town'

export type Modal =
  | { id: 'order'; from?: 'market' }
  | { id: 'menu' }
  | { id: 'finance' }
  | { id: 'badges' }
  | { id: 'ai' }
  | { id: 'desk' }
  | { id: 'bank' }
  | { id: 'board' }
  | { id: 'system' }
  | { id: 'staff'; uid: string }
  /** 직원 목록 */
  | { id: 'team' }
  | { id: 'visitor'; vid: string }
  /** 미니게임. vid는 면접을 볼 방문자, 또는 커피를 건넬 직원 */
  | { id: 'play'; kind: PlayKind; vid?: string }

/** 지금 [E]로 할 수 있는 일 */
export interface Target {
  id: string
  label: string
  /** 드는 행동력 */
  energy?: number
  note?: string
  disabled?: boolean
  /** 표식을 띄울 3D 위치 */
  pos: [number, number, number]
  run: () => void
}

/** 배치 모드에서 손에 든 가구 */
export interface Held {
  /** 이미 있던 가구면 그 uid, 새로 사는 가구면 없음 */
  uid?: string
  defId: string
  rot: 0 | 1
  x: number
  y: number
  /** 집은 칸과 가구 기준 칸의 차이 */
  ox: number
  oy: number
}

export interface Toast {
  id: number
  text: string
  tone: 'good' | 'bad' | 'info'
}

/** 대표가 한 행동으로 바뀐 수치. 머리 위로 떠오르는 숫자와 HUD 반짝임이 이걸 보고 움직여요. */
export interface Pulse {
  /** 행동마다 하나씩 늘어나는 번호 */
  seq: number
  cash: number
  trust: number
  energy: number
  awareness: number
}

let pulseSeq = 0
/** 한 행동 전후를 비교해요. 가게를 둘러보는 중(explore)에 한 행동만 세고, 결산·새 달 시작 같은 변화는 빼요. */
function diffPulse(a: GameState, b: GameState): Pulse | null {
  if (a.phase !== 'explore' || b.phase !== 'explore' || a.turn !== b.turn) return null
  const d = {
    cash: Math.round(b.cash - a.cash),
    // 신뢰도·인지도는 화면에 반올림해 보이므로, 보이는 숫자 차이로 셉니다.
    trust: Math.round(b.trust) - Math.round(a.trust),
    energy: Math.round(b.energy - a.energy),
    awareness: Math.round(b.awareness) - Math.round(a.awareness),
  }
  if (!d.cash && !d.trust && !d.energy && !d.awareness) return null
  return { seq: ++pulseSeq, ...d }
}

/** 플레이어 위치는 매 프레임 바뀌므로 저장소 밖에 둡니다(화면 다시 그리기를 일으키지 않도록). */
export const player = {
  shop: { x: 0, z: 0, facing: Math.PI },
  town: { x: 0, z: FRONT + 1.5, facing: 0 },
}

/**
 * 대표가 저절로 하는 움직임. 바닥을 눌러 걸어가는 길과, 말을 걸 때 돌아볼 방향이에요.
 * player처럼 매 프레임 바뀌는 값이라 저장소 밖에 둡니다. 키보드·조이스틱을 쓰면 걷던 길은 바로 지워져요.
 */
export const steer = {
  /** 앞으로 밟아 갈 점들(마지막이 도착점) */
  route: [] as { x: number; z: number }[],
  /** 바닥에 표시할 도착점. 다 걸었으면 null */
  goal: null as { x: number; z: number } | null,
  /** 눌러서 고른 대상 id. 손이 닿으면 그 대상에 바로 말을 겁니다. */
  spot: null as string | null,
  /** 서서 돌아볼 방향(라디안). 다 돌았으면 null */
  face: null as number | null,
  /** 마을에서 먼 곳을 누르면 뛰어갑니다. */
  run: false,
}

/** 걸어가던 길을 지웁니다(돌아보는 방향은 그대로 둬요). */
export function stopSteer() {
  steer.route = []
  steer.goal = null
  steer.spot = null
  steer.run = false
}

function spawnInShop(g: GameState) {
  const lv = levelOf(g)
  const e = entryCell(lv.w, lv.h)
  const [x, z] = cellToWorld(lv.w, lv.h, e.x, e.y)
  player.shop = { x, z, facing: Math.PI }
}

function spawnInTown() {
  player.town = { x: 0, z: FRONT + 1.5, facing: 0 }
}

export function heldPlaced(held: Held): Placed {
  return { uid: held.uid ?? '__new', defId: held.defId, x: held.x, y: held.y, rot: held.rot }
}

export function heldValid(g: GameState, held: Held): boolean {
  const lv = levelOf(g)
  return canPlace(lv.w, lv.h, g.furniture, heldPlaced(held))
}

/** 손에 든 가구를 그 자리에 놓았다고 쳤을 때의 배치 */
export function previewLayout(g: GameState, held: Held): Placed[] {
  return [...g.furniture.filter((p) => p.uid !== held.uid), heldPlaced(held)]
}

function clampHeld(g: GameState, held: Held): Held {
  const lv = levelOf(g)
  const r = footprint(heldPlaced(held))
  return {
    ...held,
    x: Math.min(lv.w - r.w, Math.max(0, held.x)),
    y: Math.min(lv.h - r.h, Math.max(0, held.y)),
  }
}

interface Store {
  screen: 'title' | 'play'
  g: GameState | null
  report: MonthReport | null
  /** 이어하기용 저장 데이터(시작 화면 표시용) */
  saved: SaveData | null
  map: MapId
  /** 화면을 잠깐 덮는 막. 장소를 옮길 때는 가는 곳, 달을 마감할 때는 'closing'이에요. */
  fade: MapId | 'closing' | null
  modal: Modal | null
  target: Target | null
  edit: { held: Held | null } | null
  /** 할 일 목록에서 직접 고른 할 일의 id. 없으면 맨 위의 할 일을 안내합니다. */
  track: string | null
  /** 할 일 패널을 펼쳐 두었는지 */
  todoOpen: boolean
  toasts: Toast[]
  /** 대표가 지금 하고 있는 동작(전화 받기·휴대폰 보기·사과) */
  playerAct: Doing | null
  /** 업무 알림 카드를 펼쳐 둔 업무 uid(메신저·컴플레인) */
  inboxOpen: string | null
  /** 가장 최근 행동으로 바뀐 수치(떠오르는 숫자·HUD 반짝임용). 없으면 null */
  pulse: Pulse | null

  toast(text: string, tone?: Toast['tone']): void
  startNew(opts: NewGameOptions): void
  continueSaved(): void
  toTitle(): void
  eraseSave(): void

  /** 규칙 함수 하나를 실행합니다. 실패하면 이유를, 성공하면 결과 문구를 알림으로 띄웁니다. */
  act(fn: (g: GameState) => Result, quiet?: boolean): Result
  settleNow(): void
  nextMonth(): void
  rescue(kind: 'loan' | 'invest'): void
  endless(): void
  respawn(): void

  open(modal: Modal): void
  /** 행동에 딸린 미니게임 창을 엽니다. 지금 그 행동을 할 수 없으면 이유만 알려 줍니다. */
  play(kind: PlayKind, vid?: string): void
  close(): void
  setTarget(target: Target | null): void
  setTrack(id: string | null): void
  setTodoOpen(open: boolean): void
  setPlayerAct(act: Doing | null): void
  setInboxOpen(uid: string | null): void
  interact(): void
  go(next: MapId): void

  enterEdit(): void
  exitEdit(): void
  holdNew(defId: string): void
  pickAt(cx: number, cy: number): void
  moveHeld(cx: number, cy: number): void
  rotateHeld(): void
  placeHeld(): void
  sellHeld(): void
  dropHeld(): void
}

let toastSeq = 0
const clone = (g: GameState): GameState => structuredClone(g)

export const useGame = create<Store>((set, get) => {
  const persist = () => {
    const { g, report } = get()
    if (g) {
      const data = { g, report, savedAt: Date.now() }
      localSave.save(data)
      set({ saved: data })
    }
  }

  const announceBadges = (before: number, g: GameState) => {
    for (const b of g.badges.slice(before)) {
      const def = badgeById[b.id]
      if (!def) continue
      const perk = perkText(def.perk)
      get().toast(`${def.emoji} 뱃지 획득! ${def.name}${perk ? ` · 보상: ${perk}` : ''}`, 'good')
    }
  }

  return {
    screen: 'title',
    g: null,
    report: null,
    saved: localSave.load(),
    map: 'shop',
    fade: null,
    modal: null,
    target: null,
    edit: null,
    track: null,
    // 좁은 화면에서는 접어 두고, 지금 할 일 한 줄만 보여 줍니다.
    todoOpen: typeof window !== 'undefined' && window.innerWidth >= 720,
    toasts: [],
    playerAct: null,
    inboxOpen: null,
    pulse: null,

    toast(text, tone = 'info') {
      const id = ++toastSeq
      if (tone !== 'info') sfx(tone)
      set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }))
      window.setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3400)
    },

    startNew(opts) {
      const g = rules.newGame(opts)
      spawnInShop(g)
      spawnInTown()
      set({ g, report: null, screen: 'play', map: 'shop', fade: null, modal: null, target: null, edit: null, track: null, toasts: [] })
      persist()
      get().toast(`${g.companyName} 문을 열었어요! '이번 달 할 일'을 위에서부터 따라 해 보세요.`, 'good')
    },

    continueSaved() {
      const data = localSave.load()
      if (!data) return
      spawnInShop(data.g)
      spawnInTown()
      set({
        g: data.g,
        report: data.report,
        screen: 'play',
        map: 'shop',
        fade: null,
        modal: null,
        target: null,
        edit: null,
        track: null,
        toasts: [],
      })
    },

    toTitle() {
      set({ screen: 'title', modal: null, target: null, edit: null, saved: localSave.load() })
    },

    eraseSave() {
      localSave.clear()
      set({ saved: null, g: null, report: null, screen: 'title', modal: null, target: null, edit: null })
    },

    act(fn, quiet = false) {
      const cur = get().g
      if (!cur) return { ok: false, reason: '진행 중인 게임이 없어요.' }
      const g = clone(cur)
      const before = g.badges.length
      const result = fn(g)
      if (!result.ok) {
        get().toast(result.reason, 'bad')
        return result
      }
      // 바뀐 수치를 같은 순간에 함께 넣어야 HUD가 '행동 때문에 바뀐 값'으로 알아보고 굴려요.
      const pulse = diffPulse(cur, g)
      set(pulse ? { g, pulse } : { g })
      persist()
      if (result.message && !quiet) get().toast(result.message, 'good')
      announceBadges(before, g)
      return result
    },

    settleNow() {
      const cur = get().g
      if (!cur || cur.phase !== 'explore') return
      const g = clone(cur)
      // 결산 계산과 저장은 지금 바로 딱 한 번 해요. 아래 막은 보여 주기만 하는 연출이라 규칙과 상관없어요.
      const report = rules.settle(g)
      set({ g, report, modal: null, edit: null, target: null, fade: 'closing' })
      persist()
      // 0.6초 동안 '가게 문을 닫는 중' 막을 보여 준 뒤 걷어요. 흑자·적자 소리는 보고서에서 이익이 나타날 때 울려요.
      setTimeout(() => {
        if (get().fade === 'closing') set({ fade: null })
      }, 600)
    },

    nextMonth() {
      const cur = get().g
      if (!cur || cur.phase !== 'settled') return
      const g = clone(cur)
      const before = g.badges.length
      rules.afterReport(g)
      set({ g, report: null, track: null })
      persist()
      announceBadges(before, g)
      if (g.phase === 'explore') get().toast(`${calendar(g.turn).label}이 시작됐어요.`, 'info')
    },

    rescue(kind) {
      const result = get().act(kind === 'loan' ? rules.rescueByLoan : rules.rescueByInvestment)
      if (result.ok) {
        const g = get().g
        if (g?.phase === 'explore') get().toast(`${calendar(g.turn).label}이 시작됐어요.`, 'info')
      }
    },

    endless() {
      get().act((g) => {
        rules.continueEndless(g)
        return { ok: true, message: '5년을 넘겼어요! 이제부터는 자유롭게 운영해요.' }
      })
    },

    respawn() {
      const g = get().g
      if (g) spawnInShop(g)
    },

    open(modal) {
      if (get().g?.phase !== 'explore') return
      sfx('open')
      set({ modal, edit: null, target: null })
    },
    play(kind, vid) {
      const cur = get().g
      if (!cur || cur.phase !== 'explore') return
      // 복사본에 미리 해 보고, 안 되는 행동이면 게임을 시작하지 않습니다.
      const probe = clone(cur)
      const dry =
        kind === 'serve'
          ? rules.helpServing(probe)
          : kind === 'menu'
            ? rules.developMenu(probe)
            : kind === 'promo'
              ? rules.promote(probe)
              : kind === 'care'
                ? rules.careStaff(probe, vid ?? '')
                : kind === 'tidy'
                  ? rules.tidyStorage(probe)
                  : rules.interviewApplicant(probe, vid ?? '', 'poor')
      if (!dry.ok) {
        get().toast(dry.reason, 'bad')
        return
      }
      set({ modal: { id: 'play', kind, vid }, edit: null, target: null })
    },
    close() {
      set({ modal: null })
    },
    setTarget(target) {
      if (get().target !== target) set({ target })
    },
    setTrack(id) {
      set({ track: id })
    },
    setPlayerAct(playerAct) {
      set({ playerAct })
    },
    setInboxOpen(inboxOpen) {
      set({ inboxOpen })
    },
    setTodoOpen(open) {
      set({ todoOpen: open })
    },
    interact() {
      const { target, modal, edit, fade, g, map } = get()
      if (!target || modal || edit || fade || g?.phase !== 'explore' || g.announce) return
      // 말을 거는 쪽으로 몸을 돌립니다. 걸어 다니는 사람은 지금 서 있는 자리를 봐요.
      const me = player[map]
      const body = crowd.tracked.get(target.id)
      const tx = body?.x ?? target.pos[0]
      const tz = body?.z ?? target.pos[2]
      if (Math.hypot(tx - me.x, tz - me.z) > 0.05) steer.face = Math.atan2(tx - me.x, tz - me.z)
      if (target.disabled) {
        // 지금은 할 수 없는 일이면 이유를 짧게 알려 줘요. 같은 알림이 떠 있으면 소리만 냅니다.
        const text = target.label || '지금은 할 수 없어요.'
        if (get().toasts.some((t) => t.text === text)) sfx('bad')
        else get().toast(text, 'bad')
        return
      }
      target.run()
    },

    go(next) {
      const { map, fade, g } = get()
      if (!g || next === map || fade) return
      sfx('door')
      set({ fade: next, target: null, modal: null, edit: null })
      window.setTimeout(() => {
        if (next === 'shop') spawnInShop(g)
        else spawnInTown()
        set({ map: next })
        window.setTimeout(() => set({ fade: null }), 160)
      }, 260)
    },

    enterEdit() {
      const { map, g } = get()
      if (!g || g.phase !== 'explore') return
      if (map !== 'shop') {
        get().toast('가구 배치는 가게 안에서 할 수 있어요.', 'info')
        return
      }
      set({ edit: { held: null }, modal: null, target: null })
    },

    exitEdit() {
      const g = get().g
      set({ edit: null })
      if (!g) return
      // 가구가 대표가 서 있던 칸을 덮었으면 문 앞으로 옮깁니다.
      const lv = levelOf(g)
      const cell = worldToCell(lv.w, lv.h, player.shop.x, player.shop.z)
      const inside = cell.x >= 0 && cell.y >= 0 && cell.x < lv.w && cell.y < lv.h
      if (!inside || occupancy(lv.w, lv.h, g.furniture)[cell.y * lv.w + cell.x] !== -1) spawnInShop(g)
    },

    holdNew(defId) {
      const { g, edit } = get()
      if (!g || !edit) return
      const def = furnitureById[defId]
      if (g.cash < def.price) {
        get().toast('현금이 모자라요.', 'bad')
        return
      }
      const lv = levelOf(g)
      const held = clampHeld(g, { defId, rot: 0, x: Math.floor(lv.w / 2) - 1, y: Math.floor(lv.h / 2), ox: 0, oy: 0 })
      set({ edit: { held } })
    },

    pickAt(cx, cy) {
      const { g, edit } = get()
      if (!g || !edit) return
      const lv = levelOf(g)
      if (cx < 0 || cy < 0 || cx >= lv.w || cy >= lv.h) return
      const idx = occupancy(lv.w, lv.h, g.furniture)[cy * lv.w + cx]
      if (idx < 0) return
      const p = g.furniture[idx]
      set({ edit: { held: { uid: p.uid, defId: p.defId, rot: p.rot, x: p.x, y: p.y, ox: cx - p.x, oy: cy - p.y } } })
    },

    moveHeld(cx, cy) {
      const { g, edit } = get()
      if (!g || !edit?.held) return
      const next = clampHeld(g, { ...edit.held, x: cx - edit.held.ox, y: cy - edit.held.oy })
      if (next.x !== edit.held.x || next.y !== edit.held.y) set({ edit: { held: next } })
    },

    rotateHeld() {
      const { g, edit } = get()
      if (!g || !edit?.held) return
      const rot: 0 | 1 = edit.held.rot === 0 ? 1 : 0
      set({ edit: { held: clampHeld(g, { ...edit.held, rot, ox: 0, oy: 0 }) } })
    },

    placeHeld() {
      const { g, edit } = get()
      const held = edit?.held
      if (!g || !held) return
      const result = held.uid
        ? get().act((s) => rules.moveFurniture(s, held.uid!, held.x, held.y, held.rot), true)
        : get().act((s) => rules.buyFurniture(s, held.defId, held.x, held.y, held.rot))
      if (result.ok) {
        sfx(held.uid ? 'place' : 'coin')
        set({ edit: { held: null } })
      }
    },

    sellHeld() {
      const held = get().edit?.held
      if (!held?.uid) return
      const result = get().act((s) => rules.sellFurniture(s, held.uid!))
      if (result.ok) set({ edit: { held: null } })
    },

    dropHeld() {
      if (get().edit) set({ edit: { held: null } })
    },
  }
})
