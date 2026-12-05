// 가게 안에서 움직이는 사람들: 직원은 일하러 오가고, 손님은 들어와 앉았다 나가고, 서빙 로봇은 돌아다닙니다.
// 누가 어디에 서는지는 cast.ts가 정하고, 여기서는 그 자리를 "집"으로 삼아 걸어 다니게 합니다.
// 걷는 규칙(길 찾기 · 앞사람 기다리기 · 되돌아가기 · 비켜서기)은 roam.ts에 있어요.
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Group } from 'three'
import { employeeById, furnitureById } from '../data'
import type { Mood } from '../engine/art/animals'
import { customerLook } from '../engine/art/customers'
import { Bubble, Character, Marker, type Doing } from '../engine/scene/Character'
import { placedCenter } from '../engine/scene/coords'
import { crowd, NPC_R, useBody, type Body } from '../engine/scene/crowd'
import { accessCells, entryCell, type Cell } from '../engine/sim/layout'
import type { AvatarLook, FurnitureKind, GameState } from '../engine/types'
import { visitorIcon, type Cast, type Stand } from './cast'
import {
  asideCell,
  busyCells,
  cellAt,
  freeCellsNear,
  makeMover,
  pathCells,
  ptOf,
  startRoute,
  stepMover,
  turnBack,
  turnTo,
  type Mover,
  type Nav,
  type Pt,
} from './roam'
import { frozen, usePaused } from './walk'

const WALK = 1.5
/** 걷다가 대표에게 이만큼(초) 밀리면 왔던 길로 되돌아갑니다. */
const PUSH_BACK = 0.25
/** 서 있다가 대표에게 이만큼(초) 밀리면 옆 칸으로 비켜섭니다. */
const PUSH_ASIDE = 0.4
/** 대표가 이 거리 안으로 오면 하던 일을 멈추고 바라봅니다. */
const NOTICE = 1.15
/** 바라보며 멈춰 있는 시간(초). 이만큼 지나면 다시 하던 일을 합니다. */
const GREET = 2.5

const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo)
const angleTo = (from: Pt, to: Pt) => Math.atan2(to.x - from.x, to.z - from.z)

/** 일하러 다녀올 곳: 서는 칸, 바라볼 곳, 그리고 가는 길 · 도착해서 · 돌아오는 길에 하는 일 */
interface Errand {
  cell: Cell
  look: Pt
  way?: Doing
  there?: Doing
  back?: Doing
  /** 도착해서 머무는 시간(초) 범위 */
  stay: [number, number]
}

/** 길이 막혔을 때의 공통 처리: 밀리거나 오래 기다리면 왔던 길로 되돌아갑니다. */
function yieldWay(m: Mover, patience: { v: number }): boolean {
  if (m.trail.length === 0) return false
  if (m.body.pushed < PUSH_BACK && m.stuck < patience.v) return false
  turnBack(m)
  m.body.pushed = 0
  patience.v = rand(1, 2.2)
  return true
}

function roamState(body: Body, home: Stand, homeDoing: Doing | undefined, pace: [number, number]) {
  return {
    m: makeMover(body, home.facing),
    doing: homeDoing,
    /** 지금 다녀오는 일 */
    errand: null as Errand | null,
    /** 일터로 가는 중인지(false면 돌아오는 중) */
    outbound: false,
    home: { x: home.x, z: home.z, facing: home.facing },
    wait: rand(1, pace[1]),
    idleFacing: home.facing,
    goalLook: null as Pt | null,
    patience: { v: rand(1, 2.2) },
    /** 대표를 바라보느라 멈추지 않는 시간(막 길을 비켜 준 직후) */
    hurry: 0,
    /** 대표를 바라보며 멈춰 있던 시간 */
    greet: 0,
    /** 손을 흔드는 남은 시간과, 이번 만남에 이미 인사했는지 */
    wave: 0,
    waved: false,
    walking: false,
  }
}
type RoamState = ReturnType<typeof roamState>

