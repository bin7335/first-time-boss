// 매장 안에 누가 어디에 서 있는지, 그리고 대표가 무엇에 말을 걸 수 있는지를 계산합니다.
// 게임 상태에서 바로 뽑아내는 순수 계산이라, 상태가 바뀌면 그대로 다시 부르면 됩니다.
import { employeeById, furnitureById, inboxById } from '../data'
import { FOUNDER_LOOKS, type Mood } from '../engine/art/animals'
import { josa } from '../engine/josa'
import { cellToWorld, placedCenter } from '../engine/scene/coords'
import { layoutOf, levelOf } from '../engine/sim/economy'
import { ENERGY_COST, PROMO_COST } from '../engine/sim/energy'
import { entryCell, footprint, occupancy, type Cell } from '../engine/sim/layout'
import type { AvatarLook, FurnitureKind, GameState, InboxItem, Placed, StaffMember, Visitor } from '../engine/types'
import { useGame, type Target } from './store'

export interface Stand {
  x: number
  z: number
  facing: number
  seatY?: number
}

export interface Cast {
  staff: { member: StaffMember; mood: Mood; stand: Stand; line?: string }[]
  visitors: { visitor: Visitor; stand: Stand }[]
  customers: { look: AvatarLook; mood: Mood; stand: Stand }[]
  robot: Stand | null
}

const EXTRA_LOOKS: AvatarLook[] = [
  { animal: 'penguin', fur: '#5d6b86', accent: '#ffffff', outfit: '#f6c85f' },
  { animal: 'otter', fur: '#b98f72', accent: '#f3e0cc', outfit: '#9fd3c0' },
  { animal: 'owl', fur: '#b9a48c', accent: '#f6ead9', outfit: '#5b6b8c' },
  { animal: 'fox', fur: '#f2a676', accent: '#fff4e6', outfit: '#c5b4ea' },
  { animal: 'cat', fur: '#cfd3dc', accent: '#ffffff', outfit: '#f3a6a0' },
]

/** 가구 종류별 앉는 자리(가구 중심 기준). 가구 스툴 위치와 맞춰져 있습니다. */
const SEATS: Partial<Record<FurnitureKind, { ox: number; oz: number; facing: number; seatY: number }[]>> = {
  table2: [
    { ox: 0.36, oz: 0.06, facing: -0.7, seatY: 0.47 },
    { ox: -0.36, oz: 0.06, facing: 0.7, seatY: 0.47 },
  ],
  table4: [
    { ox: -0.32, oz: -0.36, facing: 0.3, seatY: 0.47 },
    { ox: 0.32, oz: -0.36, facing: -0.3, seatY: 0.47 },
    { ox: -0.32, oz: 0.36, facing: Math.PI - 0.4, seatY: 0.47 },
    { ox: 0.32, oz: 0.36, facing: Math.PI + 0.4, seatY: 0.47 },
  ],
  table6: [
    { ox: -0.8, oz: -0.66, facing: 0.2, seatY: 0.47 },
    { ox: 0, oz: -0.66, facing: 0, seatY: 0.47 },
    { ox: 0.8, oz: -0.66, facing: -0.2, seatY: 0.47 },
    { ox: -0.8, oz: 0.66, facing: Math.PI - 0.2, seatY: 0.47 },
    { ox: 0, oz: 0.66, facing: Math.PI, seatY: 0.47 },
    { ox: 0.8, oz: 0.66, facing: Math.PI + 0.2, seatY: 0.47 },
  ],
  sofa: [
    { ox: -0.42, oz: 0.08, facing: 0.15, seatY: 0.42 },
    { ox: 0.42, oz: 0.08, facing: -0.15, seatY: 0.42 },
  ],
}

/** 가구가 90도 돌아가 있으면 자리도 함께 돌립니다. */
function seatOn(w: number, h: number, p: Placed, ox: number, oz: number, facing: number, seatY: number): Stand {
  const [cx, cz] = placedCenter(w, h, p)
  return p.rot === 1 ? { x: cx + oz, z: cz - ox, facing: facing + Math.PI / 2, seatY } : { x: cx + ox, z: cz + oz, facing, seatY }
}

