// 가구 배치와 동선 계산. 3D와 무관한 순수 함수라 테스트·봇 시뮬레이션에서도 그대로 씁니다.
import { furnitureById } from '../../data'
import type { FurnitureKind, Placed } from '../types'

export interface Cell {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface LayoutAnalysis {
  /** 손님이 문에서 카운터까지 갈 수 있는지 */
  entryOpen: boolean
  /** 실제로 손님을 받을 수 있는 좌석 수 */
  seats: number
  totalSeats: number
  windowSeats: number
  /** 길이 막혀 좌석으로 인정되지 않는 테이블 */
  blocked: string[]
  serveEff: number
  makeEff: number
  avgServeDist: number
  makeDist: number
  ambience: number
  priceBonus: number
  trustBonus: number
  crowd: number
  staffRest: number
  dessertBoost: number
  /** 화면에 그릴 동선 */
  paths: { serve: Cell[][]; make: Cell[][]; customer: Cell[] }
  warnings: string[]
}

const SEAT_KINDS: FurnitureKind[] = ['table2', 'table4', 'sofa']

export function footprint(p: Placed): Rect {
  const def = furnitureById[p.defId]
  return p.rot === 1 ? { x: p.x, y: p.y, w: def.h, h: def.w } : { x: p.x, y: p.y, w: def.w, h: def.h }
}

/** 문 바로 안쪽 칸. 여기에는 가구를 둘 수 없습니다. */
export function entryCell(w: number, h: number): Cell {
  return { x: Math.floor(w / 2), y: h - 1 }
}

/** 칸마다 가구 번호(-1 = 빈 칸)를 담은 배열 */
export function occupancy(w: number, h: number, placed: Placed[]): Int16Array {
  const occ = new Int16Array(w * h).fill(-1)
  placed.forEach((p, i) => {
    const r = footprint(p)
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) if (x >= 0 && y >= 0 && x < w && y < h) occ[y * w + x] = i
  })
  return occ
}

export function canPlace(w: number, h: number, placed: Placed[], candidate: Placed): boolean {
  const r = footprint(candidate)
  if (r.x < 0 || r.y < 0 || r.x + r.w > w || r.y + r.h > h) return false
  const entry = entryCell(w, h)
  if (entry.x >= r.x && entry.x < r.x + r.w && entry.y >= r.y && entry.y < r.y + r.h) return false
  const occ = occupancy(
    w,
    h,
    placed.filter((p) => p.uid !== candidate.uid),
  )
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (occ[y * w + x] !== -1) return false
  return true
}

/** 가구에 붙어 있는 빈 칸(직원·손님이 서는 자리) */
export function accessCells(w: number, h: number, occ: Int16Array, p: Placed): Cell[] {
  const r = footprint(p)
  const cells: Cell[] = []
  const push = (x: number, y: number) => {
    if (x >= 0 && y >= 0 && x < w && y < h && occ[y * w + x] === -1) cells.push({ x, y })
  }
  for (let x = r.x; x < r.x + r.w; x++) {
    push(x, r.y - 1)
    push(x, r.y + r.h)
  }
  for (let y = r.y; y < r.y + r.h; y++) {
    push(r.x - 1, y)
    push(r.x + r.w, y)
  }
  return cells
}

interface Field {
  dist: Int32Array
  parent: Int32Array
}

const FAR = 1 << 29

function bfs(w: number, h: number, occ: Int16Array, sources: Cell[]): Field {
  const dist = new Int32Array(w * h).fill(FAR)
  const parent = new Int32Array(w * h).fill(-1)
  const queue: number[] = []
  for (const s of sources) {
    const i = s.y * w + s.x
    if (occ[i] !== -1 || dist[i] === 0) continue
    dist[i] = 0
    queue.push(i)
  }
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]
    const cx = cur % w
    const cy = (cur - cx) / w
    const next = [
      cx > 0 ? cur - 1 : -1,
      cx < w - 1 ? cur + 1 : -1,
      cy > 0 ? cur - w : -1,
      cy < h - 1 ? cur + w : -1,
    ]
    for (const n of next) {
      if (n < 0 || occ[n] !== -1 || dist[n] !== FAR) continue
      dist[n] = dist[cur] + 1
      parent[n] = cur
      queue.push(n)
    }
  }
  return { dist, parent }
}

function nearest(w: number, field: Field, cells: Cell[]): { cell: Cell; dist: number } | null {
  let best: { cell: Cell; dist: number } | null = null
  for (const c of cells) {
    const d = field.dist[c.y * w + c.x]
    if (d < FAR && (!best || d < best.dist)) best = { cell: c, dist: d }
  }
  return best
}

function trace(w: number, field: Field, to: Cell): Cell[] {
  const path: Cell[] = []
  let cur = to.y * w + to.x
  while (cur !== -1) {
    path.push({ x: cur % w, y: Math.floor(cur / w) })
    cur = field.parent[cur]
  }
  return path
}

