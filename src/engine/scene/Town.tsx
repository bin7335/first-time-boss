// 마을(야외 맵). 매장 안과는 별개의 맵이고, 가게 문으로 오갑니다.
// 큰길 한 줄에 은행·도매시장·광장·이웃 가게가 늘어서 있고, 뒤로 주택가와 언덕이 이어집니다.
// 전부 도형 조합이라 외부 모델 파일이 없습니다. 좌표: x = 길 방향, +z = 카메라 쪽.
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { FOUNDER_LOOKS } from '../art/animals'
import { customerLooks } from '../art/customers'
import type { Palette } from '../art/palette'
import { SEASON_LOOK } from '../art/palette'
import type { AvatarLook, Season } from '../types'
import { StaticBatch } from './batch'
import { Bubble, Character, Marker } from './Character'
import { crowd, hitBody, useBody } from './crowd'
import { Label } from './labels'
import { Ball, Block, Cyl, Toon, toonGradient } from './toon'

type V3 = [number, number, number]

export type TownSpotKind = 'shop' | 'bank' | 'market' | 'plaza' | 'locked' | 'station'

export interface TownSpot {
  id: string
  kind: TownSpotKind
  name: string
  emoji: string
  /** 길 위의 위치(건물 중심) */
  x: number
  /** 건물이 차지하는 폭 */
  w: number
  /** 문 앞에서 [E]를 누르면 하는 일 */
  action: string
  locked?: boolean
}

/** 마을의 장소 목록. 건물 배치와 상호작용 지점이 모두 이 표를 따릅니다. */
export const TOWN_SPOTS: TownSpot[] = [
  { id: 'it', kind: 'locked', name: 'IT 스튜디오', emoji: '💻', x: -29, w: 6.5, action: '이웃 사장님께 인사하기', locked: true },
  { id: 'market', kind: 'market', name: '도매시장', emoji: '📦', x: -19.5, w: 9.5, action: '도매시장에서 재료 사기' },
  { id: 'bank', kind: 'bank', name: '은행', emoji: '🏦', x: -8.5, w: 7.5, action: '은행에서 대출 상담하기' },
  { id: 'shop', kind: 'shop', name: '우리 가게', emoji: '☕', x: 0, w: 7.5, action: '가게로 들어가기' },
  { id: 'plaza', kind: 'plaza', name: '마을 광장', emoji: '⛲', x: 9.5, w: 10, action: '게시판에서 마을 소식 보기' },
  { id: 'retail', kind: 'locked', name: '굿즈 가게', emoji: '🎁', x: 22, w: 6.5, action: '이웃 사장님께 인사하기', locked: true },
  { id: 'service', kind: 'locked', name: '힐링 샵', emoji: '🛋️', x: 29.5, w: 6.5, action: '이웃 사장님께 인사하기', locked: true },
  {
    id: 'station',
    kind: 'station',
    name: '버스 정류장',
    emoji: '🚌',
    x: 36.5,
    w: 5,
    action: '버스 시간표 보기',
    locked: true,
  },
]

export const townSpot = (id: string): TownSpot => TOWN_SPOTS.find((s) => s.id === id) ?? TOWN_SPOTS[3]

/** 건물 앞면이 놓이는 z */
export const FRONT = -2

/** 각 장소에서 [E]로 들어가거나 말을 거는 지점(바닥 고리 표시와 같은 자리) */
export function spotPoint(spot: TownSpot): [number, number] {
  switch (spot.kind) {
    case 'shop':
      return [spot.x, FRONT + 1.1]
    case 'bank':
      return [spot.x, FRONT + 2.0]
    case 'market':
      return [spot.x - 1.4, FRONT + 1.5]
    case 'plaza':
      return [spot.x - 3.1, FRONT + 1.2]
    case 'station':
      return [spot.x, FRONT + 1.9]
    default:
      return [spot.x, FRONT + 1.3]
  }
}
const STREET_X = 2.5
const STREET_LEN = 80
/** 뒤쪽으로 뻗는 골목길 위치 */
const ALLEYS = [-13.5, 16.5]

const SIDEWALK = '#f2e4cc'
const ROAD = '#bdb2a7'
const STONE = '#e9dfcd'
const GLASS = '#cfeafa'
const DARK = '#6b5546'

// ── 공용 도형 ────────────────────────────────────────────────────────────
function flat(g: THREE.BufferGeometry) {
  const n = g.toNonIndexed()
  n.computeVertexNormals()
  return n
}
const PRISM = flat(new THREE.CylinderGeometry(1, 1, 1, 3, 1, false, Math.PI / 2))
const PYRAMID = flat(new THREE.ConeGeometry(1, 1, 4, 1, false, Math.PI / 4))
const BARREL = new THREE.CylinderGeometry(1, 1, 1, 18, 1, false, 0, Math.PI)
const CONE = flat(new THREE.ConeGeometry(1, 1, 8))