function seeded(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shopCast(g: GameState): Cast {
  const { w, h } = levelOf(g)
  const occ = occupancy(w, h, g.furniture)
  const entry = entryCell(w, h)
  const taken = new Set<number>()
  // 문 앞 통로는 비워 둡니다.
  for (let dy = 0; dy <= 2; dy++) taken.add((entry.y - dy) * w + entry.x)

  /** (cx, cy) 칸에서 가장 가까운 빈 칸. extra는 칸마다 더하는 벌점(피하고 싶은 자리), Infinity면 그 칸은 쓰지 않습니다. */
  const freeNear = (cx: number, cy: number, extra?: (x: number, y: number) => number): Cell | null => {
    let best: Cell | null = null
    let bestD = Infinity
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        if (occ[i] !== -1 || taken.has(i)) continue
        const d = Math.hypot(x - cx, y - cy) + (extra ? extra(x, y) : 0)
        if (d >= bestD) continue
        best = { x, y }
        bestD = d
      }
    }
    if (best) taken.add(best.y * w + best.x)
    return best
  }
  const standAt = (cell: Cell, lookX: number, lookZ: number): Stand => {
    const [x, z] = cellToWorld(w, h, cell.x, cell.y)
    return { x, z, facing: Math.atan2(lookX - x, lookZ - z) }
  }
  const centerCell = (p: Placed): [number, number] => {
    const r = footprint(p)
    return [r.x + r.w / 2 - 0.5, r.y + r.h / 2 - 0.5]
  }

  const machine = g.furniture.find((p) => p.defId === 'machine')
  const counter = g.furniture.find((p) => p.defId === 'counter')
  const chairs = g.furniture.filter((p) => p.defId === 'rest-chair')
  let chairUsed = 0

  // ── 직원 ──
  const staff: Cast['staff'] = []
  let spoke = false
  g.staff.forEach((member, i) => {
    const def = employeeById[member.defId]
    const mood: Mood = member.condition < 35 ? 'tired' : member.condition >= 80 ? 'happy' : 'normal'
    let stand: Stand | null = null
    if (member.condition < 30 && chairUsed < chairs.length) {
      stand = seatOn(w, h, chairs[chairUsed++], 0, 0.08, 0.3, 0.42)
    } else {
      const post = (def.make >= def.serve ? machine : counter) ?? machine ?? counter
      const [cx, cy] = post ? centerCell(post) : [w / 2, h / 2]
      // 가구 뒤(화면 안쪽)에 서면 가구에 가려지니 옆자리를 먼저, 그다음 앞자리를 고릅니다.
      const r = post ? footprint(post) : null
      const cell = freeNear(cx, cy, (_, y) => (!r ? 0 : y < r.y ? 3 : y >= r.y + r.h ? 0.6 : 0))
      if (cell) {
        const [px, pz] = post ? placedCenter(w, h, post) : [0, 0]
        stand = standAt(cell, px, pz)
        // 가구를 바라보되 얼굴이 조금은 보이도록 화면 쪽으로 살짝 틉니다.
        stand.facing = stand.facing * 0.55
      }
    }
    if (!stand) return
    let line: string | undefined
    if (!spoke) {
      const pool = mood === 'tired' ? def.lines.tired : mood === 'happy' ? def.lines.happy : def.lines.idle
      if (mood === 'tired' || i === g.turn % Math.max(1, g.staff.length)) {
        line = pool[(g.turn + i) % pool.length]
        spoke = true
      }
    }
    staff.push({ member, mood, stand, line })
  })

  // ── 방문자: 문 안쪽에서 기다립니다 ──
  const visitors: Cast['visitors'] = []
  g.visitors.forEach((visitor, i) => {
    // 문 바로 옆은 '마을로 나가기' 표식과 겹치니, 두 칸 넘게 옆으로 비켜서 기다립니다(왼쪽·오른쪽 번갈아).
    const side = i % 2 === 0 ? -1 : 1
    const cell = freeNear(entry.x + side * 3, entry.y - 1, (x) => (Math.abs(x - entry.x) < 2 ? Infinity : 0))
    if (!cell) return
    const [x, z] = cellToWorld(w, h, cell.x, cell.y)
    visitors.push({ visitor, stand: { x, z, facing: x > 0 ? -0.4 : 0.4 } })
  })

  // ── 서빙 로봇 ──
  let robot: Stand | null = null
  if (g.aiTools.includes('serving-bot')) {
    const cell = freeNear(w / 2 + 1, h / 2 - 0.5)
    if (cell) {
      const [x, z] = cellToWorld(w, h, cell.x, cell.y)
      robot = { x, z, facing: -0.4 }
    }
  }

  // ── 손님: 인지도와 단골이 많을수록 자리가 찹니다 ──
  const blocked = new Set(layoutOf(g).blocked)
  const seats: Stand[] = []
  for (const p of g.furniture) {
    if (blocked.has(p.uid)) continue
    for (const s of SEATS[furnitureById[p.defId].kind] ?? []) seats.push(seatOn(w, h, p, s.ox, s.oz, s.facing, s.seatY))
  }
  const rnd = seeded(g.turn * 7919 + g.furniture.length * 31 + 5)
  for (let i = seats.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[seats[i], seats[j]] = [seats[j], seats[i]]
  }
  const fill = Math.min(0.85, Math.max(0.2, 0.2 + g.awareness / 170 + g.regulars / 500))
  const looks = [...FOUNDER_LOOKS.map((f) => f.look), ...EXTRA_LOOKS].filter(
    (l) => l.animal !== g.founder.animal || l.outfit !== g.founder.outfit,
  )
  const customers: Cast['customers'] = seats.slice(0, Math.min(16, Math.round(seats.length * fill))).map((stand) => ({
    look: looks[Math.floor(rnd() * looks.length)],
    mood: rnd() < g.trust / 140 ? 'happy' : 'normal',
    stand,
  }))

  return { staff, visitors, customers, robot }
}

