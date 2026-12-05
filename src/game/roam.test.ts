import { describe, expect, it } from 'vitest'
import { makeBody, NPC_R, PLAYER_R, walkStep, type Body } from '../engine/scene/crowd'
import { asideCell, busyCells, cellAt, makeMover, pathCells, ptOf, startRoute, stepMover, straighten, turnBack, type Nav } from './roam'

/** '#' = 가구, '.' = 빈 칸으로 그린 지도 */
function nav(rows: string[]): Nav {
  const w = rows[0].length
  const h = rows.length
  const occ = new Int16Array(w * h).fill(-1)
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && (occ[y * w + x] = 0)))
  return { w, h, occ }
}

const gap = (a: Body, b: Body) => Math.hypot(a.x - b.x, a.z - b.z)
const DT = 1 / 60

describe('길 찾기', () => {
  const map = nav(['.....', '.###.', '.....'])

  it('가구를 돌아서 간다', () => {
    const path = pathCells(map, { x: 2, y: 0 }, { x: 2, y: 2 })!
    expect(path).toHaveLength(6)
    expect(path.at(-1)).toEqual({ x: 2, y: 2 })
    for (const c of path) expect(map.occ[c.y * map.w + c.x]).toBe(-1)
  })

  it('다른 사람이 선 칸은 피해 가고, 길이 없으면 null', () => {
    const left = new Set([1 * 5 + 0])
    const path = pathCells(map, { x: 0, y: 0 }, { x: 0, y: 2 }, left)!
    expect(path.some((c) => c.x === 4 && c.y === 1)).toBe(true)
    expect(pathCells(map, { x: 0, y: 0 }, { x: 0, y: 2 }, new Set([5, 9]))).toBeNull()
  })
})

describe('걷는 사람', () => {
  const hall = nav(['.......'])

  it('서 있는 대표 앞에서 멈추고 겹치지 않는다', () => {
    const player = makeBody(ptOf(hall, { x: 4, y: 0 }).x, 0, PLAYER_R)
    const m = makeMover(makeBody(ptOf(hall, { x: 0, y: 0 }).x, 0))
    startRoute(m, [ptOf(hall, { x: 6, y: 0 })])
    const bodies = new Set([player, m.body])
    let last = ''
    for (let i = 0; i < 600; i++) {
      last = stepMover(m, DT, 1.5, bodies)
      expect(gap(m.body, player)).toBeGreaterThanOrEqual(NPC_R + PLAYER_R)
    }
    expect(last).toBe('wait')
    expect(m.stuck).toBeGreaterThan(1)
  })

  it('막히면 왔던 길로 되돌아가 출발점에 닿는다', () => {
    const player = makeBody(ptOf(hall, { x: 4, y: 0 }).x, 0, PLAYER_R)
    const start = ptOf(hall, { x: 0, y: 0 })
    const m = makeMover(makeBody(start.x, 0))
    startRoute(
      m,
      [1, 2, 3, 4, 5, 6].map((x) => ptOf(hall, { x, y: 0 })),
    )
    const bodies = new Set([player, m.body])
    for (let i = 0; i < 300; i++) stepMover(m, DT, 1.5, bodies)
    turnBack(m)
    let step = ''
    for (let i = 0; i < 600 && step !== 'done'; i++) step = stepMover(m, DT, 1.5, bodies)
    expect(step).toBe('done')
    expect(m.body.x).toBeCloseTo(start.x)
  })

  it('마주 오는 두 사람도 겹치지 않는다', () => {
    const a = makeMover(makeBody(ptOf(hall, { x: 0, y: 0 }).x, 0))
    const b = makeMover(makeBody(ptOf(hall, { x: 6, y: 0 }).x, 0))
    startRoute(a, [ptOf(hall, { x: 6, y: 0 })])
    startRoute(b, [ptOf(hall, { x: 0, y: 0 })])
    const bodies = new Set([a.body, b.body])
    for (let i = 0; i < 600; i++) {
      stepMover(a, DT, 1.5, bodies)
      stepMover(b, DT, 1.2, bodies)
      expect(gap(a.body, b.body)).toBeGreaterThanOrEqual(NPC_R * 2)
    }
  })
})