const tmpA = new THREE.Color()
const tmpB = new THREE.Color()
function mix(a: string, b: string, t: number): string {
  return '#' + tmpA.set(a).lerp(tmpB.set(b), t).getHexString()
}

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 박공지붕(삼각 지붕). pos는 지붕 바닥 중심 */
function Gable({ w, d, h, pos, color }: { w: number; d: number; h: number; pos: V3; color: string }) {
  return (
    <group position={pos} scale={[w, h / 1.5, d / 1.732]}>
      <mesh geometry={PRISM} position={[0, 0.5, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <Toon color={color} />
      </mesh>
    </group>
  )
}

function Pyramid({ w, d, h, pos, color }: { w: number; d: number; h: number; pos: V3; color: string }) {
  return (
    <mesh geometry={PYRAMID} position={[pos[0], pos[1] + h / 2, pos[2]]} scale={[w / 1.414, h, d / 1.414]} castShadow>
      <Toon color={color} />
    </mesh>
  )
}

/** 둥근 지붕(창고) */
function Barrel({ w, d, h, pos, color }: { w: number; d: number; h: number; pos: V3; color: string }) {
  return (
    <group position={pos} scale={[w, h, d / 2]}>
      <mesh geometry={BARREL} rotation={[0, 0, Math.PI / 2]} castShadow>
        <Toon color={color} />
      </mesh>
    </group>
  )
}

function Cone({ r, h, pos, color }: { r: number; h: number; pos: V3; color: string }) {
  return (
    <mesh geometry={CONE} position={[pos[0], pos[1] + h / 2, pos[2]]} scale={[r, h, r]} castShadow>
      <Toon color={color} />
    </mesh>
  )
}

/** 빛을 받지 않는 평평한 면(유리·무늬) */
function Pane({ size, pos, color }: { size: [number, number]; pos: V3; color: string }) {
  return (
    <mesh position={pos}>
      <planeGeometry args={size} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  )
}

/** 축이 z를 향하는 원판(바퀴·동전·시계) */
function Disc({ r, t = 0.2, pos, color }: { r: number; t?: number; pos: V3; color: string }) {
  return (
    <mesh position={pos} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[r, r, t, 18]} />
      <Toon color={color} />
    </mesh>
  )
}

/** 바닥의 상호작용 표시 */
function Ring({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <mesh position={[x, 0.09, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.4, 0.56, 36]} />
      <meshBasicMaterial color={color} transparent opacity={0.85} toneMapped={false} />
    </mesh>
  )
}

function Win({ x, y, z, w = 1.2, h = 1.0, frame }: { x: number; y: number; z: number; w?: number; h?: number; frame: string }) {
  return (
    <group position={[x, y, z]}>
      <Block size={[w + 0.16, h + 0.16, 0.1]} pos={[0, 0, 0]} color={frame} r={0.04} shadow={false} />
      <Pane size={[w, h]} pos={[0, 0, 0.056]} color={GLASS} />
      <Pane size={[w, h * 0.28]} pos={[0, -h * 0.36, 0.058]} color="#e3f3fb" />
      <Block size={[0.05, h, 0.04]} pos={[0, 0, 0.07]} color={frame} r={0.01} shadow={false} />
      <Block size={[w + 0.3, 0.08, 0.2]} pos={[0, -h / 2 - 0.1, 0.07]} color={frame} r={0.03} shadow={false} />
    </group>
  )
}

function Door({ x, z, color, w = 1.0, h = 1.75 }: { x: number; z: number; color: string; w?: number; h?: number }) {
  return (
    <group position={[x, 0, z]}>
      <Block size={[w + 0.2, h + 0.12, 0.08]} pos={[0, h / 2 + 0.04, 0]} color="#fffaf0" r={0.04} shadow={false} />
      <Block size={[w, h, 0.1]} pos={[0, h / 2, 0.03]} color={color} r={0.05} shadow={false} />
      <Pane size={[w * 0.5, h * 0.32]} pos={[0, h * 0.68, 0.085]} color={GLASS} />
      <Ball r={0.055} pos={[w * 0.32, h * 0.45, 0.11]} color="#f6c85f" />
    </group>
  )
}

/** 줄무늬 차양 */
function Awning({ x, y, z, w, a, b, depth = 0.95 }: { x: number; y: number; z: number; w: number; a: string; b: string; depth?: number }) {
  const n = Math.max(4, Math.round(w / 0.62))
  const sw = w / n
  return (
    <group position={[x, y, z]} rotation={[0.36, 0, 0]}>
      {Array.from({ length: n }, (_, i) => (
        <Block key={i} size={[sw, 0.07, depth]} pos={[-w / 2 + sw * (i + 0.5), 0, depth / 2]} color={i % 2 === 0 ? a : b} r={0.02} />
      ))}
    </group>
  )
}

function Shutter({ x, z, w, h }: { x: number; z: number; w: number; h: number }) {
  const lines = Math.floor(h / 0.24)
  return (
    <group position={[x, 0, z]}>
      <Block size={[w, h, 0.1]} pos={[0, h / 2, 0]} color="#d9dde1" r={0.03} shadow={false} />
      {Array.from({ length: lines }, (_, i) => (
        <Block key={i} size={[w - 0.08, 0.03, 0.02]} pos={[0, 0.2 + i * 0.24, 0.056]} color="#bcc3ca" r={0.005} shadow={false} />
      ))}
    </group>
  )
}

function Tree({ pos, color, s = 1, pine = false }: { pos: V3; color: string; s?: number; pine?: boolean }) {
  return (
    <group position={pos} scale={s}>
      <Cyl r={0.13} rTop={0.1} h={1.1} pos={[0, 0.55, 0]} color="#b08968" seg={8} />
      {pine ? (
        <>
          <Cone r={0.85} h={1.1} pos={[0, 0.7, 0]} color={color} />
          <Cone r={0.68} h={1.0} pos={[0, 1.35, 0]} color={color} />
          <Cone r={0.48} h={0.9} pos={[0, 1.95, 0]} color={color} />
        </>
      ) : (
        <>
          <Ball r={0.78} pos={[0, 1.75, 0]} color={color} />
          <Ball r={0.52} pos={[0.5, 1.4, 0.15]} color={color} />
          <Ball r={0.48} pos={[-0.48, 1.45, -0.1]} color={color} />
        </>
      )}
    </group>
  )
}

function LampPost({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.07} h={2.5} pos={[0, 1.25, 0]} color="#8a7566" seg={8} />
      <Cyl r={0.16} h={0.1} pos={[0, 0.1, 0]} color="#8a7566" seg={10} />
      <Block size={[0.5, 0.07, 0.07]} pos={[0.2, 2.5, 0]} color="#8a7566" r={0.02} shadow={false} />
      <mesh position={[0.42, 2.34, 0]}>
        <icosahedronGeometry args={[0.17, 2]} />
        <meshBasicMaterial color="#fff3c9" toneMapped={false} />
      </mesh>
    </group>
  )
}

function Bench({ x, z, color, rotY = 0 }: { x: number; z: number; color: string; rotY?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Block size={[1.4, 0.1, 0.44]} pos={[0, 0.42, 0]} color={color} r={0.04} />
      <Block size={[1.4, 0.42, 0.09]} pos={[0, 0.72, -0.2]} color={color} r={0.04} />
      <Block size={[0.1, 0.42, 0.4]} pos={[-0.55, 0.2, 0]} color="#8a7566" r={0.03} />
      <Block size={[0.1, 0.42, 0.4]} pos={[0.55, 0.2, 0]} color="#8a7566" r={0.03} />
    </group>
  )
}

function Planter({ x, z, pot, leaf, flower }: { x: number; z: number; pot: string; leaf: string; flower?: string }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.2} rTop={0.26} h={0.36} pos={[0, 0.18, 0]} color={pot} seg={12} />
      <Ball r={0.3} pos={[0, 0.58, 0]} color={leaf} />
      {flower && <Ball r={0.1} pos={[0.12, 0.84, 0.1]} color={flower} />}
    </group>
  )
}

/** 장소 이름표(화면 글자) */
function PlaceTag({ spot, pos, mine = false, name }: { spot: TownSpot; pos: V3; mine?: boolean; name?: string }) {
  return (
    <Label position={pos}>
      <div
        className={
          'flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 py-1 font-display text-[15px] shadow-[0_3px_0_0_rgba(91,70,54,0.16)] ' +
          (mine
            ? 'border-accent-deep bg-accent text-white'
            : spot.locked
              ? 'border-line bg-cream/90 text-ink-soft'
              : 'border-line bg-paper text-ink')
        }
      >
        <span>{spot.emoji}</span>
        <span>{name ?? spot.name}</span>
        {spot.kind === 'locked' && <span className="rounded-full bg-ink/10 px-1.5 py-0.5 text-[11px]">이웃 가게</span>}
      </div>
    </Label>
  )
}

// ── 건물 ────────────────────────────────────────────────────────────────
interface Ctx {
  palette: Palette
  season: Season
  /** 겨울에는 지붕에 눈이 쌓입니다. */
  roof: (c: string) => string
  leaf: string
}