// ───────── 말을 걸 수 있는 곳 ─────────

export interface Hotspot {
  /** 기준점(사람) 또는 사각형(가구) */
  x: number
  z: number
  rect?: { x0: number; z0: number; x1: number; z1: number }
  reach: number
  target: Target
  /** 눌러서 고를 때 쓰는 땅 위의 상자와 높이. 없으면 사람·가구 크기로 어림합니다. */
  pick?: { x0: number; z0: number; x1: number; z1: number; top: number }
}

export function distanceTo(spot: Hotspot, px: number, pz: number): number {
  if (!spot.rect) return Math.hypot(px - spot.x, pz - spot.z)
  const dx = Math.max(spot.rect.x0 - px, 0, px - spot.rect.x1)
  const dz = Math.max(spot.rect.z0 - pz, 0, pz - spot.rect.z1)
  return Math.hypot(dx, dz)
}

const VISITOR_ICON: Record<string, string> = { applicant: '📝', invest: '💼', staffing: '🤝', swap: '🔄', trade: '📦' }
export const visitorIcon = (v: Visitor): string => VISITOR_ICON[v.offer?.kind ?? 'applicant']

/** 컴플레인 손님이 앉은 테이블(첫 번째 테이블). 처리할 컴플레인이 없으면 null */
export function complaintSpot(g: GameState): { item: InboxItem; table: Placed; x: number; z: number } | null {
  const item = (g.inbox ?? []).find((x) => inboxById[x.defId]?.channel === 'complaint')
  const table = g.furniture.find((p) => furnitureById[p.defId].kind.startsWith('table'))
  if (!item || !table) return null
  const { w, h } = levelOf(g)
  const [x, z] = placedCenter(w, h, table)
  return { item, table, x, z }
}

