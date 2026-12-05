// 대표(플레이어) 캐릭터와 걷기. 매장·마을이 같은 부품을 씁니다.
// 키보드·조이스틱으로 걷거나, 바닥·사람·가구를 눌러 그쪽으로 걸어가게 할 수 있어요.
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { Character } from '../engine/scene/Character'
import { crowd, makeBody, PLAYER_R, walkStep, type Body } from '../engine/scene/crowd'
import { Label } from '../engine/scene/labels'
import type { AvatarLook } from '../engine/types'
import { distanceTo, hotspotAt, nearestHotspot, type Hotspot } from './cast'
import { moveVector, running } from './input'
import type { Pt } from './roam'
import { sfx } from './sfx'
import { player, steer, stopSteer, useGame, type MapId } from './store'

type Group = THREE.Group

export const FOV = 34
export const TAN = Math.tan(((FOV / 2) * Math.PI) / 180)
/** 걷는 속도(m/초) */
const SPEED = 3.6
/** 뛰면 이만큼 빨라져요(마을에서만). */
const RUN = 1.6
/** 걷는 속도까지 붙는 데 걸리는 시간(초) */
const ACCEL = 0.08
/** 걷다가 멈추는 데 걸리는 시간(초) */
const DECEL = 0.05

export interface Pose {
  x: number
  z: number
  facing: number
}

/** 지금은 걸을 수 없는 상태인지(창이 열려 있거나 화면 전환 중) */
export function frozen(): boolean {
  const s = useGame.getState()
  return !!s.modal || !!s.fade || !!s.edit || s.g?.phase !== 'explore' || !!s.g?.announce
}

/** frozen()을 화면이 따라 바뀌게 읽어요(창이 열리면 다시 그림). */
export function usePaused(): boolean {
  return useGame((s) => !!s.modal || !!s.fade || !!s.edit || s.g?.phase !== 'explore' || !!s.g?.announce)
}

/** 각도 a를 b 쪽으로 k(0 ~ 1)만큼 돌린 값. 가까운 쪽으로 돌아요. */
function turn(a: number, b: number, k: number): number {
  let diff = b - a
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2
  return a + diff * Math.min(1, k)
}

const footstep = () => sfx('step')

/**
 * 대표 캐릭터. pose를 직접 고치며 걷고, 매 프레임 onStep으로 현재 위치를 알려 줍니다.
 * canStand(x, z)가 false인 곳으로는 가지 않습니다(가구·벽). 다른 사람과도 겹치지 않아요.
 * canRun이면 Shift(또는 조이스틱 끝까지)로 뛸 수 있어요.
 */