function MyShop({ spot, c, name }: { spot: TownSpot; c: Ctx; name?: string }) {
  const p = c.palette
  const x = spot.x
  const w = 6.6
  const d = 5
  const h = 3
  const cz = FRONT - d / 2
  return (
    <group>
      <Block size={[w, h, d]} pos={[x, h / 2, cz]} color={p.wall} r={0.08} />
      <Block size={[w + 0.12, 0.4, d + 0.12]} pos={[x, 0.2, cz]} color={p.trim} r={0.05} shadow={false} />
      <Gable w={w + 0.7} d={d + 0.8} h={1.8} pos={[x, h, cz]} color={c.roof(p.woodDark)} />
      <Block size={[0.6, 1.2, 0.6]} pos={[x + 2.1, h + 1.1, cz - 0.6]} color={p.trim} r={0.05} />
      <Block size={[0.74, 0.14, 0.74]} pos={[x + 2.1, h + 1.74, cz - 0.6]} color={c.roof(p.woodDark)} r={0.04} />

      {/* 정면: 문·큰 창·간판·차양 */}
      <Door x={x} z={FRONT + 0.02} color={p.wood} w={1.1} />
      <Win x={x - 2.05} y={1.3} z={FRONT + 0.03} w={1.9} h={1.25} frame={p.wood} />
      <Win x={x + 2.05} y={1.3} z={FRONT + 0.03} w={1.9} h={1.25} frame={p.wood} />
      <Block size={[2.7, 0.5, 0.12]} pos={[x, 2.68, FRONT + 0.08]} color={p.wood} r={0.08} shadow={false} />
      <Block size={[2.46, 0.3, 0.04]} pos={[x, 2.68, FRONT + 0.15]} color={p.top} r={0.05} shadow={false} />
      <Awning x={x} y={2.36} z={FRONT + 0.05} w={w - 0.2} a={p.accent} b="#fffaf0" />
      <Block size={[1.3, 0.04, 0.7]} pos={[x, 0.08, FRONT + 0.55]} color={p.accent} r={0.01} shadow={false} />
      <Planter x={x - 0.95} z={FRONT + 0.4} pot={p.pot} leaf={c.leaf} flower={p.accent} />
      <Planter x={x + 0.95} z={FRONT + 0.4} pot={p.pot} leaf={c.leaf} flower="#f6c85f" />

      {/* 테라스 자리 */}
      <group position={[x - 2.3, 0, FRONT + 1.25]}>
        <Cyl r={0.34} h={0.06} pos={[0, 0.72, 0]} color={p.top} seg={20} />
        <Cyl r={0.045} h={2.1} pos={[0, 1.05, 0]} color={p.woodDark} seg={8} />
        <Cone r={1.0} h={0.5} pos={[0, 1.95, 0]} color={p.accent} />
        <Cyl r={0.15} h={0.07} pos={[-0.55, 0.44, 0.1]} color={p.fabric} />
        <Cyl r={0.035} h={0.42} pos={[-0.55, 0.21, 0.1]} color={p.woodDark} seg={8} />
        <Cyl r={0.15} h={0.07} pos={[0.55, 0.44, 0.1]} color={p.fabric} />
        <Cyl r={0.035} h={0.42} pos={[0.55, 0.21, 0.1]} color={p.woodDark} seg={8} />
      </group>

      {/* 커피잔 간판 */}
      <group position={[x + 2.75, 0, FRONT + 1.0]}>
        <Cyl r={0.07} h={2.0} pos={[0, 1.0, 0]} color={p.woodDark} seg={8} />
        <Cyl r={0.3} rTop={0.38} h={0.46} pos={[0, 2.25, 0]} color="#fffaf0" seg={16} />
        <Cyl r={0.32} h={0.04} pos={[0, 2.47, 0]} color="#a97b54" seg={16} />
        <mesh position={[0.4, 2.26, 0]} castShadow>
          <torusGeometry args={[0.15, 0.045, 8, 14]} />
          <Toon color="#fffaf0" />
        </mesh>
        <Ball r={0.11} pos={[-0.06, 2.75, 0]} color="#ffffff" />
        <Ball r={0.08} pos={[0.07, 2.95, 0]} color="#ffffff" />
      </group>

      {/* 입간판 */}
      <group position={[x + 1.5, 0, FRONT + 1.35]}>
        <Block size={[0.6, 0.86, 0.06]} pos={[0, 0.43, 0.1]} color={p.woodDark} r={0.03} rot={[-0.2, 0, 0]} />
        <Block size={[0.6, 0.86, 0.06]} pos={[0, 0.43, -0.1]} color={p.woodDark} r={0.03} rot={[0.2, 0, 0]} />
        <Block size={[0.46, 0.6, 0.02]} pos={[0, 0.47, 0.145]} color="#fffaf0" r={0.02} rot={[-0.2, 0, 0]} shadow={false} />
      </group>

      <Ring x={x} z={FRONT + 1.1} color={p.accent} />
      <PlaceTag spot={spot} pos={[x, h + 2.35, cz]} mine name={name} />
    </group>
  )
}

function Bank({ spot, c }: { spot: TownSpot; c: Ctx }) {
  const x = spot.x
  const w = 6.6
  const d = 5
  const h = 3.4
  const cz = FRONT - d / 2
  const roof = c.roof('#8fa9c9')
  return (
    <group>
      <Block size={[w, h, d]} pos={[x, h / 2, cz]} color="#f6f0e4" r={0.08} />
      <Block size={[w + 0.3, 0.3, d + 0.3]} pos={[x, h + 0.1, cz]} color={roof} r={0.06} />
      {/* 계단과 기둥 현관 */}
      <Block size={[6.2, 0.2, 1.7]} pos={[x, 0.1, FRONT + 0.75]} color={STONE} r={0.04} />
      <Block size={[5.6, 0.2, 1.3]} pos={[x, 0.3, FRONT + 0.6]} color={STONE} r={0.04} />
      {[-2.25, -0.85, 0.85, 2.25].map((dx) => (
        <group key={dx} position={[x + dx, 0.4, FRONT + 0.9]}>
          <Cyl r={0.2} h={2.5} pos={[0, 1.25, 0]} color="#fffaf0" seg={14} />
          <Block size={[0.54, 0.14, 0.54]} pos={[0, 0.07, 0]} color={STONE} r={0.03} />
          <Block size={[0.54, 0.14, 0.54]} pos={[0, 2.5, 0]} color={STONE} r={0.03} />
        </group>
      ))}
      <Block size={[5.9, 0.36, 1.5]} pos={[x, 3.15, FRONT + 0.6]} color="#efe5d2" r={0.05} />
      <Gable w={5.9} d={1.5} h={1.15} pos={[x, 3.33, FRONT + 0.6]} color={roof} />
      <Disc r={0.3} t={0.08} pos={[x, 3.74, FRONT + 1.36]} color="#f6c85f" />
      <Door x={x} z={FRONT + 0.02} color="#5f8f8a" w={1.3} h={1.95} />
      <Win x={x - 1.6} y={1.75} z={FRONT + 0.03} w={0.8} h={1.5} frame="#d9cdb6" />
      <Win x={x + 1.6} y={1.75} z={FRONT + 0.03} w={0.8} h={1.5} frame="#d9cdb6" />
      {/* 현금 인출기 */}
      <group position={[x + 3.0, 0, FRONT + 0.5]}>
        <Block size={[0.7, 1.5, 0.5]} pos={[0, 0.75, 0]} color="#8fa9c9" r={0.06} />
        <Pane size={[0.44, 0.34]} pos={[0, 1.05, 0.256]} color="#dff3fb" />
        <Block size={[0.44, 0.08, 0.06]} pos={[0, 0.72, 0.26]} color="#f6c85f" r={0.02} shadow={false} />
      </group>
      <Ring x={x} z={FRONT + 2.0} color="#8fa9c9" />
      <PlaceTag spot={spot} pos={[x, h + 1.9, cz]} />
    </group>
  )
}