export function shopHotspots(g: GameState, cast: Cast): Hotspot[] {
  const { w, h } = levelOf(g)
  const api = () => useGame.getState()
  const list: Hotspot[] = []

  for (const { member, stand } of cast.staff) {
    const def = employeeById[member.defId]
    list.push({
      x: stand.x,
      z: stand.z,
      reach: 1.15,
      target: {
        id: 'staff:' + member.uid,
        label: `${josa(def.name, '과', '와')} 이야기하기`,
        pos: [stand.x, stand.seatY ? 1.55 : 1.75, stand.z],
        run: () => api().open({ id: 'staff', uid: member.uid }),
      },
    })
  }

  for (const { visitor, stand } of cast.visitors) {
    list.push({
      x: stand.x,
      z: stand.z,
      reach: 1.25,
      target: {
        id: 'visitor:' + visitor.id,
        label: visitor.met ? `${visitor.name}의 이야기 다시 듣기` : `${visitor.name}에게 말 걸기`,
        note: visitor.type === 'applicant' ? '면접' : '제안',
        pos: [stand.x, 1.95, stand.z],
        run: () => api().open({ id: 'visitor', vid: visitor.id }),
      },
    })
  }

  const complaint = complaintSpot(g)
  for (const p of g.furniture) {
    const def = furnitureById[p.defId]
    let action: Pick<Target, 'label' | 'energy' | 'note' | 'disabled' | 'run'> | null = null
    if (complaint && complaint.table.uid === p.uid) {
      const uid = complaint.item.uid
      action = { label: '손님 이야기 들어 주기', note: '컴플레인', run: () => api().setInboxOpen(uid) }
    } else switch (def.kind) {
      case 'ceoDesk':
        action = { label: '대표 자리에 앉기', note: '계획·결산', run: () => api().open({ id: 'desk' }) }
        break
      case 'machine':
        action = { label: '신메뉴 연구하기', energy: ENERGY_COST.develop, note: '미니게임', run: () => api().play('menu') }
        break
      case 'counter':
        action = g.month.helped
          ? { label: '이번 달은 서빙을 돕는 중이에요', disabled: true, run: () => {} }
          : { label: '직접 서빙 돕기', energy: ENERGY_COST.serve, note: '미니게임', run: () => api().play('serve') }
        break
      case 'shelf':
        action = { label: '재료 창고 열기', note: '발주', run: () => api().open({ id: 'order' }) }
        break
      case 'sign':
        action = { label: '전단지 돌리기', energy: ENERGY_COST.promo, note: `${PROMO_COST}만 · 퀴즈`, run: () => api().play('promo') }
        break
      case 'showcase':
        action = { label: '메뉴판 바꾸기', run: () => api().open({ id: 'menu' }) }
        break
      default:
        break
    }
    if (!action) continue
    const r = footprint(p)
    const rect = { x0: r.x - w / 2, z0: r.y - h / 2, x1: r.x + r.w - w / 2, z1: r.y + r.h - h / 2 }
    const cx = (rect.x0 + rect.x1) / 2
    const cz = (rect.z0 + rect.z1) / 2
    list.push({ x: cx, z: cz, rect, reach: 0.62, target: { id: 'furniture:' + p.uid, pos: [cx, 1.65, cz], ...action } })
  }

  const entry = entryCell(w, h)
  const [dx, dz] = cellToWorld(w, h, entry.x, entry.y)
  list.push({
    x: dx,
    z: dz + 0.5,
    reach: 0.95,
    target: { id: 'door', label: '마을로 나가기', pos: [dx, 1.5, dz + 0.6], run: () => api().go('town') },
  })
  return list
}

/** 대상에서 (px, pz)와 가장 가까운 점. 사람은 서 있는 자리, 가구는 사각형 테두리 위의 점이에요. */
function closestPoint(spot: Hotspot, px: number, pz: number): [number, number] {
  if (!spot.rect) return [spot.x, spot.z]
  return [Math.min(spot.rect.x1, Math.max(spot.rect.x0, px)), Math.min(spot.rect.z1, Math.max(spot.rect.z0, pz))]
}