/** 두 칸 사이 최단 경로(가구를 피해 감). 길이 없으면 null */
export function findPath(w: number, h: number, placed: Placed[], from: Cell, to: Cell): Cell[] | null {
  const occ = occupancy(w, h, placed)
  if (occ[from.y * w + from.x] !== -1 || occ[to.y * w + to.x] !== -1) return null
  const field = bfs(w, h, occ, [to])
  if (field.dist[from.y * w + from.x] >= FAR) return null
  return trace(w, field, from)
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function analyzeLayout(w: number, h: number, placed: Placed[]): LayoutAnalysis {
  const occ = occupancy(w, h, placed)
  const kindOf = (p: Placed) => furnitureById[p.defId].kind
  const of = (kind: FurnitureKind) => placed.filter((p) => kindOf(p) === kind)
  const access = (list: Placed[]) => list.flatMap((p) => accessCells(w, h, occ, p))
  const warnings: string[] = []

  const machines = of('machine')
  const shelves = of('shelf')
  const counters = of('counter')
  const tables = placed.filter((p) => SEAT_KINDS.includes(kindOf(p)))

  const entry = entryCell(w, h)
  const fromEntry = bfs(w, h, occ, [entry])
  const fromMachine = bfs(w, h, occ, access(machines))
  const fromShelf = bfs(w, h, occ, access(shelves))

  // 손님 동선: 문 → 카운터
  const counterHit = nearest(w, fromEntry, access(counters))
  const entryOpen = counterHit !== null
  if (!entryOpen) warnings.push('손님이 문에서 카운터까지 갈 수 없어요.')

  // 서빙 동선: 제조대 → 각 테이블
  let seats = 0
  let totalSeats = 0
  let windowSeats = 0
  let distSum = 0
  const blocked: string[] = []
  const servePaths: Cell[][] = []
  for (const t of tables) {
    const def = furnitureById[t.defId]
    const n = def.seats ?? 0
    totalSeats += n
    const cells = accessCells(w, h, occ, t)
    const hit = nearest(w, fromMachine, cells)
    const customerCanReach = nearest(w, fromEntry, cells) !== null
    if (!hit || !customerCanReach) {
      blocked.push(t.uid)
      continue
    }
    seats += n
    distSum += hit.dist * n
    if (footprint(t).y === 0) windowSeats += n
    servePaths.push(trace(w, fromMachine, hit.cell))
  }
  if (blocked.length > 0) warnings.push(`길이 막힌 테이블이 ${blocked.length}개 있어요.`)
  const avgServeDist = seats > 0 ? distSum / seats : 0
  const serveEff = seats > 0 ? clamp(1.2 - 0.06 * avgServeDist, 0.6, 1.2) : 1

  // 제작 동선: 재료 선반 → 제조대 → 카운터
  const makePaths: Cell[][] = []
  const shelfToMachine = nearest(w, fromShelf, access(machines))
  const machineToCounter = nearest(w, fromMachine, access(counters))
  let makeDist = 0
  let makeEff = 0.6
  if (shelfToMachine && machineToCounter) {
    makeDist = shelfToMachine.dist + machineToCounter.dist
    makeEff = clamp(1.2 - 0.08 * makeDist, 0.6, 1.2)
    makePaths.push(trace(w, fromShelf, shelfToMachine.cell), trace(w, fromMachine, machineToCounter.cell))
  } else {
    warnings.push('재료 선반 → 제조대 → 카운터 길이 끊겼어요.')
  }

  // 분위기: 장식 + 창가 좌석 - 혼잡
  let deco = 0
  let staffRest = 0
  let dessertBoost = 0
  let occupiedCells = 0
  for (const p of placed) {
    const def = furnitureById[p.defId]
    deco += def.ambience ?? 0
    staffRest += def.staffRest ?? 0
    dessertBoost += def.dessertBoost ?? 0
    occupiedCells += def.w * def.h
  }
  const crowd = occupiedCells / (w * h)
  const crowdPenalty = Math.max(0, crowd - 0.5) * 40
  if (crowdPenalty > 0) warnings.push('가구가 너무 많아 답답해요.')
  const ambience = Math.min(deco, 18) + windowSeats * 0.5 - crowdPenalty

  return {
    entryOpen,
    seats,
    totalSeats,
    windowSeats,
    blocked,
    serveEff,
    makeEff,
    avgServeDist,
    makeDist,
    ambience,
    priceBonus: clamp(ambience * 0.008, -0.05, 0.15),
    trustBonus: clamp(ambience / 10, -1, 1.5),
    crowd,
    staffRest: Math.min(staffRest, 6),
    dessertBoost: Math.min(dessertBoost, 0.5),
    paths: {
      serve: servePaths,
      make: makePaths,
      customer: counterHit ? trace(w, fromEntry, counterHit.cell) : [],
    },
    warnings,
  }
}

/** 새 가구를 둘 수 있는 첫 빈자리를 찾습니다(상점 구매·봇 용). 창가(위쪽)부터 훑습니다. */
export function findFreeSpot(w: number, h: number, placed: Placed[], defId: string, uid: string): Placed | null {
  for (const rot of [0, 1] as const) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const cand: Placed = { uid, defId, x, y, rot }
        if (canPlace(w, h, placed, cand)) return cand
      }
    }
  }
  return null
}

/** 처음 가게를 열 때의 기본 배치. 주방은 문 쪽 벽에, 테이블은 제조대에서 가까운 곳에 둡니다. */
export function starterLayout(w: number, h: number, uid: () => string): Placed[] {
  const midX = Math.floor(w / 2)
  const y0 = Math.max(0, h - 6)
  return [
    { uid: uid(), defId: 'machine', x: 1, y: h - 3, rot: 0 },
    { uid: uid(), defId: 'shelf', x: 0, y: h - 3, rot: 0 },
    { uid: uid(), defId: 'counter', x: 1, y: h - 1, rot: 0 },
    { uid: uid(), defId: 'ceo-desk', x: w - 2, y: h - 2, rot: 0 },
    { uid: uid(), defId: 'sign', x: midX + 1, y: h - 1, rot: 0 },
    { uid: uid(), defId: 'table2', x: 1, y: y0, rot: 0 },
    { uid: uid(), defId: 'table2', x: 3, y: y0, rot: 0 },
    { uid: uid(), defId: 'table2', x: 5, y: y0 + 1, rot: 0 },
  ]
}
