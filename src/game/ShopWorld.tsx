// 매장 안(실내 맵). 대표가 걸어 다니며 직원·방문자·가구에 말을 걸고, 배치 모드에서는 가구를 옮깁니다.
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { furnitureById, inboxById } from '../data'
import type { Palette } from '../engine/art/palette'
import { SEASON_LOOK } from '../engine/art/palette'
import { cellToWorld, placedCenter, worldToCell } from '../engine/scene/coords'
import { Bubble } from '../engine/scene/Character'
import { crowd } from '../engine/scene/crowd'
import { FurnitureMesh } from '../engine/scene/FurnitureMesh'
import { LabelProjector } from '../engine/scene/labels'
import { Room } from '../engine/scene/Room'
import { levelOf, seasonOf } from '../engine/sim/economy'
import { analyzeLayout, entryCell, footprint, occupancy, type Cell } from '../engine/sim/layout'
import type { GameState, Placed } from '../engine/types'
import { complaintSpot, distanceTo, shopCast, shopHotspots } from './cast'
import { FounderPops } from './FounderPops'
import { cellAt, freeCellsNear, isFree, pathCells, ptOf, straighten, type Pt } from './roam'
import { ShopCrowd } from './ShopCrowd'
import { heldPlaced, heldValid, player, previewLayout, useGame, type Held } from './store'
import { GuideMark } from './Todo'
import { frozen, TAN, TapToWalk, TargetMark, updateTarget, Walker, WalkMark, type Planner, type Pose } from './walk'

const BODY = 0.2
/** 이 너비(px)부터는 배치 패널이 왼쪽에, 그보다 좁으면 아래쪽에 붙습니다. EditPanel의 min-[720px]와 같아야 합니다. */
const EDIT_WIDE = 720
const EDIT_PANEL_W = 296
const EDIT_PANEL_H = 0.47
/** 펼쳐 둔 할 일 패널의 너비(px). Todo.tsx의 패널 너비 + 여백 */
const TODO_PANEL_W = 290

function ShopCamera({ w, h }: { w: number; h: number }) {
  const cur = useRef({ pitch: 0.62, zoom: 1, x: 0, z: 0.5, left: 0, bottom: 0, ready: false })
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  useEffect(() => () => camera.clearViewOffset(), [camera])
  useFrame(({ size }, delta) => {
    const s = useGame.getState()
    const editing = !!s.edit
    const k = cur.current.ready ? Math.min(1, delta * 5) : 1
    cur.current.ready = true
    // 평소에는 대표를 따라가며 조금 가까이, 배치 모드에서는 매장 전체를 위에서 봅니다.
    const zoomT = editing ? 1 : Math.min(0.9, 0.85 * Math.sqrt(12 / w))
    const pitchT = editing ? 0.98 : 0.62
    // 배치 패널이 가리는 만큼(넓은 화면은 왼쪽, 좁은 화면은 아래쪽) 방을 옆으로 비켜 보여 줍니다.
    const wide = size.width >= EDIT_WIDE
    const todo = !editing && s.todoOpen && s.g?.phase === 'explore'
    const leftT = wide && (editing || todo) ? (editing ? EDIT_PANEL_W : TODO_PANEL_W) / size.width : 0
    const bottomT = editing && !wide ? EDIT_PANEL_H : 0
    const c = cur.current
    c.pitch += (pitchT - c.pitch) * k
    c.zoom += (zoomT - c.zoom) * k
    c.left += (leftT - c.left) * k
    c.bottom += (bottomT - c.bottom) * k
    c.x += ((editing ? 0 : player.shop.x * (1 - zoomT)) - c.x) * k
    c.z += ((editing ? 0.3 : player.shop.z * (1 - zoomT) + 0.5) - c.z) * k
    const aspect = size.width / size.height
    const byHeight = ((h * Math.sin(c.pitch) + 2.3 * Math.cos(c.pitch)) / 2 + 1.5) / (TAN * (1 - c.bottom))
    const byWidth = (w / 2 + 1.6) / (TAN * aspect * (1 - c.left)) + (h / 2) * Math.cos(c.pitch)
    const dist = Math.max(byHeight, byWidth) * c.zoom
    camera.position.set(c.x, 0.5 + dist * Math.sin(c.pitch), c.z + dist * Math.cos(c.pitch))
    camera.lookAt(c.x, 0.5, c.z)
    if (c.left > 0.002 || c.bottom > 0.002) {
      camera.setViewOffset(size.width, size.height, (-c.left * size.width) / 2, (c.bottom * size.height) / 2, size.width, size.height)
    } else if (camera.view?.enabled) {
      camera.clearViewOffset()
    }
  })
  return null
}