export function Walker({
  look,
  pose,
  canStand,
  onStep,
  canRun = false,
}: {
  look: AvatarLook
  pose: Pose
  canStand: (x: number, z: number) => boolean
  onStep?: (pose: Pose, moving: boolean) => void
  canRun?: boolean
}) {
  const ref = useRef<Group>(null)
  const moving = useRef(false)
  const [walking, setWalking] = useState(false)
  const [body] = useState(() => makeBody(pose.x, pose.z, PLAYER_R))
  const act = useGame((s) => s.playerAct)
  /** 지금 속도(m/초)와, 눌러서 가던 길이 막혀 서 있던 시간 */
  const vel = useRef({ x: 0, z: 0, stuck: 0 })
  /** 실제로 걷고 있는 빠르기(0 ~ 1, 뛰면 1보다 큼). 팔다리 흔들기가 이걸 따라가요. */
  const pace = useRef(0)

  useEffect(() => {
    crowd.bodies.add(body)
    crowd.player = body
    return () => {
      crowd.bodies.delete(body)
      if (crowd.player === body) crowd.player = null
      // 다른 맵으로 가면 가던 길과 돌아보기는 잊어요.
      stopSteer()
      steer.face = null
    }
  }, [body])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const still = frozen()
    const [mx, mz] = still ? [0, 0] : moveVector()
    const manual = Math.hypot(mx, mz) > 0.05
    // 키보드·조이스틱을 쓰거나 창이 뜨면 눌러서 가던 길은 그만둡니다.
    if ((manual || still) && steer.route.length) stopSteer()

    /** 가고 싶은 방향과 세기(0 ~ 1) */
    let wx = mx
    let wz = mz
    let run = canRun && manual && running()
    /** 이번 프레임에 이보다 멀리 가면 도착점을 지나쳐요. */
    let limit = Infinity
    if (!manual && !still && steer.route.length) {
      // 눌러 둔 길을 따라갑니다. 지나가는 점은 가까이만 가도 다음 점으로 넘어가요.
      while (steer.route.length > 1 && Math.hypot(steer.route[0].x - pose.x, steer.route[0].z - pose.z) < 0.2) steer.route.shift()
      const t = steer.route[0]
      const d = Math.hypot(t.x - pose.x, t.z - pose.z)
      const last = steer.route.length === 1
      if (last && d < 0.04) {
        // 다 왔어요.
        steer.route = []
        steer.goal = null
        wx = 0
        wz = 0
      } else {
        // 마지막 점에 다가가면 살살 멈춥니다.
        const k = last ? Math.min(1, d / 0.3) : 1
        wx = ((t.x - pose.x) / d) * k
        wz = ((t.z - pose.z) / d) * k
        run = canRun && steer.run
        if (last) limit = d
      }
    }

    // 속도를 바로 바꾸지 않고 짧게(출발 0.08초, 멈춤 0.05초) 붙였다 뺍니다. 그래야 묵직하게 느껴져요.
    const top = run ? RUN : 1
    const v = vel.current
    const tx = wx * top * SPEED
    const tz = wz * top * SPEED
    const dvx = tx - v.x
    const dvz = tz - v.z
    const dv = Math.hypot(dvx, dvz)
    const speeding = Math.hypot(tx, tz) > Math.hypot(v.x, v.z)
    const maxDv = (SPEED / (speeding ? ACCEL : DECEL)) * dt
    if (dv <= maxDv) {
      v.x = tx
      v.z = tz
    } else {
      v.x += (dvx / dv) * maxDv
      v.z += (dvz / dv) * maxDv
    }

    const fromX = pose.x
    const fromZ = pose.z
    const speed = Math.hypot(v.x, v.z)
    let pushing: Body | null = null
    if (speed > 0.01) {
      const k = Math.min(1, limit / (speed * dt))
      pushing = walkStep(pose, body, v.x * dt * k, v.z * dt * k, canStand, crowd.bodies)
    }

    // 바라보는 방향: 가려는 쪽 → (서 있으면) 말을 건 쪽 → 미끄러지는 쪽
    if (Math.hypot(wx, wz) > 0.05) {
      pose.facing = turn(pose.facing, Math.atan2(wx, wz), dt * 14)
      steer.face = null
    } else if (steer.face !== null) {
      pose.facing = turn(pose.facing, steer.face, dt * 12)
      if (Math.abs(turn(pose.facing, steer.face, 1) - pose.facing) < 0.01) steer.face = null
    } else if (speed > 0.3) {
      pose.facing = turn(pose.facing, Math.atan2(v.x, v.z), dt * 14)
    }
    body.x = pose.x
    body.z = pose.z

    // 실제로 움직인 만큼만 걷는 시늉을 합니다(벽에 막히면 제자리걸음 대신 멈춰 서요).
    const moved = Math.hypot(pose.x - fromX, pose.z - fromZ) / dt / SPEED
    pace.current += (moved - pace.current) * Math.min(1, dt * 20)

    // 눌러서 가던 길이 사람·벽에 막혀 한참 못 가면 그만둡니다.
    if (steer.route.length && speed > 0.15 && moved < (speed / SPEED) * 0.25) {
      v.stuck += dt
      if (v.stuck > 0.5) {
        steer.route = []
        steer.goal = null
      }
    } else v.stuck = 0

    // 누구를 얼마나 오래 밀고 있는지 적어 둡니다. 밀린 사람은 이걸 보고 길을 비켜 줘요.
    for (const b of crowd.bodies) b.pushed = b === pushing ? b.pushed + dt : Math.max(0, b.pushed - dt * 2)
    const now = pace.current > 0.08
    if (now !== moving.current) {
      moving.current = now
      setWalking(now)
    }
    const g = ref.current
    if (g) {
      g.position.set(pose.x, 0, pose.z)
      g.rotation.y = pose.facing
    }
    onStep?.(pose, now)
  })

  return (
    <group ref={ref} position={[pose.x, 0, pose.z]} rotation={[0, pose.facing, 0]}>
      <Character look={look} walking={walking} pace={pace} onFootfall={footstep} doing={act ?? undefined} />
    </group>
  )
}