function Market({ spot, c }: { spot: TownSpot; c: Ctx }) {
  const x = spot.x
  const w = 8.6
  const d = 6
  const h = 3
  const cz = FRONT - d / 2
  const fruit = ['#f3a36b', '#e9788a', '#9bc6a2', '#f6c85f']
  return (
    <group>
      <Block size={[w, h, d]} pos={[x, h / 2, cz]} color="#efe2c6" r={0.08} />
      <Barrel w={w + 0.3} d={d + 0.4} h={1.6} pos={[x, h, cz]} color={c.roof('#8db9c7')} />
      {/* 큰 출입구(셔터 반쯤 올림) */}
      <Block size={[3.8, 2.4, 0.1]} pos={[x - 1.4, 1.2, FRONT + 0.02]} color={DARK} r={0.04} shadow={false} />
      <Block size={[3.8, 0.75, 0.16]} pos={[x - 1.4, 2.05, FRONT + 0.06]} color="#d9dde1" r={0.04} shadow={false} />
      {[0, 1, 2].map((i) => (
        <Block key={i} size={[3.7, 0.03, 0.02]} pos={[x - 1.4, 1.82 + i * 0.22, FRONT + 0.15]} color="#bcc3ca" r={0.005} shadow={false} />
      ))}
      <Block size={[0.9, 0.7, 0.8]} pos={[x - 2.5, 0.35, FRONT + 0.5]} color="#cf9f70" r={0.04} />
      <Block size={[0.8, 0.6, 0.7]} pos={[x - 2.45, 1.0, FRONT + 0.5]} color="#dcb48e" r={0.04} />
      <Block size={[0.9, 0.7, 0.8]} pos={[x - 1.5, 0.35, FRONT + 0.45]} color="#dcb48e" r={0.04} />
      <Win x={x + 2.5} y={1.5} z={FRONT + 0.03} w={1.9} h={1.1} frame="#b08f69" />
      <Awning x={x + 2.5} y={2.4} z={FRONT + 0.05} w={2.7} a="#7fbf92" b="#fffaf0" depth={0.85} />
      {/* 과일 좌판 */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[x + 1.6 + i * 0.9, 0, FRONT + 0.95]}>
          <Block size={[0.8, 0.5, 0.7]} pos={[0, 0.25, 0]} color="#cf9f70" r={0.04} />
          {[-0.2, 0.2].map((dx) =>
            [-0.15, 0.15].map((dz) => (
              <Ball key={dx + '_' + dz} r={0.15} pos={[dx, 0.58, dz]} color={fruit[(i + (dx > 0 ? 1 : 0)) % fruit.length]} />
            )),
          )}
        </group>
      ))}
      <Ball r={0.36} pos={[x + 0.75, 0.3, FRONT + 0.6]} color="#e8d9b5" scale={[1, 0.85, 0.8]} />
      <Ball r={0.33} pos={[x + 0.6, 0.78, FRONT + 0.55]} color="#f0e3c2" scale={[1, 0.8, 0.8]} />
      {/* 배달 트럭 */}
      <group position={[x - 4.2, 0, 1.35]}>
        <Block size={[2.2, 1.25, 1.25]} pos={[-0.35, 1.0, 0]} color="#fffaf0" r={0.08} />
        <Block size={[1.0, 0.95, 1.2]} pos={[1.3, 0.85, 0]} color="#7fbf92" r={0.1} />
        <Pane size={[0.6, 0.4]} pos={[1.36, 1.0, 0.606]} color={GLASS} />
        <Block size={[3.3, 0.16, 1.2]} pos={[0.15, 0.38, 0]} color="#8a7566" r={0.04} />
        <Disc r={0.3} t={1.36} pos={[-0.9, 0.3, 0]} color="#5b5049" />
        <Disc r={0.3} t={1.36} pos={[1.2, 0.3, 0]} color="#5b5049" />
      </group>
      <Ring x={x - 1.4} z={FRONT + 1.5} color="#7fbf92" />
      <PlaceTag spot={spot} pos={[x, h + 2.1, cz]} />
    </group>
  )
}

const LOCKED_LOOK: Record<string, { wall: string; roof: string; kind: 'flat' | 'gable' | 'pyramid' }> = {
  it: { wall: '#e1e8ef', roof: '#a9b8ca', kind: 'flat' },
  retail: { wall: '#f1e3e6', roof: '#d6b0b8', kind: 'gable' },
  service: { wall: '#e3ece2', roof: '#a9c6ae', kind: 'pyramid' },
}

/** 아직 열지 않은 업종의 가게(셔터가 내려가 있음) */
function LockedShop({ spot, c }: { spot: TownSpot; c: Ctx }) {
  const look = LOCKED_LOOK[spot.id] ?? LOCKED_LOOK.it
  const x = spot.x
  const w = 5.6
  const d = 4.6
  const h = 2.9
  const cz = FRONT - d / 2
  const roof = c.roof(look.roof)
  return (
    <group>
      <Block size={[w, h, d]} pos={[x, h / 2, cz]} color={look.wall} r={0.08} />
      {look.kind === 'gable' && <Gable w={w + 0.6} d={d + 0.7} h={1.6} pos={[x, h, cz]} color={roof} />}
      {look.kind === 'pyramid' && <Pyramid w={w + 0.7} d={d + 0.7} h={1.7} pos={[x, h, cz]} color={roof} />}
      {look.kind === 'flat' && (
        <>
          <Block size={[w + 0.3, 0.3, d + 0.3]} pos={[x, h + 0.1, cz]} color={roof} r={0.06} />
          <Cyl r={0.04} h={1.1} pos={[x + 1.6, h + 0.8, cz]} color="#8a7566" seg={6} />
          <Disc r={0.34} t={0.06} pos={[x + 1.6, h + 1.3, cz + 0.08]} color="#f1f4f7" />
        </>
      )}
      <Shutter x={x - 0.2} z={FRONT + 0.03} w={2.3} h={2.0} />
      <Block size={[1.3, 1.1, 0.08]} pos={[x + 1.85, 1.45, FRONT + 0.03]} color="#fffaf0" r={0.04} shadow={false} />
      <Pane size={[1.14, 0.94]} pos={[x + 1.85, 1.45, FRONT + 0.075]} color="#f3ead9" />
      <Block size={[3.2, 0.44, 0.1]} pos={[x, 2.5, FRONT + 0.06]} color={mix(look.roof, '#ffffff', 0.35)} r={0.08} shadow={false} />
      {/* 공사 안내 고깔 */}
      {[-1.5, 1.2].map((dx) => (
        <group key={dx} position={[x + dx, 0, FRONT + 1.0]}>
          <Block size={[0.36, 0.05, 0.36]} pos={[0, 0.03, 0]} color="#f3a36b" r={0.02} />
          <Cone r={0.15} h={0.52} pos={[0, 0.05, 0]} color="#f3a36b" />
          <Cyl r={0.085} h={0.07} pos={[0, 0.3, 0]} color="#ffffff" seg={8} />
        </group>
      ))}
      <Block size={[2.6, 0.08, 0.05]} pos={[x - 0.15, 0.42, FRONT + 1.0]} color="#f6c85f" r={0.02} shadow={false} />
      <PlaceTag spot={spot} pos={[x, h + 2.0, cz]} />
    </group>
  )
}