function Furniture({ list, palette, g, hidden }: { list: Placed[]; palette: Palette; g: GameState; hidden?: string }) {
  const { w, h } = levelOf(g)
  const kiosk = g.aiTools.includes('kiosk')
  const roboBarista = g.aiTools.includes('robo-barista')
  return (
    <>
      {list.map((p) => {
        if (p.uid === hidden) return null
        const [x, z] = placedCenter(w, h, p)
        const kind = furnitureById[p.defId].kind
        const extras = kind === 'counter' && kiosk ? { kiosk } : kind === 'machine' && roboBarista ? { roboBarista } : undefined
        return (
          <group key={p.uid} position={[x, 0, z]} rotation={[0, p.rot ? Math.PI / 2 : 0, 0]}>
            <FurnitureMesh kind={kind} palette={palette} extras={extras} />
          </group>
        )
      })}
    </>
  )
}

/** 걸어 다니는 평소 화면: 직원·방문자·손님과 대표 */
function Live({ g }: { g: GameState }) {
  const { w, h } = levelOf(g)
  const cast = useMemo(() => shopCast(g), [g])
  const spots = useMemo(() => shopHotspots(g, cast), [g, cast])
  const occ = useMemo(() => occupancy(w, h, g.furniture), [w, h, g.furniture])
  const nav = useMemo(() => ({ w, h, occ }), [w, h, occ])
  const doorX = entryCell(w, h).x - w / 2 + 0.5

  const open = (x: number, z: number) => {
    if (z > h / 2) return Math.abs(x - doorX) < 0.5 && z < h / 2 + 1.1
    if (x < -w / 2 || x > w / 2 || z < -h / 2) return false
    const c = worldToCell(w, h, x, z)
    return occ[c.y * w + c.x] === -1
  }
  const canStand = (x: number, z: number) =>
    open(x - BODY, z - BODY) && open(x + BODY, z - BODY) && open(x - BODY, z + BODY) && open(x + BODY, z + BODY)

  const onStep = (pose: Pose) => {
    const s = useGame.getState()
    if (frozen()) {
      if (s.target) s.setTarget(null)
      return
    }
    // 문턱을 넘으면 마을로 나갑니다.
    if (pose.z > h / 2 + 0.5) {
      s.go('town')
      return
    }
    // 걸어 다니는 직원·방문자는 지금 있는 자리를 기준으로 삼습니다.
    for (const spot of spots) {
      const b = crowd.tracked.get(spot.target.id)
      if (b) {
        spot.x = b.x
        spot.z = b.z
      }
    }
    updateTarget(spots, pose)
  }

  /** 누른 곳까지 가구를 돌아가는 길. 대상을 눌렀으면 손이 닿는 빈 칸 중 가장 가까운 칸까지 가요. */
  const plan: Planner = (from, to, spot) => {
    const start = cellAt(nav, from.x, from.z)
    const walk = (cells: Cell[], end?: Pt) => {
      const pts = cells.map((c) => ptOf(nav, c))
      if (end) pts.splice(Math.max(0, pts.length - 1), 1, end)
      return straighten(from, pts, canStand)
    }
    if (spot) {
      let best: Cell[] | null = null
      for (const c of freeCellsNear(nav, spot.x, spot.z, 16)) {
        const p = ptOf(nav, c)
        if (distanceTo(spot, p.x, p.z) > spot.reach - 0.1) continue
        const path = pathCells(nav, start, c)
        if (path && (!best || path.length < best.length)) best = path
      }
      if (!best) return null
      // 이미 그 칸에 서 있으면 칸 가운데로만 살짝 옮겨요.
      return best.length ? walk(best) : [ptOf(nav, start)]
    }
    // 바닥을 눌렀으면 그 자리로, 가구 위를 눌렀으면 가장 가까운 빈 칸으로 갑니다.
    const inside = Math.abs(to.x) < w / 2 && Math.abs(to.z) < h / 2
    let cell = cellAt(nav, to.x, to.z)
    const exact = inside && isFree(nav, cell) && canStand(to.x, to.z)
    if (!inside || !isFree(nav, cell)) {
      const near = freeCellsNear(nav, to.x, to.z, 1)[0]
      if (!near) return null
      cell = near
    }
    const path = pathCells(nav, start, cell)
    if (!path) return null
    return walk(path.length ? path : [cell], exact ? { x: to.x, z: to.z } : undefined)
  }

  return (
    <>
      <ShopCrowd g={g} cast={cast} nav={nav} />
      <Walker look={g.founder} pose={player.shop} canStand={canStand} onStep={onStep} />
      <TapToWalk map="shop" spots={spots} plan={plan} />
      <WalkMark />
      <TargetMark />
      <GuideMark spots={spots} map="shop" />
      <ComplaintMark g={g} />
      <FounderPops />
    </>
  )
}