/** 마지막으로 골라 둔 대상 id. 창을 열었다 닫아도 같은 대상이면 '틱' 소리를 다시 내지 않아요. */
let lastPicked: string | null = null

/** 매 프레임 대표 곁에서 말을 걸 대상을 골라 알려 줍니다. 대상이 새로 바뀌면 '틱' 소리를 내요. */
export function updateTarget(spots: Hotspot[], pose: Pose): void {
  const s = useGame.getState()
  const next = nearestHotspot(spots, pose.x, pose.z, pose.facing, s.target?.id)?.target ?? null
  if (next && next.id !== lastPicked) sfx('tick')
  lastPicked = next?.id ?? null
  s.setTarget(next)
}

/** from에서 to(또는 대상 spot)까지 밟아 갈 점들. 갈 수 없으면 null */
export type Planner = (from: Pt, to: Pt, spot: Hotspot | null) => Pt[] | null

const FLOOR = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const ray = new THREE.Raycaster()
const ndc = new THREE.Vector2()
const hit = new THREE.Vector3()
const v3 = new THREE.Vector3()

/** 마을에서 이보다 먼 곳을 누르면 뛰어갑니다. */
const RUN_FAR = 6

/**
 * 바닥이나 사람·가구를 눌러(터치해) 그쪽으로 걸어가게 합니다.
 * 대상을 누르면 손이 닿는 곳까지 걸어가서 바로 말을 걸어요. 끌기(드래그)는 누른 것으로 치지 않습니다.
 */