function Plaza({ spot, c }: { spot: TownSpot; c: Ctx }) {
  const p = c.palette
  const x = spot.x
  const cz = FRONT - 3.6
  const water = c.season === 'winter' ? '#e6f2fa' : '#a9dff5'
  const notes = ['#f6c85f', '#f3a6a0', '#9fd3c0', '#c5b4ea', '#ffffff']
  return (
    <group>
      <Block size={[spot.w, 0.08, 8.2]} pos={[x, 0.04, FRONT - 4.0]} color={SIDEWALK} r={0.03} shadow={false} />
      <Cyl r={4.3} h={0.06} pos={[x, 0.1, cz]} color="#f8eeda" seg={40} shadow={false} />
      <Cyl r={2.7} h={0.06} pos={[x, 0.13, cz]} color={mix(p.accent, '#fffaf0', 0.72)} seg={36} shadow={false} />
      {/* 분수 */}
      <Cyl r={1.5} h={0.46} pos={[x, 0.35, cz]} color={STONE} seg={24} />
      <Cyl r={1.3} h={0.06} pos={[x, 0.58, cz]} color={water} seg={24} shadow={false} />
      <Cyl r={0.2} h={1.1} pos={[x, 1.1, cz]} color={STONE} seg={10} />
      <Cyl r={0.3} rTop={0.72} h={0.26} pos={[x, 1.72, cz]} color={STONE} seg={18} />
      <Cyl r={0.62} h={0.05} pos={[x, 1.86, cz]} color={water} seg={18} shadow={false} />
      <Ball r={0.17} pos={[x, 2.05, cz]} color={water} />
      {/* 시계탑 */}
      <group position={[x, 0, FRONT - 8.4]}>
        <Block size={[1.8, 5.4, 1.8]} pos={[0, 2.7, 0]} color="#f8edd9" r={0.08} />
        <Block size={[2.0, 0.22, 2.0]} pos={[0, 3.55, 0]} color={p.trim} r={0.05} />
        <Block size={[2.1, 0.22, 2.1]} pos={[0, 5.4, 0]} color={p.trim} r={0.05} />
        <Pyramid w={2.5} d={2.5} h={1.7} pos={[0, 5.5, 0]} color={c.roof('#e58f76')} />
        <Disc r={0.62} t={0.08} pos={[0, 4.5, 0.92]} color="#ffffff" />
        <Block size={[0.06, 0.44, 0.03]} pos={[0, 4.68, 0.98]} color={DARK} r={0.01} shadow={false} />
        <Block size={[0.3, 0.06, 0.03]} pos={[0.13, 4.5, 0.98]} color={DARK} r={0.01} shadow={false} />
        <Door x={0} z={0.92} color={p.wood} w={0.8} h={1.4} />
      </group>
      {/* 마을 게시판 */}
      <group position={[x - 3.1, 0, FRONT + 0.3]}>
        <Cyl r={0.07} h={1.7} pos={[-0.95, 0.85, 0]} color={p.woodDark} seg={8} />
        <Cyl r={0.07} h={1.7} pos={[0.95, 0.85, 0]} color={p.woodDark} seg={8} />
        <Block size={[2.1, 1.05, 0.1]} pos={[0, 1.2, 0]} color={p.wood} r={0.04} />
        <Gable w={2.5} d={0.6} h={0.36} pos={[0, 1.76, 0]} color={c.roof('#e58f76')} />
        {notes.map((n, i) => (
          <Block
            key={i}
            size={[0.3, 0.36, 0.02]}
            pos={[-0.76 + i * 0.38, 1.2 + (i % 2 === 0 ? 0.1 : -0.08), 0.06]}
            color={n}
            r={0.01}
            rot={[0, 0, (i % 3) * 0.08 - 0.08]}
            shadow={false}
          />
        ))}
      </group>
      <Ring x={x - 3.1} z={FRONT + 1.2} color="#f6c85f" />
      <Bench x={x - 3.3} z={cz - 0.4} color={p.wood} rotY={Math.PI / 2.4} />
      <Bench x={x + 3.3} z={cz - 0.4} color={p.wood} rotY={-Math.PI / 2.4} />
      {[-1, 1].map((s) => (
        <group key={s} position={[x + s * 3.9, 0, FRONT + 0.2]}>
          <Block size={[1.3, 0.3, 0.7]} pos={[0, 0.2, 0]} color={STONE} r={0.06} />
          <Ball r={0.26} pos={[-0.3, 0.5, 0]} color={c.leaf} />
          <Ball r={0.26} pos={[0.3, 0.5, 0]} color={c.leaf} />
          <Ball r={0.13} pos={[0, 0.62, 0.1]} color={s > 0 ? p.accent : '#f6c85f'} />
        </group>
      ))}
      <PlaceTag spot={spot} pos={[x, 7.9, FRONT - 8.4]} />
    </group>
  )
}