/** 컴플레인 손님 테이블 위 말풍선 */
function ComplaintMark({ g }: { g: GameState }) {
  const spot = complaintSpot(g)
  if (!spot) return null
  const def = inboxById[spot.item.defId]
  return (
    <group position={[spot.x, 0, spot.z]}>
      <Bubble y={2.3}>
        {def.emoji ?? '😠'} 저기요, 사장님!
      </Bubble>
    </group>
  )
}

// ───────── 배치 모드 ─────────

const DOT = new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12)
const TILE = new THREE.BoxGeometry(0.94, 0.03, 0.94)

function Dots({ w, h, cells, color, y }: { w: number; h: number; cells: Cell[]; color: string; y: number }) {
  return (
    <>
      {cells.map((c, i) => {
        const [x, z] = cellToWorld(w, h, c.x, c.y)
        return (
          <mesh key={i} geometry={DOT} position={[x, y, z]}>
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        )
      })}
    </>
  )
}

function Tiles({ w, h, p, color, opacity = 0.55 }: { w: number; h: number; p: Placed; color: string; opacity?: number }) {
  const r = footprint(p)
  const cells: Cell[] = []
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) cells.push({ x, y })
  return (
    <>
      {cells.map((c) => {
        const [x, z] = cellToWorld(w, h, c.x, c.y)
        return (
          <mesh key={c.x + ',' + c.y} geometry={TILE} position={[x, 0.03, z]}>
            <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
          </mesh>
        )
      })}
    </>
  )
}

function Grid({ w, h }: { w: number; h: number }) {
  const geometry = useMemo(() => {
    const pts: number[] = []
    for (let x = 0; x <= w; x++) pts.push(x - w / 2, 0.012, -h / 2, x - w / 2, 0.012, h / 2)
    for (let z = 0; z <= h; z++) pts.push(-w / 2, 0.012, z - h / 2, w / 2, 0.012, z - h / 2)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return geo
  }, [w, h])
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color="#5b4636" transparent opacity={0.22} />
    </lineSegments>
  )
}