describe('대표의 걸음', () => {
  const free = () => true

  it('사람을 뚫고 지나가지 못하고, 밀고 있는 상대를 알려 준다', () => {
    const npc = makeBody(0, 0)
    const me = makeBody(-2, 0, PLAYER_R)
    const pos = { x: -2, z: 0 }
    const bodies = new Set([npc, me])
    let pushed: Body | null = null
    for (let i = 0; i < 300; i++) {
      pushed = walkStep(pos, me, 3.6 * DT, 0, free, bodies)
      expect(gap(me, npc)).toBeGreaterThanOrEqual(NPC_R + PLAYER_R - 1e-6)
    }
    expect(pushed).toBe(npc)
    expect(pos.x).toBeLessThan(0)
  })

  it('비스듬히 걸으면 옆으로 미끄러져 돌아간다', () => {
    const npc = makeBody(0, 0)
    const me = makeBody(-2, 0.15, PLAYER_R)
    const pos = { x: -2, z: 0.15 }
    const bodies = new Set([npc, me])
    for (let i = 0; i < 300; i++) {
      walkStep(pos, me, 3.6 * DT, 0.4 * DT, free, bodies)
      expect(gap(me, npc)).toBeGreaterThanOrEqual(NPC_R + PLAYER_R - 1e-6)
    }
    expect(pos.x).toBeGreaterThan(1)
  })

  it('이미 닿아 있어도 멀어지는 쪽으로는 언제나 걸을 수 있다', () => {
    const npc = makeBody(0, 0)
    const me = makeBody(0.3, 0, PLAYER_R)
    const pos = { x: 0.3, z: 0 }
    walkStep(pos, me, 0.06, 0, free, new Set([npc, me]))
    expect(pos.x).toBeCloseTo(0.36)
  })
})

describe('비켜서기', () => {
  it('넓은 곳에서는 옆으로, 좁은 통로에서는 뒤로 비킨다', () => {
    const room = nav(['...', '...', '...'])
    const from = ptOf(room, { x: 0, y: 1 })
    const side = asideCell(room, { x: 1, y: 1 }, from, new Set())!
    expect(side.x).toBe(1)
    expect(side.y).not.toBe(1)

    const hall = nav(['.....'])
    expect(asideCell(hall, { x: 2, y: 0 }, ptOf(hall, { x: 1, y: 0 }), new Set())).toEqual({ x: 3, y: 0 })
  })

  it('비킬 칸에 다른 사람이 있으면 그 칸은 고르지 않는다', () => {
    const hall = nav(['.....'])
    const other = makeBody(ptOf(hall, { x: 3, y: 0 }).x, 0)
    const busy = busyCells(hall, [other])
    expect(asideCell(hall, { x: 2, y: 0 }, ptOf(hall, { x: 1, y: 0 }), busy)).toBeNull()
    expect(cellAt(hall, other.x, other.z)).toEqual({ x: 3, y: 0 })
  })
})

describe('길 펴기', () => {
  it('곧장 갈 수 있으면 꺾이는 곳만 남기고, 가구는 돌아간다', () => {
    const room = nav(['.....', '.###.', '.....'])
    const clear = (x: number, z: number) => {
      const c = cellAt(room, x, z)
      return Math.abs(x) <= 2.5 && Math.abs(z) <= 1.5 && room.occ[c.y * room.w + c.x] === -1
    }
    const from = ptOf(room, { x: 0, y: 0 })
    const cells = pathCells(room, { x: 0, y: 0 }, { x: 4, y: 0 })!
    // 같은 줄은 한 번에 갑니다.
    expect(straighten(from, cells.map((c) => ptOf(room, c)), clear)).toEqual([ptOf(room, { x: 4, y: 0 })])
    // 가구 너머로는 가로지르지 않습니다.
    const around = pathCells(room, { x: 0, y: 0 }, { x: 2, y: 2 })!.map((c) => ptOf(room, c))
    const bent = straighten(from, around, clear)
    expect(bent.length).toBeGreaterThan(1)
    expect(bent.at(-1)).toEqual(ptOf(room, { x: 2, y: 2 }))
  })
})