/** 집(서 있는 자리)과 일터를 오가는 사람. 직원·방문자·서빙 로봇이 같이 씁니다. */
function Roamer({
  id,
  home,
  nav,
  look,
  mood,
  robot,
  pick,
  homeDoing,
  pace,
  speed = WALK,
  wander = true,
  children,
}: {
  /** 말 걸 수 있는 대상이면 그 id(표식과 [E]가 따라옵니다) */
  id?: string
  home: Stand
  nav: Nav
  look?: AvatarLook
  mood?: Mood
  robot?: boolean
  /** 다음에 다녀올 곳을 고릅니다. 없으면 자리를 지킵니다. */
  pick?: () => Errand | undefined
  /** 제자리에서 하는 일(만드는 직원은 머신 앞에서 계속 만듭니다) */
  homeDoing?: Doing
  /** 집에서 쉬는 시간(초) 범위 */
  pace: [number, number]
  speed?: number
  /** false면 비켜선 자리에 그대로 머뭅니다(방문자). */
  wander?: boolean
  children?: ReactNode
}) {
  const ref = useRef<Group>(null)
  const body = useBody(home.x, home.z, NPC_R, id)
  const [walking, setWalking] = useState(false)
  const paused = usePaused()
  const [doing, setDoing] = useState<Doing | undefined>(homeDoing)
  const state = useRef<RoamState | null>(null)
  const live = useRef({ nav, pick, home, homeDoing })
  useEffect(() => {
    live.current = { nav, pick, home, homeDoing }
  })

  useFrame((_, delta) => {
    const group = ref.current
    if (!group) return
    const s = (state.current ??= roamState(body, home, homeDoing, pace))
    const { m } = s
    const b = m.body
    if (!frozen()) {
      const dt = Math.min(delta, 0.05)
      const { nav, pick, home, homeDoing } = live.current
      // 자리 배정이 바뀌면(새 직원이 오는 등) 새 자리를 집으로 삼습니다.
      if (wander && (home.x !== s.home.x || home.z !== s.home.z)) s.home = { x: home.x, z: home.z, facing: home.facing }
      const pl = crowd.player
      const near = pl ? Math.hypot(pl.x - b.x, pl.z - b.z) : Infinity
      const atHome = Math.hypot(b.x - s.home.x, b.z - s.home.z) < 0.05
      let moving = false
      let now: Doing | undefined
      s.hurry -= dt

      if (m.route.length > 0) {
        if (yieldWay(m, s.patience)) s.hurry = 1.6
        now = s.outbound ? s.errand?.way : s.errand?.back
        if (id && pl && near < NOTICE && s.hurry <= 0) {
          // 대표가 다가오면 멈춰 서서 바라봅니다(말 걸기 쉽게).
          turnTo(m, angleTo(b, pl), dt)
          s.greet += dt
          if (s.greet > GREET) {
            s.greet = 0
            s.hurry = 6
          }
        } else if (stepMover(m, dt, speed, crowd.bodies) === 'walk') {
          moving = true
        } else if (m.route.length === 0) {
          const home2 = Math.hypot(b.x - s.home.x, b.z - s.home.z) < 0.05
          const stay = s.errand?.stay ?? [1.6, 3.2]
          s.wait = home2 ? rand(pace[0], pace[1]) : rand(stay[0], stay[1])
          if (home2) {
            s.idleFacing = s.home.facing
            s.errand = null
          } else if (s.goalLook) s.idleFacing = angleTo(b, s.goalLook)
        }
      } else if (pl && b.pushed > PUSH_ASIDE) {
        // 서 있는데 대표가 계속 밀면 옆 칸으로 비켜섭니다.
        const here = cellAt(nav, b.x, b.z)
        const c = asideCell(nav, here, pl, busyCells(nav, crowd.bodies, b))
        b.pushed = 0
        if (c) {
          startRoute(m, [ptOf(nav, c)])
          s.goalLook = null
          s.errand = null
          s.hurry = 1.6
          s.wait = 2.5
          if (!wander) s.home = { ...ptOf(nav, c), facing: s.home.facing }
        }
      } else {
        const greeting = !!pl && near < NOTICE + 0.3
        turnTo(m, greeting ? angleTo(b, pl) : s.idleFacing, dt, 6)
        // 대표가 말을 걸러 오면 하던 일을 잠깐 멈추고, 처음 한 번은 손을 흔듭니다.
        if (greeting && !s.waved && id && mood !== 'tired') {
          s.waved = true
          s.wave = 1.4
        } else if (near > NOTICE + 2) s.waved = false
        s.wave -= dt
        now = greeting ? (s.wave > 0 ? 'wave' : undefined) : atHome ? homeDoing : s.errand?.there
        s.wait -= dt
        if (s.wait <= 0) {
          const here = cellAt(nav, b.x, b.z)
          const errand = atHome ? pick?.() : null
          const goal = atHome ? errand?.cell : cellAt(nav, s.home.x, s.home.z)
          const path = goal ? pathCells(nav, here, goal, busyCells(nav, crowd.bodies, b)) : null
          if (path && path.length > 0) {
            startRoute(
              m,
              path.map((c) => ptOf(nav, c)),
            )
            if (errand) {
              s.errand = errand
              s.goalLook = errand.look
              s.outbound = true
            } else {
              s.outbound = false
            }
          } else {
            s.wait = rand(2, 4)
          }
        }
      }
      if (moving !== s.walking) {
        s.walking = moving
        setWalking(moving)
      }
      if (now !== s.doing) {
        s.doing = now
        setDoing(now)
      }
    }
    group.position.set(b.x, 0, b.z)
    group.rotation.y = m.facing
  })

  return (
    <group ref={ref} position={[home.x, 0, home.z]} rotation={[0, home.facing, 0]}>
      <Character look={look} mood={mood} robot={robot} walking={walking && !paused} doing={doing}>
        {children}
      </Character>
    </group>
  )
}

