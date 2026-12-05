// 가게 안을 걸어 다니는 사람들(직원·손님·로봇)의 길 찾기와 한 걸음 규칙.
// 화면과 무관한 계산이라 테스트로 "겹치지 않는다 · 갇히지 않는다"를 확인합니다.
import { cellToWorld } from '../engine/scene/coords'
import { hitBody, type Body } from '../engine/scene/crowd'
import type { Cell } from '../engine/sim/layout'

/** 걸을 수 있는 칸 지도. occ[i] === -1이면 빈 칸입니다. */
export interface Nav {
  w: number
  h: number
  occ: Int16Array
}

export interface Pt {
  x: number
  z: number
}

export const ptOf = (nav: Nav, c: Cell): Pt => {
  const [x, z] = cellToWorld(nav.w, nav.h, c.x, c.y)
  return { x, z }
}

/** 좌표가 속한 칸(매장 밖이면 가장 가까운 가장자리 칸) */
export const cellAt = (nav: Nav, x: number, z: number): Cell => ({
  x: Math.min(nav.w - 1, Math.max(0, Math.floor(x + nav.w / 2))),
  y: Math.min(nav.h - 1, Math.max(0, Math.floor(z + nav.h / 2))),
})

const idx = (nav: Nav, c: Cell) => c.y * nav.w + c.x
export const isFree = (nav: Nav, c: Cell) => c.x >= 0 && c.y >= 0 && c.x < nav.w && c.y < nav.h && nav.occ[idx(nav, c)] === -1

const STEPS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

/**
 * from에서 to까지 가구를 피해 가는 칸들(from은 빼고 to는 넣음). 길이 없으면 null.
 * avoid에 든 칸(다른 사람이 서 있는 칸)도 피해 갑니다.
 */
export function pathCells(nav: Nav, from: Cell, to: Cell, avoid?: Set<number>): Cell[] | null {
  const { w, h } = nav
  const open = (i: number) => nav.occ[i] === -1 && !avoid?.has(i)
  const goal = idx(nav, to)
  const start = idx(nav, from)
  if (!isFree(nav, to) || avoid?.has(goal)) return null
  if (start === goal) return []
  // 도착 칸에서 거꾸로 퍼져 나가, 출발 칸에서 "다음 칸"을 따라가면 됩니다.
  const next = new Int32Array(w * h).fill(-1)
  const seen = new Uint8Array(w * h)
  const queue = [goal]
  seen[goal] = 1
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]
    const cx = cur % w
    const cy = (cur - cx) / w
    for (const [dx, dy] of STEPS) {
      const x = cx + dx
      const y = cy + dy
      if (x < 0 || y < 0 || x >= w || y >= h) continue
      const n = y * w + x
      if (seen[n]) continue
      // 출발 칸은 가구 옆 자리처럼 막힌 칸이어도 됩니다.
      if (n !== start && !open(n)) continue
      seen[n] = 1
      next[n] = cur
      if (n === start) {
        const path: Cell[] = []
        for (let c = next[start]; c !== -1; c = next[c]) path.push({ x: c % w, y: Math.floor(c / w) })
        return path
      }
      queue.push(n)
    }
  }
  return null
}

/** 다른 사람이 서 있는 칸들(길을 짤 때 피해 가려고) */
export function busyCells(nav: Nav, bodies: Iterable<Body>, self?: Body | null): Set<number> {
  const busy = new Set<number>()
  for (const b of bodies) {
    if (b === self || b.r <= 0) continue
    if (Math.abs(b.x) > nav.w / 2 || Math.abs(b.z) > nav.h / 2) continue
    busy.add(idx(nav, cellAt(nav, b.x, b.z)))
  }
  return busy
}

/** (x, z)에서 가까운 순서로 빈 칸을 n개까지 */
export function freeCellsNear(nav: Nav, x: number, z: number, n: number): Cell[] {
  const cells: { c: Cell; d: number }[] = []
  for (let cy = 0; cy < nav.h; cy++) {
    for (let cx = 0; cx < nav.w; cx++) {
      const c = { x: cx, y: cy }
      if (!isFree(nav, c)) continue
      const p = ptOf(nav, c)
      cells.push({ c, d: Math.hypot(p.x - x, p.z - z) })
    }
  }
  return cells
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map((e) => e.c)
}

/**
 * 밀렸을 때 비켜 설 옆 칸. 미는 사람(from)의 반대쪽이나 옆쪽 빈 칸 중에서 고르고, 옆쪽을 더 좋아합니다
 * (옆으로 비켜야 길이 열리니까요). 비킬 곳이 없으면 null.
 */