export function TapToWalk({ map, spots, plan }: { map: MapId; spots: Hotspot[]; plan: Planner }) {
  const gl = useThree((s) => s.gl)
  const get = useThree((s) => s.get)
  const latest = useRef({ spots, plan })
  useEffect(() => {
    latest.current = { spots, plan }
  })
  /** 대상까지 가는 길을 다시 짜 본 횟수 */
  const tries = useRef(0)

  useEffect(() => {
    const el = gl.domElement
    let down: { x: number; y: number; id: number } | null = null

    const follow = (route: Pt[], spot: string | null) => {
      const me = player[map]
      const end = route[route.length - 1]
      steer.route = route
      steer.goal = end
      steer.spot = spot
      steer.run = map === 'town' && Math.hypot(end.x - me.x, end.z - me.z) > RUN_FAR
      tries.current = 0
    }

    const onDown = (e: PointerEvent) => {
      down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null
      // 방금 누른 메뉴 단추에 포커스가 남아 있으면 스페이스·엔터가 그 단추를 다시 누르니 놓아 줍니다.
      const focused = document.activeElement
      if (down && focused instanceof HTMLElement && focused !== document.body) focused.blur()
    }
    const onCancel = () => {
      down = null
    }
    const onUp = (e: PointerEvent) => {
      const d = down
      down = null
      if (!d || d.id !== e.pointerId || frozen()) return
      // 끌었으면 누른 것으로 치지 않아요.
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return
      const box = el.getBoundingClientRect()
      const sx = e.clientX - box.left
      const sy = e.clientY - box.top
      const { camera } = get()
      const toScreen = (x: number, y: number, z: number): [number, number] => {
        v3.set(x, y, z).project(camera)
        return [(v3.x * 0.5 + 0.5) * box.width, (-v3.y * 0.5 + 0.5) * box.height]
      }
      const { spots, plan } = latest.current
      const me = player[map]
      const s = useGame.getState()

      const spot = hotspotAt(spots, sx, sy, toScreen)
      if (spot) {
        if (distanceTo(spot, me.x, me.z) <= spot.reach) {
          // 이미 손이 닿는 곳이면 걷지 않고 바로 말을 걸어요.
          stopSteer()
          s.setTarget(spot.target)
          s.interact()
          return
        }
        const route = plan(me, { x: spot.x, z: spot.z }, spot)
        if (route?.length) follow(route, spot.target.id)
        return
      }

      // 바닥을 누른 곳으로 걸어갑니다.
      ndc.set((sx / box.width) * 2 - 1, -(sy / box.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      if (!ray.ray.intersectPlane(FLOOR, hit)) return
      const route = plan(me, { x: hit.x, z: hit.z }, null)
      if (route?.length) follow(route, null)
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onCancel)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
    }
  }, [gl, get, map])

  // 누른 대상에 손이 닿으면 말을 겁니다.
  useFrame(() => {
    if (!steer.spot) return
    const spot = latest.current.spots.find((x) => x.target.id === steer.spot)
    if (!spot || frozen()) {
      stopSteer()
      return
    }
    const me = player[map]
    if (distanceTo(spot, me.x, me.z) <= spot.reach) {
      stopSteer()
      const s = useGame.getState()
      s.setTarget(spot.target)
      s.interact()
      return
    }
    if (steer.route.length) return
    // 길 끝까지 왔는데 손이 안 닿으면(상대가 움직였거나 길이 막혔으면) 두 번까지 다시 길을 짜 봐요.
    const route = tries.current < 2 ? latest.current.plan(me, { x: spot.x, z: spot.z }, spot) : null
    tries.current++
    if (route?.length) {
      steer.route = route
      steer.goal = route[route.length - 1]
    } else stopSteer()
  })

  return null
}

/** 눌러서 가는 곳 바닥에 뜨는 작은 고리 */
export function WalkMark({ y = 0.03 }: { y?: number }) {
  const ref = useRef<THREE.Mesh>(null)
  const life = useRef<{ goal: Pt | null; t: number }>({ goal: null, t: 0 })
  useFrame((_, delta) => {
    const m = ref.current
    if (!m) return
    const goal = steer.goal
    m.visible = !!goal && !frozen()
    if (!goal) return
    if (life.current.goal !== goal) life.current = { goal, t: 0 }
    const t = (life.current.t += delta)
    // 처음에 톡 커졌다가, 숨 쉬듯 살짝 커졌다 작아져요.
    const pop = Math.min(1, t / 0.12)
    m.position.set(goal.x, y, goal.z)
    m.scale.setScalar((0.6 + 0.4 * pop) * (1 + Math.sin(t * 6) * 0.08))
  })
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} visible={false} renderOrder={2}>
      <ringGeometry args={[0.17, 0.25, 28]} />
      <meshBasicMaterial color="#5b4636" transparent opacity={0.55} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/** 표식을 대상 머리 위에 붙여 둡니다. 대상이 걸어 다니면 따라갑니다. */
export function Pinned({ id, pos, children }: { id: string; pos: [number, number, number]; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(() => {
    const b = crowd.tracked.get(id)
    if (b && ref.current) ref.current.position.set(b.x, pos[1], b.z)
  })
  return (
    <group ref={ref} position={pos}>
      {children}
    </group>
  )
}

/** [E]로 말을 걸 수 있는 대상 위에 뜨는 표식 */
export function TargetMark() {
  const target = useGame((s) => s.target)
  if (!target) return null
  return (
    <Pinned key={target.id} id={target.id} pos={target.pos}>
      <Label>
        <div
          className={
            'mb-1 flex h-7 min-w-7 animate-bounce items-center justify-center rounded-full border-2 px-1.5 font-display text-sm shadow-[0_3px_0_0_rgba(91,70,54,0.2)] ' +
            (target.disabled ? 'border-line bg-cream text-ink-soft' : 'border-ink bg-ink text-white')
          }
        >
          E
        </div>
      </Label>
    </Pinned>
  )
}