function Station({ spot, c }: { spot: TownSpot; c: Ctx }) {
  const x = spot.x
  return (
    <group>
      <group position={[x, 0, FRONT + 0.7]}>
        <Cyl r={0.06} h={2.2} pos={[-1.4, 1.1, 0]} color="#8a7566" seg={8} />
        <Cyl r={0.06} h={2.2} pos={[1.4, 1.1, 0]} color="#8a7566" seg={8} />
        <Block size={[3.4, 0.14, 1.4]} pos={[0, 2.25, 0.2]} color={c.roof('#9fd3c0')} r={0.05} />
        <Block size={[2.8, 1.3, 0.06]} pos={[0, 1.25, -0.1]} color="#e3f3fb" r={0.03} opacity={0.75} shadow={false} />
        <Bench x={0} z={0.25} color={c.palette.wood} />
      </group>
      <group position={[x + 2.2, 0, FRONT + 1.6]}>
        <Cyl r={0.05} h={2.4} pos={[0, 1.2, 0]} color="#8a7566" seg={8} />
        <Disc r={0.3} t={0.06} pos={[0, 2.5, 0]} color="#f6c85f" />
      </group>
      {/* 버스 */}
      <group position={[x - 0.6, 0, 1.4]}>
        <Block size={[4.0, 1.7, 1.5]} pos={[0, 1.2, 0]} color="#f6c85f" r={0.16} />
        <Block size={[3.9, 0.2, 1.4]} pos={[0, 2.1, 0]} color="#fffaf0" r={0.08} />
        <Pane size={[3.3, 0.6]} pos={[-0.1, 1.5, 0.756]} color={GLASS} />
        {[-1.0, 0, 1.0].map((dx) => (
          <Block key={dx} size={[0.07, 0.6, 0.02]} pos={[dx, 1.5, 0.76]} color="#f6c85f" r={0.01} shadow={false} />
        ))}
        <Block size={[3.9, 0.12, 0.02]} pos={[0, 0.85, 0.76]} color="#ee8c6e" r={0.01} shadow={false} />
        <Disc r={0.34} t={1.6} pos={[-1.2, 0.34, 0]} color="#5b5049" />
        <Disc r={0.34} t={1.6} pos={[1.2, 0.34, 0]} color="#5b5049" />
      </group>
      <Ring x={x} z={FRONT + 1.9} color="#9fd3c0" />
      <PlaceTag spot={spot} pos={[x, 3.5, FRONT + 0.7]} />
    </group>
  )
}

// ── 뒤쪽 주택가·언덕 ─────────────────────────────────────────────────────
const HOUSE_WALL = ['#fdf3e2', '#f7ead8', '#eef3ea', '#f3ecf7', '#fbeee6']
const HOUSE_ROOF = ['#e58f76', '#7fb3c8', '#9bc6a2', '#e9b76a', '#c6a3d8']

function Backdrop({ c, treeColor }: { c: Ctx; treeColor: string }) {
  const items = useMemo(() => {
    const r = rng(20261127)
    const houses: { x: number; z: number; w: number; h: number; wall: string; roof: string; pyramid: boolean }[] = []
    const trees: { x: number; z: number; s: number; pine: boolean }[] = []
    for (const z of [-17.5, -25.5, -33.5]) {
      for (let x = -42; x <= 46; x += 5.4 + r() * 1.6) {
        if (ALLEYS.some((a) => Math.abs(x - a) < 3.4)) continue
        if (r() < 0.22) {
          trees.push({ x, z: z + r() * 2 - 1, s: 1.1 + r() * 0.6, pine: r() < 0.4 })
          continue
        }
        houses.push({
          x,
          z: z + r() * 1.2 - 0.6,
          w: 3.2 + r() * 1.2,
          h: 2.1 + r() * 0.9,
          wall: HOUSE_WALL[Math.floor(r() * HOUSE_WALL.length)],
          roof: HOUSE_ROOF[Math.floor(r() * HOUSE_ROOF.length)],
          pyramid: r() < 0.25,
        })
        if (r() < 0.6) trees.push({ x: x + 2.7, z: z + 1.6 + r(), s: 0.9 + r() * 0.5, pine: r() < 0.3 })
      }
    }
    // 가게 줄 바로 뒤 가로수
    for (let x = -40; x <= 44; x += 4.2 + r() * 2.4) {
      if (ALLEYS.some((a) => Math.abs(x - a) < 2.2)) continue
      trees.push({ x, z: -10.2 - r() * 2.2, s: 1.2 + r() * 0.7, pine: r() < 0.3 })
    }
    return { houses, trees }
  }, [])
  const pine = c.season === 'winter' ? '#dfeee6' : '#79b08a'
  const hill = mix(SEASON_LOOK[c.season].ground, c.season === 'winter' ? '#dfe8f0' : '#8fc49b', 0.45)
  return (
    <group>
      {items.houses.map((h, i) => (
        <group key={i} position={[h.x, 0, h.z]}>
          <Block size={[h.w, h.h, 3.2]} pos={[0, h.h / 2, 0]} color={h.wall} r={0.07} shadow={false} />
          {h.pyramid ? (
            <Pyramid w={h.w + 0.6} d={3.8} h={1.5} pos={[0, h.h, 0]} color={c.roof(h.roof)} />
          ) : (
            <Gable w={h.w + 0.5} d={3.8} h={1.4} pos={[0, h.h, 0]} color={c.roof(h.roof)} />
          )}
          <Block size={[0.7, 1.2, 0.06]} pos={[-h.w * 0.2, 0.6, 1.62]} color="#cf9f70" r={0.03} shadow={false} />
          <Pane size={[0.8, 0.7]} pos={[h.w * 0.22, 1.25, 1.61]} color={GLASS} />
        </group>
      ))}
      {items.trees.map((t, i) => (
        <Tree key={i} pos={[t.x, 0, t.z]} s={t.s} pine={t.pine} color={t.pine ? pine : treeColor} />
      ))}
      {/* 멀리 보이는 언덕 */}
      {[
        [-34, -47, 13],
        [-12, -50, 16],
        [14, -48, 14],
        [38, -51, 17],
      ].map(([x, z, r]) => (
        <mesh key={x} position={[x, -1.2, z]} scale={[1.5, 0.5, 1]}>
          <icosahedronGeometry args={[r, 2]} />
          <meshToonMaterial color={hill} gradientMap={toonGradient()} />
        </mesh>
      ))}
    </group>
  )
}