type CustomerMode = 'sit' | 'stand' | 'walk' | 'gone'

function customerState(body: Body, seat: Stand) {
  return {
    m: makeMover(body, seat.facing),
    mode: 'sit' as CustomerMode,
    timer: rand(8, 70),
    /** 자리 옆에 서는 칸 */
    access: null as Pt | null,
    /** 자리에 앉거나 일어나는 짧은 동작(0 → 1) */
    hop: null as { t: number; sitting: boolean } | null,
    patience: { v: rand(1, 2.2) },
    scale: 1,
    /** 걷는 손님 수에 들어가 있는지 */
    counted: false,
  }
}
type CustomerState = ReturnType<typeof customerState>

/** 한꺼번에 걸어 다니는 손님 수. 가게가 걷는 사람으로 붐비지 않게 합니다. */
const gate = { walking: 0 }

/** 자리에 앉아 있다가 나가고, 조금 뒤 새 손님이 들어와 같은 자리에 앉습니다. */
function Customer({
  seat,
  nav,
  look: firstLook,
  mood,
  founder,
  cap,
}: {
  seat: Stand
  nav: Nav
  look: AvatarLook
  mood: Mood
  /** 대표 모습(새 손님이 대표와 헷갈리지 않게) */
  founder: AvatarLook
  /** 한꺼번에 걸어 다닐 수 있는 손님 수 */
  cap: number
}) {
  const ref = useRef<Group>(null)
  const body = useBody(seat.x, seat.z, 0)
  const [mode, setMode] = useState<CustomerMode>('sit')
  const paused = usePaused()
  const [look, setLook] = useState(firstLook)
  const state = useRef<CustomerState | null>(null)
  const live = useRef({ nav, seat, cap, founder })
  useEffect(() => {
    live.current = { nav, seat, cap, founder }
  })
  // 걷던 중에 화면에서 빠지면(달이 바뀌는 등) 문지기 수를 돌려놓습니다.
  useEffect(
    () => () => {
      if (state.current?.counted) gate.walking--
    },
    [],
  )

  useFrame((_, delta) => {
    const group = ref.current
    if (!group) return
    const s = (state.current ??= customerState(body, live.current.seat))
    const { m } = s
    const b = m.body
    const { nav, seat, cap } = live.current
    let next = s.mode
    if (!frozen()) {
      const dt = Math.min(delta, 0.05)
      const entry = entryCell(nav.w, nav.h)
      const doorX = entry.x - nav.w / 2 + 0.5
      const mat: Pt = { x: doorX, z: nav.h / 2 + 1.25 }

      if (s.hop) {
        s.hop.t += dt / 0.3
        if (s.hop.t >= 1) {
          if (s.hop.sitting) {
            b.r = 0
            b.x = seat.x
            b.z = seat.z
            next = 'sit'
            s.timer = rand(25, 75)
            gate.walking--
            s.counted = false
          } else {
            // 일어섰으면 문으로 나갑니다. 문 밖에서는 보도를 따라 옆으로 사라져요.
            const path =
              pathCells(nav, cellAt(nav, b.x, b.z), entry, busyCells(nav, crowd.bodies, b)) ?? pathCells(nav, cellAt(nav, b.x, b.z), entry)
            const side = Math.random() < 0.5 ? -1 : 1
            startRoute(m, [...(path ?? []).map((c) => ptOf(nav, c)), mat, { x: side * (nav.w / 2 + 1.7), z: nav.h / 2 + 1.4 }])
          }
          s.hop = null
        }
      } else if (s.mode === 'sit') {
        s.timer -= dt
        if (s.timer <= 0) {
          s.timer = rand(3, 8)
          // 자리 옆 빈 칸 중 문까지 길이 이어진 곳에 일어섭니다. 누가 서 있으면 조금 더 앉아 있어요.
          const spot = freeCellsNear(nav, seat.x, seat.z, 4)
            .map((c) => ptOf(nav, c))
            .find((p) => Math.hypot(p.x - seat.x, p.z - seat.z) < 1.3 && pathCells(nav, cellAt(nav, p.x, p.z), entry))
          const clear =
            spot && ![...crowd.bodies].some((o) => o !== b && o.r > 0 && Math.hypot(o.x - spot.x, o.z - spot.z) < o.r + NPC_R + 0.1)
          if (spot && clear && gate.walking < cap) {
            gate.walking++
            s.counted = true
            s.access = spot
            b.x = spot.x
            b.z = spot.z
            b.r = NPC_R
            s.hop = { t: 0, sitting: false }
            next = 'stand'
          }
        }
      } else if (s.mode === 'gone') {
        s.timer -= dt
        if (s.timer <= 0) {
          s.timer = rand(2, 5)
          const path = s.access ? pathCells(nav, entry, cellAt(nav, s.access.x, s.access.z)) : null
          if (path && gate.walking < cap) {
            // 새 손님이 보도 끝에서 걸어 들어옵니다.
            gate.walking++
            s.counted = true
            // 새로 들어오는 손님은 매번 새로 뽑은 모습이에요.
            setLook(customerLook(Math.random, live.current.founder))
            const side = Math.random() < 0.5 ? -1 : 1
            b.x = side * (nav.w / 2 + 1.7)
            b.z = nav.h / 2 + 1.4
            b.r = NPC_R
            m.facing = -side * (Math.PI / 2)
            startRoute(m, [mat, ptOf(nav, entry), ...path.map((c) => ptOf(nav, c))])
            next = 'stand'
          }
        }
      } else {
        yieldWay(m, s.patience)
        const step = stepMover(m, dt, WALK, crowd.bodies)
        next = step === 'walk' ? 'walk' : 'stand'
        if (step === 'done') {
          if (s.access && Math.hypot(b.x - s.access.x, b.z - s.access.z) < 0.05) {
            s.hop = { t: 0, sitting: true }
          } else {
            b.r = 0
            next = 'gone'
            s.timer = rand(4, 14)
            gate.walking--
            s.counted = false
          }
        }
      }
      // 나타나고 사라질 때는 작아졌다 커집니다.
      s.scale += ((next === 'gone' ? 0 : 1) - s.scale) * Math.min(1, dt * 12)
      if (next !== s.mode) {
        s.mode = next
        setMode(next)
      }
    }

    if (s.mode === 'sit') {
      group.position.set(seat.x, 0, seat.z)
      group.rotation.y = seat.facing
    } else if (s.hop && s.access) {
      // 자리 ↔ 옆 칸 사이를 부드럽게 옮깁니다.
      const k = s.hop.sitting ? s.hop.t : 1 - s.hop.t
      group.position.set(s.access.x + (seat.x - s.access.x) * k, Math.sin(k * Math.PI) * 0.14, s.access.z + (seat.z - s.access.z) * k)
      group.rotation.y = m.facing + (seat.facing - m.facing) * k
    } else {
      group.position.set(b.x, 0, b.z)
      group.rotation.y = m.facing
    }
    group.visible = s.scale > 0.03
    group.scale.setScalar(Math.max(0.03, s.scale))
  })

  return (
    <group ref={ref} position={[seat.x, 0, seat.z]} rotation={[0, seat.facing, 0]}>
      <Character look={look} mood={mood} walking={mode === 'walk' && !paused} seatY={mode === 'sit' ? seat.seatY : undefined} />
    </group>
  )
}