/** 다른 대상이 이만큼은 더 가까워야 고른 대상을 바꿉니다(이웃한 두 곳 사이에서 표식이 깜빡이지 않게). */
const KEEP = 0.15

/**
 * 손이 닿는 곳 중 하나를 고릅니다. 가까울수록, 그리고 바라보는 쪽에 있을수록 먼저 골라요.
 * facing을 주면 바라보는 방향을, currentId를 주면 지금 고른 대상을 조금 더 붙잡아 둡니다.
 */
export function nearestHotspot(
  spots: Hotspot[],
  px: number,
  pz: number,
  facing?: number,
  currentId?: string | null,
): Hotspot | null {
  const fx = facing === undefined ? 0 : Math.sin(facing)
  const fz = facing === undefined ? 0 : Math.cos(facing)
  let best: Hotspot | null = null
  let bestScore = Infinity
  let current: Hotspot | null = null
  let currentScore = Infinity
  for (const s of spots) {
    const d = distanceTo(s, px, pz)
    if (d > s.reach) continue
    // 사람은 가구보다 조금 우선합니다(가구 옆에 서 있는 직원을 고르기 쉽게).
    let score = s.rect ? d : d - 0.35
    if (facing !== undefined) {
      // 등 뒤의 대상보다 바라보는 쪽의 대상을 고릅니다.
      let [tx, tz] = closestPoint(s, px, pz)
      if (Math.hypot(tx - px, tz - pz) < 1e-3) [tx, tz] = [s.x, s.z]
      const len = Math.hypot(tx - px, tz - pz)
      if (len > 1e-3) score -= 0.25 * ((fx * (tx - px) + fz * (tz - pz)) / len)
    }
    if (currentId && s.target.id === currentId) {
      current = s
      currentScore = score
    }
    if (score < bestScore) {
      best = s
      bestScore = score
    }
  }
  // 지금 고른 대상이 아직 손 닿는 곳에 있으면, 다른 대상이 확실히 더 가까울 때만 바꿉니다.
  if (current && bestScore > currentScore - KEEP) return current
  return best
}

/**
 * 화면을 눌렀을 때 그 자리에 보이는 대상. 대상마다 땅 위의 상자(사람은 몸통, 가구는 가구 크기)를
 * 화면에 비춰 보고, 누른 점을 품은 상자 중 가장 작은 것(가구 앞에 선 사람 등)을 고릅니다.
 * toScreen은 3D 점을 화면 픽셀로 바꿔 주는 함수예요.
 */
export function hotspotAt(
  spots: Hotspot[],
  sx: number,
  sy: number,
  toScreen: (x: number, y: number, z: number) => [number, number],
): Hotspot | null {
  let best: Hotspot | null = null
  let bestArea = Infinity
  for (const s of spots) {
    const box =
      s.pick ??
      (s.rect
        ? { ...s.rect, top: 1.1 }
        : { x0: s.x - 0.35, z0: s.z - 0.35, x1: s.x + 0.35, z1: s.z + 0.35, top: s.target.pos[1] - 0.15 })
    let l = Infinity
    let r = -Infinity
    let t = Infinity
    let b = -Infinity
    for (const x of [box.x0, box.x1]) {
      for (const z of [box.z0, box.z1]) {
        for (const y of [0, box.top]) {
          const [px, py] = toScreen(x, y, z)
          l = Math.min(l, px)
          r = Math.max(r, px)
          t = Math.min(t, py)
          b = Math.max(b, py)
        }
      }
    }
    // 손가락은 마우스 끝보다 굵으니 상자를 조금 넉넉히 봅니다.
    const pad = 6
    if (sx < l - pad || sx > r + pad || sy < t - pad || sy > b + pad) continue
    const area = (r - l) * (b - t)
    if (area < bestArea) {
      best = s
      bestArea = area
    }
  }
  return best
}