// ── 길·보도·가로 시설 ────────────────────────────────────────────────────
function Street({ c, treeColor }: { c: Ctx; treeColor: string }) {
  const p = c.palette
  const x0 = STREET_X - STREET_LEN / 2
  const dashes = useMemo(() => Array.from({ length: Math.floor(STREET_LEN / 2.6) }, (_, i) => x0 + 1.3 + i * 2.6), [x0])
  const hedge = useMemo(() => Array.from({ length: Math.floor(STREET_LEN / 1.7) }, (_, i) => x0 + 0.8 + i * 1.7), [x0])
  const bush = c.season === 'winter' ? '#eef3f7' : c.season === 'autumn' ? '#d9b45f' : c.season === 'spring' ? '#a9d6a0' : '#7fc48a'
  const flowers = ['#f7b6c2', '#f6c85f', '#ffffff', p.accent]
  return (
    <group>
      {/* 가게 앞 보도 · 찻길 · 건너편 보도 */}
      <Block size={[STREET_LEN, 0.1, 2.5]} pos={[STREET_X, 0.02, FRONT + 1.2]} color={SIDEWALK} r={0.03} shadow={false} />
      <Block size={[STREET_LEN, 0.04, 4.0]} pos={[STREET_X, 0.0, 2.45]} color={ROAD} r={0.01} shadow={false} />
      <Block size={[STREET_LEN, 0.1, 1.9]} pos={[STREET_X, 0.02, 5.4]} color={SIDEWALK} r={0.03} shadow={false} />
      {dashes.map((x) =>
        Math.abs(x - 0) < 1.6 || Math.abs(x - 9.5) < 1.6 ? null : (
          <Block key={x} size={[1.2, 0.02, 0.14]} pos={[x, 0.03, 2.45]} color="#f7efe0" r={0.005} shadow={false} />
        ),
      )}
      {/* 횡단보도 */}
      {[0, 9.5].map((cx) =>
        [0, 1, 2, 3, 4].map((i) => (
          <Block key={cx + '_' + i} size={[2.0, 0.02, 0.4]} pos={[cx, 0.03, 0.95 + i * 0.75]} color="#f7efe0" r={0.005} shadow={false} />
        )),
      )}
      {/* 뒤로 뻗는 골목과 뒷길 */}
      {ALLEYS.map((ax) => (
        <Block key={ax} size={[2.6, 0.04, 34]} pos={[ax, 0.0, FRONT - 17]} color={SIDEWALK} r={0.01} shadow={false} />
      ))}
      {[-21.5, -29.5].map((z) => (
        <Block key={z} size={[STREET_LEN + 12, 0.04, 2.2]} pos={[STREET_X, 0.0, z]} color={SIDEWALK} r={0.01} shadow={false} />
      ))}

      {/* 가로수(건물 사이 빈자리) */}
      {[-33.4, -24.9, -4.5, 25.75, 33.3].map((x) => (
        <group key={x}>
          <Cyl r={0.42} h={0.05} pos={[x, 0.08, FRONT + 2.0]} color="#d9c7a8" seg={14} shadow={false} />
          <Tree pos={[x, 0, FRONT + 2.0]} color={treeColor} s={1.05} />
        </group>
      ))}
      {/* 건너편: 가로등·벤치·낮은 울타리 */}
      {[-30, -21, -12, -3, 6, 15, 24, 33].map((x) => (
        <LampPost key={x} x={x} z={4.85} />
      ))}
      {[-7.5, 3.2, 12, 27].map((x) => (
        <Bench key={x} x={x} z={5.85} color={p.wood} rotY={Math.PI} />
      ))}
      {hedge.map((x, i) => (
        <group key={x}>
          <Ball r={0.52} pos={[x, 0.3, 7.0]} color={bush} scale={[1.25, 0.9, 1]} />
          {c.season !== 'winter' && i % 3 === 0 && <Ball r={0.13} pos={[x + 0.5, 0.2, 7.9]} color={flowers[i % flowers.length]} />}
        </group>
      ))}
      {/* 우체통 */}
      <group position={[4.0, 0, FRONT + 0.6]}>
        <Cyl r={0.06} h={0.7} pos={[0, 0.35, 0]} color="#8a7566" seg={8} />
        <Block size={[0.42, 0.5, 0.34]} pos={[0, 0.92, 0]} color="#e9788a" r={0.1} />
      </group>
    </group>
  )
}

// ── 마을 주민 ────────────────────────────────────────────────────────────
const FOLK: AvatarLook[] = [
  { animal: 'otter', fur: '#b98f72', accent: '#f3e0cc', outfit: '#9fd3c0' },
  { animal: 'penguin', fur: '#5d6b86', accent: '#ffffff', outfit: '#f6c85f' },
  { animal: 'fox', fur: '#f0a36b', accent: '#fff6e6', outfit: '#8fb8de' },
  { animal: 'bear', fur: '#c9a184', accent: '#f6e2cc', outfit: '#e9788a' },
  { animal: 'cat', fur: '#d9d3cf', accent: '#ffffff', outfit: '#c5b4ea' },
  { animal: 'rabbit', fur: '#fff3e6', accent: '#f7c6d0', outfit: '#8fc9a8' },
  { animal: 'deer', fur: '#dcb48e', accent: '#fbefe0', outfit: '#f3a36b' },
  { animal: 'hamster', fur: '#f6d9a6', accent: '#ffffff', outfit: '#8fa9c9' },
  { animal: 'owl', fur: '#b9a48c', accent: '#f6ead9', outfit: '#5b6b8c' },
]

/** 보도 폭(z 범위). 주민은 이 안에서만 옆으로 비켜 걷습니다. */
const NEAR_WALK: [number, number] = [FRONT + 0.6, 0.35]
const FAR_WALK: [number, number] = [4.75, 5.75]

/**
 * 길을 따라 왔다 갔다 하는 주민. 앞에 누가 있으면 옆으로 비켜 지나가고(마주 오면 서로 오른쪽으로),
 * 비킬 수 없으면 잠깐 기다렸다가 돌아섭니다. 누구와도 겹치지 않아요.
 */
function Stroller({
  look,
  x0,
  x1,
  z,
  speed = 1,
  phase = 0,
}: {
  look: AvatarLook
  x0: number
  x1: number
  z: number
  speed?: number
  phase?: number
}) {
  const ref = useRef<THREE.Group>(null)
  const [walking, setWalking] = useState(true)
  // phase만큼 미리 걸어 둔 자리에서 시작합니다.
  const span = x1 - x0
  const t0 = phase % (span * 2)
  const startDir = t0 < span ? 1 : -1
  const body = useBody(t0 < span ? x0 + t0 : x1 - (t0 - span), z)
  const state = useRef({
    dir: startDir,
    off: 0,
    stuck: 0,
    patience: 1.2 + (phase % 7) * 0.15,
    walking: true,
    facing: (startDir * Math.PI) / 2,
  })

  useFrame((_, delta) => {
    const g = ref.current
    if (!g) return
    const s = state.current
    const dt = Math.min(delta, 0.05)
    const [zMin, zMax] = z < 2 ? NEAR_WALK : FAR_WALK
    // 앞쪽 2.4m 안에 길을 막는 사람이 있으면 어느 쪽으로 비킬지 정합니다.
    let steer = 0
    let nearest = 2.4
    for (const o of crowd.bodies) {
      if (o === body || o.r <= 0) continue
      const ahead = (o.x - body.x) * s.dir
      const side = o.z - body.z
      if (ahead < -0.3 || ahead > nearest || Math.abs(side) > o.r + body.r + 0.3) continue
      nearest = ahead
      steer = Math.abs(side) < 0.08 ? s.dir : side > 0 ? -1 : 1
    }
    const lane = Math.min(zMax, Math.max(zMin, z + steer * 0.95))
    s.off += (lane - z - s.off) * Math.min(1, dt * 2.2)
    const nx = body.x + s.dir * speed * 0.95 * dt
    const nz = z + s.off
    let moving = true
    if (!hitBody(crowd.bodies, nx, nz, body.r, body.x, body.z, body, 0.05)) {
      body.x = nx
      body.z = nz
      s.stuck = 0
    } else if (!hitBody(crowd.bodies, body.x, nz, body.r, body.x, body.z, body, 0.05)) {
      // 앞은 막혔어도 옆으로는 비켜섭니다.
      body.z = nz
      moving = false
      s.stuck += dt
    } else {
      moving = false
      s.stuck += dt
    }
    // 길 끝에 닿았거나, 대표가 밀거나, 오래 막혀 있으면 돌아섭니다.
    if (body.x >= x1 || body.x <= x0 || s.stuck > s.patience || body.pushed > 0.3) {
      if (body.x >= x1) s.dir = -1
      else if (body.x <= x0) s.dir = 1
      else s.dir = -s.dir
      s.stuck = 0
      body.pushed = 0
    }
    let diff = (s.dir > 0 ? Math.PI / 2 : -Math.PI / 2) - s.facing
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    s.facing += diff * Math.min(1, dt * 8)
    if (moving !== s.walking) {
      s.walking = moving
      setWalking(moving)
    }
    g.position.set(body.x, 0, body.z)
    g.rotation.y = s.facing
  })
  return (
    <group ref={ref} position={[body.x, 0, body.z]}>
      <Character look={look} walking={walking} />
    </group>
  )
}