const TABLES: FurnitureKind[] = ['table2', 'table4', 'table6', 'sofa']
const STOCK: FurnitureKind[] = ['shelf', 'showcase']
const BAKE: FurnitureKind[] = ['oven', 'roaster']

function oneOf<T>(list: T[]): T | undefined {
  return list[Math.floor(Math.random() * list.length)]
}

export function ShopCrowd({ g, cast, nav }: { g: GameState; cast: Cast; nav: Nav }) {
  // 직원이 하는 일: 테이블로 서빙 · 테이블 닦기 · 선반에서 재료 꺼내기 · 오븐에서 굽기 · 바닥 청소
  const jobs = useMemo(() => {
    const beside = (kinds: FurnitureKind[], job: Omit<Errand, 'cell' | 'look'>): Errand[] =>
      g.furniture
        .filter((p) => kinds.includes(furnitureById[p.defId].kind))
        .flatMap((p) => {
          const [x, z] = placedCenter(nav.w, nav.h, p)
          return accessCells(nav.w, nav.h, nav.occ, p).map((cell) => ({ cell, look: { x, z }, ...job }))
        })
    const serve = beside(TABLES, { way: 'carry', there: 'serve', stay: [1.7, 2.4] })
    const wipe = beside(TABLES, { there: 'wipe', stay: [2.4, 3.8] })
    const fetch = beside(STOCK, { there: 'reach', back: 'carry', stay: [1.8, 2.8] })
    const bake = beside(BAKE, { there: 'work', back: 'carry', stay: [2.2, 3.4] })
    const entry = entryCell(nav.w, nav.h)
    const clean: Errand[] = []
    for (let y = 0; y < nav.h; y++) {
      for (let x = 0; x < nav.w; x++) {
        // 문 앞 통로는 손님이 드나드니 비워 둡니다.
        if (nav.occ[y * nav.w + x] !== -1 || (x === entry.x && y >= entry.y - 2)) continue
        const p = ptOf(nav, { x, y })
        clean.push({ cell: { x, y }, look: { x: p.x, z: p.z + 1 }, way: 'mop', there: 'mop', back: 'mop', stay: [3, 5] })
      }
    }
    /** 여러 가지 일 중에서 비중(숫자)에 따라 하나를 고릅니다. 할 곳이 없는 일은 빼고 골라요. */
    const mix =
      (...kinds: [Errand[], number][]) =>
      () => {
        const open = kinds.filter(([list]) => list.length > 0)
        let roll = Math.random() * open.reduce((sum, [, weight]) => sum + weight, 0)
        for (const [list, weight] of open) {
          roll -= weight
          if (roll <= 0) return oneOf(list)
        }
        return undefined
      }
    return {
      server: mix([serve, 5], [wipe, 2], [clean, 2.5]),
      maker: mix([fetch, 4], [bake, 3], [wipe, 1], [clean, 2]),
      robot: () => oneOf(serve),
    }
  }, [g.furniture, nav])
  const cap = Math.max(1, Math.ceil(cast.customers.length / 4))

  return (
    <>
      {cast.staff.map(({ member, mood, stand, line }) => {
        const def = employeeById[member.defId]
        const bubble = line && <Bubble y={stand.seatY ? 1.55 : 1.45}>{line}</Bubble>
        // 쉬는 의자에 앉은 직원은 그대로 쉽니다.
        if (stand.seatY !== undefined)
          return (
            <Character
              key={member.uid}
              look={def.look}
              mood={mood}
              position={[stand.x, 0, stand.z]}
              facing={stand.facing}
              seatY={stand.seatY}
            >
              {bubble}
            </Character>
          )
        // cast.ts와 같은 기준: 만들기가 특기면 머신 앞, 서빙이 특기면 카운터 앞이 제자리입니다.
        const maker = def.make >= def.serve
        return (
          <Roamer
            key={member.uid}
            id={'staff:' + member.uid}
            home={stand}
            nav={nav}
            look={def.look}
            mood={mood}
            // 지친 직원은 자리를 지킵니다.
            pick={mood === 'tired' ? undefined : maker ? jobs.maker : jobs.server}
            homeDoing={maker && mood !== 'tired' ? 'work' : undefined}
            pace={maker ? [6, 13] : [3, 7]}
          >
            {bubble}
          </Roamer>
        )
      })}
      {cast.visitors.map(({ visitor, stand }) => (
        <Roamer key={visitor.id} id={'visitor:' + visitor.id} home={stand} nav={nav} look={visitor.avatar} pace={[5, 9]} wander={false}>
          <Marker>{visitorIcon(visitor)}</Marker>
        </Roamer>
      ))}
      {cast.customers.map((c) => (
        <Customer
          key={`${c.stand.x.toFixed(2)},${c.stand.z.toFixed(2)}`}
          seat={c.stand}
          nav={nav}
          look={c.look}
          mood={c.mood}
          founder={g.founder}
          cap={cap}
        />
      ))}
      {cast.robot && <Roamer home={cast.robot} nav={nav} robot pick={jobs.robot} pace={[1.5, 4]} speed={1.2} />}
    </>
  )
}
