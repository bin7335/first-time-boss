// 마을(야외 맵). 큰길을 걸어 은행·도매시장·광장에 들르고, 가게 문으로 돌아갑니다.
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type * as THREE from 'three'
import type { Palette } from '../engine/art/palette'
import { SEASON_LOOK } from '../engine/art/palette'
import { LabelProjector } from '../engine/scene/labels'
import { FRONT, spotPoint, Town, TOWN_SPOTS } from '../engine/scene/Town'
import { seasonOf } from '../engine/sim/economy'
import type { Hotspot } from './cast'
import { FounderPops } from './FounderPops'
import { player, useGame } from './store'
import { GuideMark } from './Todo'
import { frozen, TAN, TapToWalk, TargetMark, updateTarget, Walker, WalkMark, type Planner, type Pose } from './walk'

/** 걸어 다닐 수 있는 범위(보도와 찻길) */
const BOUNDS = { x0: -33.5, x1: 39.5, z0: FRONT + 0.45, z1: 5.9 }
/** 지나갈 수 없는 것: 정류장의 버스 */
const BLOCKS = [{ x0: 33.7, x1: 38.1, z0: 0.5, z1: 2.3 }]

function canStand(x: number, z: number): boolean {
  if (x < BOUNDS.x0 || x > BOUNDS.x1 || z < BOUNDS.z0 || z > BOUNDS.z1) return false
  return !BLOCKS.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)
}

/** 펼쳐 둔 할 일 패널이 가리는 너비(px)와, 패널이 왼쪽에 붙는 최소 화면 너비. ShopWorld.tsx와 같은 값입니다. */
const TODO_PANEL_W = 290
const WIDE = 720

function TownCamera() {
  const cur = useRef<{ x: number; left: number } | null>(null)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  useEffect(() => () => camera.clearViewOffset(), [camera])
  useFrame(({ size }, delta) => {
    const s = useGame.getState()
    const want = Math.min(35, Math.max(-30, player.town.x))
    // 할 일 패널을 펼쳐 두면 그만큼 마을을 옆으로 비켜 보여 줍니다.
    const leftT = s.todoOpen && s.g?.phase === 'explore' && size.width >= WIDE ? TODO_PANEL_W / size.width : 0
    const k = Math.min(1, delta * 4)
    const c = cur.current ?? (cur.current = { x: want, left: leftT })
    c.x += (want - c.x) * k
    c.left += (leftT - c.left) * k
    const pitch = 0.5
    const aspect = size.width / size.height
    const dist = Math.min(40, Math.max(22, 14.5 / (TAN * aspect)))
    camera.position.set(c.x, 1.2 + dist * Math.sin(pitch), -1.5 + dist * Math.cos(pitch))
    camera.lookAt(c.x, 1.2, -1.5)
    if (c.left > 0.002) camera.setViewOffset(size.width, size.height, (-c.left * size.width) / 2, 0, size.width, size.height)
    else if (camera.view?.enabled) camera.clearViewOffset()
  })
  return null
}

/** 이웃 가게 사장님들의 인사말 */
const NEIGHBOR_HELLO: Record<string, string> = {
  it: '요즘 카페 소문이 좋던데요. 저도 한 잔 사러 갈게요!',
  retail: '손님이 늘면 우리 골목도 북적여요. 같이 힘내요!',
  service: '바쁠수록 쉬어 가며 해요. 사장님 건강이 먼저예요.',
}

function townHotspots(): Hotspot[] {
  const api = () => useGame.getState()
  return TOWN_SPOTS.map((spot) => {
    const [x, z] = spotPoint(spot)
    let run: () => void
    switch (spot.kind) {
      case 'shop':
        run = () => api().go('shop')
        break
      case 'bank':
        run = () => api().open({ id: 'bank' })
        break
      case 'market':
        run = () => api().open({ id: 'order', from: 'market' })
        break
      case 'plaza':
        run = () => api().open({ id: 'board' })
        break
      case 'station':
        run = () => api().toast('다음 버스는 한참 뒤에 와요. 오늘은 우리 마을을 둘러봐요.', 'info')
        break
      default:
        run = () => api().toast(`${spot.name} 사장님이 손을 흔들어요. “${NEIGHBOR_HELLO[spot.id] ?? '오늘도 힘내요!'}”`, 'info')
        break
    }
    // 건물을 누르면 그 장소로 걸어가도록, 건물(앞면부터 뒤쪽)을 누르는 자리로 잡습니다. 앞 보도는 그냥 걸어가는 자리예요.
    const pick = { x0: spot.x - spot.w / 2, x1: spot.x + spot.w / 2, z0: FRONT - 4, z1: FRONT, top: 4.5 }
    return { x, z, reach: 1.7, pick, target: { id: 'town:' + spot.id, label: spot.action, pos: [x, 1.9, z], run } }
  })
}

/** 마을은 막힌 곳이 거의 없어서, 누른 곳까지 곧장 걸어갑니다(버스에 막히면 옆으로 미끄러져요). */
const planTown: Planner = (_from, to, spot) => {
  if (spot) return [{ x: spot.x, z: spot.z }]
  const x = Math.min(BOUNDS.x1 - 0.3, Math.max(BOUNDS.x0 + 0.3, to.x))
  const z = Math.min(BOUNDS.z1 - 0.3, Math.max(BOUNDS.z0 + 0.3, to.z))
  return [{ x, z }]
}

export function TownWorld({ palette }: { palette: Palette }) {
  const g = useGame((s) => s.g)!
  const season = seasonOf(g.turn)
  const look = SEASON_LOOK[season]
  const spots = useMemo(() => townHotspots(), [])
  const onStep = (pose: Pose) => {
    const s = useGame.getState()
    if (frozen()) {
      if (s.target) s.setTarget(null)
      return
    }
    updateTarget(spots, pose)
  }
  return (
    <>
      <color attach="background" args={[look.skyLow]} />
      <fog attach="fog" args={[look.skyLow, 46, 108]} />
      <TownCamera />
      <LabelProjector />
      <hemisphereLight args={[look.light, '#e8d9c4', 1.15]} />
      <directionalLight
        position={[14, 26, 18]}
        intensity={1.25}
        color={look.light}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-48}
        shadow-camera-right={48}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-far={110}
        shadow-bias={-0.0006}
      />
      <Town season={season} palette={palette} shopName={g.companyName} founder={null} avoid={g.founder}>
        <Walker look={g.founder} pose={player.town} canStand={canStand} onStep={onStep} canRun />
        <TapToWalk map="town" spots={spots} plan={planTown} />
        <WalkMark y={0.09} />
        <TargetMark />
        <GuideMark spots={spots} map="town" />
        <FounderPops />
      </Town>
    </>
  )
}