export function asideCell(nav: Nav, at: Cell, from: Pt, busy: Set<number>): Cell | null {
  const here = ptOf(nav, at)
  let ux = here.x - from.x
  let uz = here.z - from.z
  const len = Math.hypot(ux, uz) || 1
  ux /= len
  uz /= len
  let best: Cell | null = null
  let bestScore = -Infinity
  for (const [dx, dy] of STEPS) {
    const c = { x: at.x + dx, y: at.y + dy }
    if (!isFree(nav, c) || busy.has(idx(nav, c))) continue
    const along = dx * ux + dy * uz
    // 미는 사람 쪽으로는 가지 않습니다.
    if (along < -0.5) continue
    const p = ptOf(nav, c)
    const score = (Math.abs(along) <= 0.5 ? 10 : 0) + Math.hypot(p.x - from.x, p.z - from.z)
    if (score > bestScore) {
      best = c
      bestScore = score
    }
  }
  return best
}

/**
 * 칸 중심을 하나하나 밟으면 지그재그로 걷게 되니, 곧장 갈 수 있는 칸은 건너뛰어 꺾이는 곳만 남깁니다.
 * clear(x, z)는 그 자리에 설 수 있는지예요. 선분 위를 촘촘히 짚어 보며 확인해요.
 */
export function straighten(from: Pt, pts: Pt[], clear: (x: number, z: number) => boolean): Pt[] {
  const open = (a: Pt, b: Pt) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1))
    for (let i = 1; i <= n; i++) {
      const t = i / n
      if (!clear(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false
    }
    return true
  }
  const out: Pt[] = []
  let at = from
  let i = 0
  while (i < pts.length) {
    // 지금 자리에서 곧장 갈 수 있는 가장 먼 점을 찾습니다.
    let far = i
    for (let j = pts.length - 1; j > i; j--) {
      if (open(at, pts[j])) {
        far = j
        break
      }
    }
    out.push(pts[far])
    at = pts[far]
    i = far + 1
  }
  return out
}

// ───────── 걷기 ─────────

export interface Mover {
  body: Body
  facing: number
  /** 앞으로 갈 길 */
  route: Pt[]
  /** 지나온 길(출발점부터). 막히면 이 길로 되돌아갑니다. */
  trail: Pt[]
  /** 길이 막혀 서 있던 시간(초) */
  stuck: number
}

export function makeMover(body: Body, facing = 0): Mover {
  return { body, facing, route: [], trail: [], stuck: 0 }
}

export function startRoute(m: Mover, route: Pt[]): void {
  m.trail = [{ x: m.body.x, z: m.body.z }]
  m.route = route
  m.stuck = 0
}

/** 왔던 길로 되돌아갑니다. 한 번 더 부르면 원래 가던 길로 다시 갑니다. */
export function turnBack(m: Mover): void {
  const back = m.trail.slice().reverse()
  m.trail = m.route.slice().reverse()
  m.route = back
  m.stuck = 0
}

/** 바라보는 방향을 want 쪽으로 부드럽게 돌립니다. */
export function turnTo(m: Mover, want: number, dt: number, rate = 9): void {
  let diff = want - m.facing
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2
  m.facing += diff * Math.min(1, dt * rate)
}

export type Step = 'walk' | 'wait' | 'done'

/** 사람 사이에 두는 틈. 이만큼 떨어져서 멈춥니다. */
const GAP = 0.06

/**
 * 길을 따라 한 걸음. 앞에 누가 있으면 들어가지 않고 기다립니다('wait').
 * 길을 다 갔으면 'done'.
 */
export function stepMover(m: Mover, dt: number, speed: number, bodies: Iterable<Body>): Step {
  const b = m.body
  while (m.route.length > 0) {
    const t = m.route[0]
    const dx = t.x - b.x
    const dz = t.z - b.z
    const d = Math.hypot(dx, dz)
    if (d < 0.02) {
      b.x = t.x
      b.z = t.z
      m.trail.push(m.route.shift()!)
      continue
    }
    const step = Math.min(d, speed * dt)
    const nx = b.x + (dx / d) * step
    const nz = b.z + (dz / d) * step
    turnTo(m, Math.atan2(dx, dz), dt)
    if (hitBody(bodies, nx, nz, b.r, b.x, b.z, b, GAP)) {
      m.stuck += dt
      return 'wait'
    }
    b.x = nx
    b.z = nz
    m.stuck = 0
    return 'walk'
  }
  return 'done'
}