function EditLayer({ g, held, palette }: { g: GameState; held: Held | null; palette: Palette }) {
  const { w, h } = levelOf(g)
  const valid = held ? heldValid(g, held) : false
  const layout = useMemo(() => (held && valid ? previewLayout(g, held) : g.furniture), [g, held, valid])
  const analysis = useMemo(() => analyzeLayout(w, h, layout), [w, h, layout])
  const entry = entryCell(w, h)
  const [ex, ez] = cellToWorld(w, h, entry.x, entry.y)

  const cellOf = (e: ThreeEvent<PointerEvent | MouseEvent>) => worldToCell(w, h, e.point.x, e.point.z)
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (e.nativeEvent.pointerType !== 'mouse') return
    const c = cellOf(e)
    useGame.getState().moveHeld(c.x, c.y)
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    const s = useGame.getState()
    const c = cellOf(e)
    const cur = s.edit?.held
    if (!cur) {
      s.pickAt(c.x, c.y)
      return
    }
    const mouse = (e.nativeEvent as PointerEvent).pointerType === 'mouse'
    const before = `${cur.x},${cur.y}`
    s.moveHeld(c.x, c.y)
    const after = useGame.getState().edit?.held
    // 마우스는 누른 자리에 바로 놓고, 터치는 같은 자리를 한 번 더 눌러야 놓습니다.
    if (mouse || (after && `${after.x},${after.y}` === before)) useGame.getState().placeHeld()
  }

  const ghost = held ? heldPlaced(held) : null
  const blocked = g.furniture.filter((p) => analysis.blocked.includes(p.uid) && p.uid !== held?.uid)

  return (
    <>
      <Grid w={w} h={h} />
      {/* 문 앞 칸: 가구를 둘 수 없는 자리 */}
      <mesh geometry={TILE} position={[ex, 0.02, ez]}>
        <meshBasicMaterial color={palette.accent} transparent opacity={0.4} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* 동선: 손님(노랑) · 제조(파랑) · 서빙(초록) */}
      <Dots w={w} h={h} cells={analysis.paths.customer} color="#f6c85f" y={0.03} />
      {analysis.paths.make.map((path, i) => (
        <Dots key={'m' + i} w={w} h={h} cells={path} color="#6fa8dc" y={0.045} />
      ))}
      {analysis.paths.serve.map((path, i) => (
        <Dots key={'s' + i} w={w} h={h} cells={path.filter((_, n) => n % 2 === 0)} color="#7fbf92" y={0.06} />
      ))}
      {blocked.map((p) => (
        <Tiles key={p.uid} w={w} h={h} p={p} color="#e9788a" opacity={0.7} />
      ))}
      {ghost && (
        <>
          <Tiles w={w} h={h} p={ghost} color={valid ? '#7fbf92' : '#e9788a'} opacity={0.75} />
          <group
            position={[placedCenter(w, h, ghost)[0], 0.14, placedCenter(w, h, ghost)[1]]}
            rotation={[0, ghost.rot ? Math.PI / 2 : 0, 0]}
          >
            <FurnitureMesh kind={furnitureById[ghost.defId].kind} palette={palette} />
          </group>
        </>
      )}
      {/* 바닥 전체가 누르는 판 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]} onPointerMove={onMove} onClick={onClick}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  )
}

export function ShopWorld({ palette }: { palette: Palette }) {
  const g = useGame((s) => s.g)!
  const edit = useGame((s) => s.edit)
  const season = seasonOf(g.turn)
  const look = SEASON_LOOK[season]
  const { w, h } = levelOf(g)
  const reach = Math.max(w, h) / 2 + 4
  return (
    <>
      <color attach="background" args={[look.skyLow]} />
      <ShopCamera w={w} h={h} />
      <LabelProjector />
      <hemisphereLight args={[look.light, '#e8d9c4', 1.15]} />
      <directionalLight
        position={[5, 12, 7]}
        intensity={1.25}
        color={look.light}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-far={50}
        shadow-bias={-0.0004}
      />
      <Room w={w} h={h} season={season} palette={palette} />
      <Furniture list={g.furniture} palette={palette} g={g} hidden={edit?.held?.uid} />
      {edit ? <EditLayer g={g} held={edit.held} palette={palette} /> : <Live g={g} />}
    </>
  )
}