/** 제자리에 서 있는 주민. 대표와 산책하는 주민이 통과하지 못합니다. */
function Standing({ position, ...rest }: Omit<Parameters<typeof Character>[0], 'position'> & { position: [number, number, number] }) {
  useBody(position[0], position[2])
  return <Character position={position} {...rest} />
}

function Townsfolk({ founder, avoid }: { founder: AvatarLook | null; avoid?: AvatarLook }) {
  // 산책하는 주민은 손님처럼 그때그때 뽑은 모습이에요(대표와 헷갈리는 모습은 빼요).
  const walkers = useMemo(() => customerLooks(4721, 5, avoid ?? founder ?? undefined), [avoid, founder])
  return (
    <group>
      {/* 가게 앞에 선 대표(데모용). 실제 게임에서는 플레이어가 직접 걸어 다니므로 null을 넘깁니다. */}
      {founder && <Character look={founder} position={[0.75, 0, FRONT + 1.35]} facing={0.25} />}
      {/* 광장에서 수다 떠는 주민 */}
      <Standing look={FOLK[5]} mood="happy" position={[7.6, 0, FRONT - 1.6]} facing={0.9}>
        <Bubble>새 카페 생겼대!</Bubble>
      </Standing>
      <Standing look={FOLK[3]} position={[8.7, 0, FRONT - 1.2]} facing={-0.8} />
      {/* 게시판 보는 주민 */}
      <Standing look={FOLK[7]} position={[6.0, 0, FRONT + 1.25]} facing={Math.PI - 0.3} />
      {/* 은행 앞 투자자 */}
      <Standing look={FOLK[8]} position={[-7.3, 0, FRONT + 2.1]} facing={0.3}>
        <Marker>💼</Marker>
      </Standing>
      {/* 도매시장 상인 */}
      <Standing look={FOLK[0]} mood="happy" position={[-16.6, 0, FRONT + 1.75]} facing={0.2}>
        <Bubble>오늘 딸기 싱싱해요!</Bubble>
      </Standing>
      {/* 정류장에서 기다리는 주민 */}
      <Standing look={FOLK[1]} position={[35.4, 0, FRONT + 1.75]} facing={0.4} />
      {/* 산책하는 주민들 */}
      <Stroller look={walkers[0]} x0={-26} x1={-11} z={FRONT + 1.3} speed={1.1} />
      <Stroller look={walkers[1]} x0={11.5} x1={30} z={FRONT + 1.55} speed={0.9} phase={7} />
      <Stroller look={walkers[2]} x0={-18} x1={20} z={5.0} speed={1.0} phase={21} />
      <Stroller look={walkers[3]} x0={-30} x1={8} z={5.55} speed={0.8} phase={44} />
      <Stroller look={walkers[4]} x0={2} x1={34} z={5.25} speed={1.2} phase={3} />
    </group>
  )
}

/** 계절 입자(봄 꽃잎·가을 낙엽·겨울 눈) */
function Falling({ color, snow }: { color: string; snow: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const N = 160
  const seeds = useMemo(() => {
    const r = rng(77)
    return Array.from({ length: N }, () => ({ x: r() * 78 - 36, z: r() * 30 - 20, y: r() * 13, s: 0.6 + r() * 0.8, p: r() * 6.28 }))
  }, [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m) return
    const t = clock.elapsedTime
    seeds.forEach((s, i) => {
      dummy.position.set(s.x + Math.sin(t * 0.7 + s.p) * 0.7, 13 - ((s.y + t * s.s * (snow ? 1.0 : 0.75)) % 13), s.z)
      dummy.rotation.set(t * s.s + s.p, t * 0.6 * s.s, s.p)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
      {snow ? <icosahedronGeometry args={[0.07, 0]} /> : <planeGeometry args={[0.2, 0.14]} />}
      <meshBasicMaterial color={color} side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  )
}

export interface TownProps {
  season: Season
  palette: Palette
  /** 우리 가게 간판에 쓸 이름 */
  shopName?: string
  /** null이면 가게 앞에 서 있는 대표를 그리지 않습니다(플레이어가 따로 있을 때). */
  founder?: AvatarLook | null
  /** 산책하는 주민이 이 모습(플레이어)과 헷갈리지 않게 합니다. */
  avoid?: AvatarLook
  children?: ReactNode
}

export function Town({ season, palette, shopName, founder = FOUNDER_LOOKS[0].look, avoid, children }: TownProps) {
  const look = SEASON_LOOK[season]
  const c: Ctx = {
    palette,
    season,
    roof: (color) => (season === 'winter' ? mix(color, '#ffffff', 0.62) : color),
    leaf: season === 'winter' ? '#e4eee8' : palette.leaf,
  }
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, -10]} receiveShadow>
        <planeGeometry args={[220, 150]} />
        <meshToonMaterial color={look.ground} gradientMap={toonGradient()} />
      </mesh>
      {/* 길·집·나무·건물은 움직이지 않으니 한 덩어리로 합쳐 그립니다(도형마다 따로 그리면 프레임이 끊겨요). */}
      <StaticBatch signature={`${season}|${palette.id}`}>
      <Street c={c} treeColor={look.tree} />
      <Backdrop c={c} treeColor={look.tree} />
      {TOWN_SPOTS.map((spot) => {
        switch (spot.kind) {
          case 'shop':
            return <MyShop key={spot.id} spot={spot} c={c} name={shopName} />
          case 'bank':
            return <Bank key={spot.id} spot={spot} c={c} />
          case 'market':
            return <Market key={spot.id} spot={spot} c={c} />
          case 'plaza':
            return <Plaza key={spot.id} spot={spot} c={c} />
          case 'station':
            return <Station key={spot.id} spot={spot} c={c} />
          default:
            return <LockedShop key={spot.id} spot={spot} c={c} />
        }
      })}
      </StaticBatch>
      <Townsfolk founder={founder} avoid={avoid} />
      {look.particle && <Falling color={look.particle} snow={season === 'winter'} />}
      {children}
    </group>
  )
}
