// 마을(야외 맵). 큰길을 걸어 은행·도매시장·광장에 들르고, 가게 문으로 돌아갑니다.
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Palette } from '../engine/art/palette'
import { SEASON_LOOK } from '../engine/art/palette'
import { LabelProjector } from '../engine/scene/labels'
import { FRONT, spotPoint, Town, TOWN_SPOTS } from '../engine/scene/Town'
import { seasonOf } from '../engine/sim/economy'
import { nearestHotspot, type Hotspot } from './cast'
import { player, useGame } from './store'
import { frozen, TAN, TargetMark, Walker } from './walk'

/** 걸어 다닐 수 있는 범위(보도와 찻길) */
const BOUNDS = { x0: -33.5, x1: 39.5, z0: FRONT + 0.45, z1: 5.9 }
/** 지나갈 수 없는 것: 정류장의 버스 */
const BLOCKS = [{ x0: 33.7, x1: 38.1, z0: 0.5, z1: 2.3 }]

function canStand(x: number, z: number): boolean {
  if (x < BOUNDS.x0 || x > BOUNDS.x1 || z < BOUNDS.z0 || z > BOUNDS.z1) return false
  return !BLOCKS.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)
}

function TownCamera() {
  const cur = useRef<number | null>(null)
  useFrame(({ camera, size }, delta) => {
    const want = Math.min(35, Math.max(-30, player.town.x))
    cur.current = cur.current === null ? want : cur.current + (want - cur.current) * Math.min(1, delta * 4)
    const pitch = 0.5
    const aspect = size.width / size.height
    const dist = Math.min(40, Math.max(22, 14.5 / (TAN * aspect)))
    camera.position.set(cur.current, 1.2 + dist * Math.sin(pitch), -1.5 + dist * Math.cos(pitch))
    camera.lookAt(cur.current, 1.2, -1.5)
  })
  return null
}

function townHotspots(): Hotspot[] {
  const api = () => useGame.getState()
  return TOWN_SPOTS.map((spot) => {
    const [x, z] = spotPoint(spot)
    let run: () => void
    let note: string | undefined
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
      default:
        note = '준비 중'
        run = () => api().toast(`${spot.name}은(는) 아직 준비 중이에요. 다음 업데이트를 기다려 주세요!`, 'info')
        break
    }
    return { x, z, reach: 1.7, target: { id: 'town:' + spot.id, label: spot.action, note, pos: [x, 1.9, z], run } }
  })
}

export function TownWorld({ palette }: { palette: Palette }) {
  const g = useGame((s) => s.g)!
  const season = seasonOf(g.turn)
  const look = SEASON_LOOK[season]
  const spots = useMemo(() => townHotspots(), [])
  const onStep = (pose: { x: number; z: number }) => {
    const s = useGame.getState()
    if (frozen()) {
      if (s.target) s.setTarget(null)
      return
    }
    s.setTarget(nearestHotspot(spots, pose.x, pose.z)?.target ?? null)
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
      <Town season={season} palette={palette} shopName={g.companyName} founder={null}>
        <Walker look={g.founder} pose={player.town} canStand={canStand} onStep={onStep} />
        <TargetMark />
      </Town>
    </>
  )
}
