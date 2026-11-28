// 3D 로우폴리 캐릭터. 큰 머리·짧은 팔다리의 2.5등신이고, 도형만으로 만듭니다(외부 모델 파일 0개).
// 종류별 차이(귀·얼굴·꼬리)는 아래 Ears / Face / Tail에 모여 있어요. 새 동물을 추가하려면 거기에 case를 더하면 됩니다.
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import type { Mood } from '../art/animals'
import type { AnimalKind, AvatarLook } from '../types'
import { Label } from './labels'
import { toonGradient } from './toon'

type V3 = [number, number, number]

// ── 공유 도형·재질 (캐릭터가 많아져도 가볍게) ─────────────────────────────
const SPHERE = new THREE.IcosahedronGeometry(1, 3)
const SPHERE_LOW = new THREE.IcosahedronGeometry(1, 1)
const CONE = new THREE.ConeGeometry(1, 1, 14)
const CYL = new THREE.CylinderGeometry(1, 1, 1, 12)
const ARC = new THREE.TorusGeometry(1, 0.3, 6, 12, Math.PI)
const BOX = new THREE.BoxGeometry(1, 1, 1)

const toonMats = new Map<string, THREE.MeshToonMaterial>()
function toon(color: string): THREE.MeshToonMaterial {
  let m = toonMats.get(color)
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient() })
    toonMats.set(color, m)
  }
  return m
}
const flatMats = new Map<string, THREE.MeshBasicMaterial>()
function flat(color: string): THREE.MeshBasicMaterial {
  let m = flatMats.get(color)
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, toneMapped: false })
    flatMats.set(color, m)
  }
  return m
}

function mix(a: string, b: string, t: number): string {
  return `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`
}

interface ShapeProps {
  p: V3
  /** 반지름(구) 또는 크기 */
  s: V3 | number
  c: string
  rot?: V3
  /** 명암 없는 단색(눈·코처럼 또렷해야 하는 부분) */
  plain?: boolean
  shadow?: boolean
}
const vec = (s: V3 | number): V3 => (typeof s === 'number' ? [s, s, s] : s)

function S({ p, s, c, rot, plain, shadow = true, low }: ShapeProps & { low?: boolean }) {
  return (
    <mesh
      geometry={low ? SPHERE_LOW : SPHERE}
      material={plain ? flat(c) : toon(c)}
      position={p}
      scale={vec(s)}
      rotation={rot}
      castShadow={shadow}
    />
  )
}
function Cone({ p, s, c, rot }: ShapeProps) {
  return <mesh geometry={CONE} material={toon(c)} position={p} scale={vec(s)} rotation={rot} castShadow />
}
function Tube({ p, s, c, rot }: ShapeProps) {
  return <mesh geometry={CYL} material={toon(c)} position={p} scale={vec(s)} rotation={rot} castShadow />
}
function Arc({ p, s, c, rot }: ShapeProps) {
  return <mesh geometry={ARC} material={flat(c)} position={p} scale={vec(s)} rotation={rot} />
}
function Box({ p, s, c, rot, plain }: ShapeProps) {
  return <mesh geometry={BOX} material={plain ? flat(c) : toon(c)} position={p} scale={vec(s)} rotation={rot} castShadow />
}

// ── 치수 ────────────────────────────────────────────────────────────────
const HEAD_Y = 0.74
const HEAD: V3 = [0.33, 0.295, 0.31]
const PINK = '#f7b6c2'
const BEAK = '#f6b25c'

/** 머리 표면 위의 점(얼굴 부품을 붙일 때 사용). x·y는 머리 중심 기준 */
function onHead(x: number, y: number, lift = 0): V3 {
  const k = 1 - (x / HEAD[0]) ** 2 - (y / HEAD[1]) ** 2
  return [x, HEAD_Y + y, HEAD[2] * Math.sqrt(Math.max(0.05, k)) + lift]
}

/** 좌우 대칭으로 두 번 그립니다. */
function Pair({ children }: { children: (side: 1 | -1) => ReactNode }) {
  return (
    <>
      {children(-1)}
      {children(1)}
    </>
  )
}

function Ears({ kind, fur, accent }: { kind: AnimalKind; fur: string; accent: string }) {
  switch (kind) {
    case 'dog':
      return <Pair>{(d) => <S p={[d * 0.33, HEAD_Y - 0.03, -0.02]} s={[0.075, 0.2, 0.13]} c={accent} rot={[0, 0, d * 0.22]} />}</Pair>
    case 'cat':
      return (
        <Pair>
          {(d) => (
            <>
              <Cone p={[d * 0.2, HEAD_Y + 0.29, 0]} s={[0.115, 0.2, 0.09]} c={fur} rot={[0, 0, -d * 0.32]} />
              <Cone p={[d * 0.2, HEAD_Y + 0.275, 0.035]} s={[0.07, 0.13, 0.05]} c={PINK} rot={[0, 0, -d * 0.32]} />
            </>
          )}
        </Pair>
      )
    case 'fox':
      return (
        <Pair>
          {(d) => (
            <>
              <Cone p={[d * 0.2, HEAD_Y + 0.33, 0]} s={[0.125, 0.3, 0.09]} c={fur} rot={[0, 0, -d * 0.26]} />
              <Cone p={[d * 0.2, HEAD_Y + 0.31, 0.04]} s={[0.075, 0.2, 0.05]} c={accent} rot={[0, 0, -d * 0.26]} />
              <S p={[d * 0.27, HEAD_Y - 0.1, 0.12]} s={[0.12, 0.1, 0.13]} c={accent} />
            </>
          )}
        </Pair>
      )
    case 'bear':
      return (
        <Pair>
          {(d) => (
            <>
              <S p={[d * 0.24, HEAD_Y + 0.25, 0]} s={[0.1, 0.1, 0.07]} c={fur} />
              <S p={[d * 0.24, HEAD_Y + 0.25, 0.045]} s={[0.058, 0.058, 0.04]} c={accent} />
            </>
          )}
        </Pair>
      )
    case 'rabbit':
      return (
        <Pair>
          {(d) => (
            <>
              <S p={[d * 0.12, HEAD_Y + 0.45, -0.02]} s={[0.075, 0.25, 0.055]} c={fur} rot={[0, 0, -d * 0.14]} />
              <S p={[d * 0.12, HEAD_Y + 0.45, 0.012]} s={[0.04, 0.19, 0.035]} c={accent} rot={[0, 0, -d * 0.14]} />
            </>
          )}
        </Pair>
      )
    case 'otter':
      return <Pair>{(d) => <S p={[d * 0.29, HEAD_Y + 0.17, 0]} s={[0.065, 0.065, 0.05]} c={fur} />}</Pair>
    case 'owl':
      return <Pair>{(d) => <Cone p={[d * 0.22, HEAD_Y + 0.28, 0]} s={[0.07, 0.17, 0.06]} c={fur} rot={[0, 0, -d * 0.55]} />}</Pair>
    case 'deer':
      return (
        <Pair>
          {(d) => (
            <>
              <S p={[d * 0.36, HEAD_Y + 0.1, 0]} s={[0.13, 0.06, 0.045]} c={fur} rot={[0, 0, d * 0.45]} />
              <Tube p={[d * 0.13, HEAD_Y + 0.37, 0]} s={[0.022, 0.2, 0.022]} c="#a9825f" rot={[0, 0, -d * 0.22]} />
              <Tube p={[d * 0.2, HEAD_Y + 0.4, 0]} s={[0.018, 0.1, 0.018]} c="#a9825f" rot={[0, 0, -d * 0.95]} />
            </>
          )}
        </Pair>
      )
    case 'hamster':
      return (
        <Pair>
          {(d) => (
            <>
              <S p={[d * 0.24, HEAD_Y + 0.24, 0]} s={[0.075, 0.075, 0.05]} c={fur} />
              <S p={[d * 0.24, HEAD_Y + 0.24, 0.035]} s={[0.042, 0.042, 0.03]} c={PINK} />
            </>
          )}
        </Pair>
      )
    case 'penguin':
      return null
  }
}

function Face({ kind, accent, ink, mood }: { kind: AnimalKind; accent: string; ink: string; mood: Mood }) {
  const bird = kind === 'penguin' || kind === 'owl'
  const eyeX = kind === 'owl' ? 0.125 : 0.118
  const eyeY = bird ? 0.035 : 0.025
  const lift = kind === 'owl' ? 0.03 : 0.004
  return (
    <>
      {/* 얼굴 무늬 */}
      {kind === 'penguin' && <S p={[0, HEAD_Y - 0.02, 0.1]} s={[0.27, 0.25, 0.225]} c={accent} />}
      {kind === 'owl' && <Pair>{(d) => <S p={onHead(d * 0.125, 0.035, -0.012)} s={[0.11, 0.11, 0.035]} c={accent} />}</Pair>}
      {kind === 'hamster' && <Pair>{(d) => <S p={[d * 0.17, HEAD_Y - 0.1, 0.17]} s={[0.13, 0.11, 0.12]} c={accent} />}</Pair>}
      {kind === 'deer' && (
        <>
          <S p={onHead(-0.13, 0.19, -0.004)} s={[0.022, 0.022, 0.01]} c={accent} />
          <S p={onHead(0.1, 0.21, -0.004)} s={[0.018, 0.018, 0.01]} c={accent} />
          <S p={onHead(0.19, 0.16, -0.004)} s={[0.02, 0.02, 0.01]} c={accent} />
        </>
      )}

      {/* 눈 */}
      <Pair>
        {(d) => {
          const at = onHead(d * eyeX, eyeY, lift)
          if (mood === 'happy') return <Arc p={at} s={0.042} c={ink} />
          if (mood === 'tired') return <Box p={at} s={[0.075, 0.016, 0.012]} c={ink} plain />
          return (
            <>
              <S p={at} s={[0.043, 0.055, 0.016]} c={ink} plain shadow={false} />
              <S p={[at[0] + 0.012, at[1] + 0.018, at[2] + 0.014]} s={0.013} c="#ffffff" plain shadow={false} low />
            </>
          )
        }}
      </Pair>

      {/* 볼터치 */}
      {!bird && (
        <Pair>{(d) => <S p={onHead(d * 0.215, -0.07, -0.002)} s={[0.045, 0.03, 0.012]} c="#ff9f9f" plain shadow={false} low />}</Pair>
      )}

      {/* 주둥이·부리 */}
      {bird ? (
        <Cone p={[0, HEAD_Y - 0.035, HEAD[2] + 0.02]} s={[0.05, 0.1, 0.04]} c={BEAK} rot={[Math.PI / 2 + 0.25, 0, 0]} />
      ) : (
        <>
          <S p={[0, HEAD_Y - 0.085, HEAD[2] - 0.045]} s={kind === 'otter' ? [0.15, 0.085, 0.085] : [0.115, 0.08, 0.085]} c={accent} />
          <S p={[0, HEAD_Y - 0.055, HEAD[2] + 0.034]} s={[0.034, 0.024, 0.02]} c={ink} plain shadow={false} />
          <Arc p={[0, HEAD_Y - 0.092, HEAD[2] + 0.034]} s={0.022} c={ink} rot={[0, 0, Math.PI]} />
        </>
      )}

      {/* 기분 표시 */}
      {mood === 'tired' && <S p={[0.27, HEAD_Y + 0.17, 0.16]} s={[0.035, 0.055, 0.03]} c="#9ed3f5" />}
    </>
  )
}

function Tail({ kind, fur, accent }: { kind: AnimalKind; fur: string; accent: string }) {
  switch (kind) {
    case 'fox':
      return (
        <>
          <S p={[0, 0.3, -0.25]} s={[0.1, 0.1, 0.17]} c={fur} rot={[0.7, 0, 0]} />
          <S p={[0, 0.39, -0.35]} s={[0.075, 0.075, 0.1]} c={accent} rot={[0.7, 0, 0]} />
        </>
      )
    case 'cat':
      return <Tube p={[0, 0.34, -0.22]} s={[0.03, 0.3, 0.03]} c={fur} rot={[-0.55, 0, 0]} />
    case 'dog':
      return <S p={[0, 0.3, -0.21]} s={[0.04, 0.04, 0.11]} c={accent} rot={[0.8, 0, 0]} />
    case 'otter':
      return <S p={[0, 0.16, -0.24]} s={[0.07, 0.05, 0.17]} c={fur} rot={[0.25, 0, 0]} />
    case 'rabbit':
      return <S p={[0, 0.24, -0.19]} s={0.07} c="#ffffff" />
    case 'deer':
      return <S p={[0, 0.27, -0.19]} s={0.05} c={accent} />
    case 'bear':
    case 'hamster':
      return <S p={[0, 0.22, -0.18]} s={0.05} c={fur} />
    default:
      return null
  }
}

function Robot() {
  const white = '#eef3f8'
  const grey = '#c9d6e4'
  return (
    <>
      <Tube p={[0, 0.06, 0]} s={[0.2, 0.1, 0.2]} c="#56657a" />
      <Tube p={[0, 0.3, 0]} s={[0.17, 0.4, 0.17]} c={white} />
      <Tube p={[0, 0.3, 0]} s={[0.24, 0.025, 0.24]} c={grey} />
      <Tube p={[0, 0.45, 0]} s={[0.24, 0.025, 0.24]} c={grey} />
      <S p={[0, 0.72, 0]} s={[0.25, 0.2, 0.22]} c={white} />
      <S p={[0, 0.72, 0.075]} s={[0.2, 0.14, 0.16]} c="#3f4d63" plain />
      <Pair>{(d) => <S p={[d * 0.075, 0.73, 0.225]} s={[0.032, 0.036, 0.014]} c="#8ff0e0" plain shadow={false} />}</Pair>
      <Tube p={[0, 0.96, 0]} s={[0.012, 0.1, 0.012]} c="#56657a" />
      <S p={[0, 1.02, 0]} s={0.035} c="#ffb86b" />
    </>
  )
}

/** 손에 든 것과 하는 일: 쟁반 나르기 · 손으로 만들기 · 대걸레질 */
export type Doing = 'carry' | 'work' | 'mop'

/** 쟁반과 그 위의 컵·쿠키 */
function Tray({ y }: { y: number }) {
  return (
    <group position={[0, y, 0.3]}>
      <Tube p={[0, 0, 0]} s={[0.2, 0.016, 0.2]} c="#c79a6b" />
      <Tube p={[-0.07, 0.06, 0.02]} s={[0.052, 0.1, 0.052]} c="#fffaf0" />
      <Tube p={[-0.07, 0.112, 0.02]} s={[0.042, 0.004, 0.042]} c="#8a5a3c" />
      <Tube p={[0.08, 0.024, -0.03]} s={[0.062, 0.026, 0.062]} c="#e8b877" />
      <Tube p={[0.05, 0.05, 0.09]} s={[0.04, 0.075, 0.04]} c="#ffd9e0" />
    </group>
  )
}

/** 대걸레. 자루는 손에서 바닥 앞쪽으로 비스듬히 내려갑니다. */
function Mop() {
  return (
    <>
      <Tube p={[0, 0.26, 0.3]} s={[0.016, 0.62, 0.016]} c="#b08968" rot={[-0.62, 0, 0]} />
      <Box p={[0, 0.03, 0.5]} s={[0.32, 0.05, 0.13]} c="#6fb7e6" />
      <Box p={[0, 0.06, 0.5]} s={[0.1, 0.03, 0.06]} c="#b08968" />
    </>
  )
}

interface Props {
  look?: AvatarLook
  mood?: Mood
  /** 서빙 로봇으로 그립니다(look 무시). */
  robot?: boolean
  position?: V3
  /** 바라보는 방향(라디안). 0이면 화면 앞쪽(+z) */
  facing?: number
  scale?: number
  walking?: boolean
  /** 앉은 자세. 값은 엉덩이가 닿는 높이(스툴 0.47, 소파 0.42) */
  seatY?: number
  /** 하고 있는 일(손에 든 것과 팔 동작이 달라집니다) */
  doing?: Doing
  /** 말풍선·표식 */
  children?: ReactNode
}

export function Character({
  look,
  mood = 'normal',
  robot = false,
  position = [0, 0, 0],
  facing = 0,
  scale = 1.15,
  walking = false,
  seatY,
  doing,
  children,
}: Props) {
  const root = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const tool = useRef<THREE.Group>(null)
  const phase = useMemo(() => Math.random() * 10, [])
  const seated = seatY !== undefined

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase
    const step = walking ? Math.sin(t * 10) : 0
    if (root.current) {
      const bob = walking ? Math.abs(Math.cos(t * 10)) * 0.035 : Math.sin(t * 2.2) * 0.008
      root.current.position.y = bob + (seated ? seatY / scale - 0.15 : 0)
    }
    if (head.current) {
      head.current.rotation.z = walking ? step * 0.04 : Math.sin(t * 1.3) * 0.035
      // 카메라가 위에서 내려다보므로 고개를 살짝 들어 얼굴이 보이게 합니다.
      head.current.rotation.x = mood === 'tired' ? -0.06 : -0.2
    }
    // 팔: 앉으면 탁자 위로, 쟁반·대걸레를 들면 앞으로, 만들 때는 번갈아 바쁘게 움직입니다.
    const busy = doing === 'work' ? Math.sin(t * 9) * 0.28 : 0
    const hold = seated ? -0.9 : doing === 'carry' ? -1.15 : doing === 'mop' ? -0.85 : doing === 'work' ? -0.95 : null
    if (armL.current) armL.current.rotation.x = hold === null ? step * 0.7 : hold + busy
    if (armR.current) armR.current.rotation.x = hold === null ? -step * 0.7 : hold - busy
    if (tool.current) {
      // 대걸레는 앞뒤로 밀고 당깁니다.
      tool.current.position.z = doing === 'mop' && !walking ? Math.sin(t * 5) * 0.07 : 0
      tool.current.rotation.y = doing === 'mop' && !walking ? Math.sin(t * 2.5) * 0.3 : 0
    }
    if (legL.current) legL.current.rotation.x = seated ? -1.45 : -step * 0.75
    if (legR.current) legR.current.rotation.x = seated ? -1.45 : step * 0.75
  })

  const body = useMemo(() => {
    if (robot || !look) return null
    return { ...look, ink: mix(look.fur, '#3d2b24', 0.86) }
  }, [robot, look])

  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.27 * scale, 20]} />
        <meshBasicMaterial color="#5b4636" transparent opacity={0.13} depthWrite={false} />
      </mesh>
      <group rotation={[0, facing, 0]} scale={scale}>
        <group ref={root}>
          {body ? (
            <>
              {/* 다리 */}
              <group ref={legL} position={[-0.09, 0.16, 0]}>
                <S p={[0, -0.09, 0.015]} s={[0.075, 0.085, 0.1]} c={body.fur} />
              </group>
              <group ref={legR} position={[0.09, 0.16, 0]}>
                <S p={[0, -0.09, 0.015]} s={[0.075, 0.085, 0.1]} c={body.fur} />
              </group>
              {/* 몸통(옷) */}
              <S p={[0, 0.3, 0]} s={[0.2, 0.21, 0.175]} c={body.outfit} />
              <S p={[0, 0.2, 0]} s={[0.185, 0.1, 0.165]} c={mix(body.outfit, '#3d2b24', 0.18)} />
              <Box p={[0, 0.29, 0.168]} s={[0.11, 0.08, 0.02]} c={mix(body.outfit, '#ffffff', 0.6)} />
              {/* 팔 */}
              <group ref={armL} position={[-0.2, 0.4, 0]} rotation={[0, 0, -0.38]}>
                <S p={[0, -0.08, 0]} s={[0.055, 0.1, 0.055]} c={body.outfit} />
                <S p={[0, -0.175, 0]} s={0.055} c={body.fur} />
              </group>
              <group ref={armR} position={[0.2, 0.4, 0]} rotation={[0, 0, 0.38]}>
                <S p={[0, -0.08, 0]} s={[0.055, 0.1, 0.055]} c={body.outfit} />
                <S p={[0, -0.175, 0]} s={0.055} c={body.fur} />
              </group>
              <Tail kind={body.animal} fur={body.fur} accent={body.accent} />
              {/* 머리 */}
              <group ref={head} position={[0, 0.5, 0]}>
                <group position={[0, -0.5, 0]}>
                  <S p={[0, HEAD_Y, 0]} s={HEAD} c={body.fur} />
                  <Ears kind={body.animal} fur={body.fur} accent={body.accent} />
                  <Face kind={body.animal} accent={body.accent} ink={body.ink} mood={mood} />
                </group>
              </group>
            </>
          ) : (
            <Robot />
          )}
          {!seated && doing === 'carry' && <Tray y={body ? 0.33 : 0.56} />}
          {!seated && doing === 'mop' && (
            <group ref={tool}>
              <Mop />
            </group>
          )}
        </group>
      </group>
      {children}
    </group>
  )
}

/** 캐릭터 머리 위에 띄우는 말풍선 */
export function Bubble({ children, y = 1.45, tone = 'paper' }: { children: ReactNode; y?: number; tone?: 'paper' | 'accent' }) {
  return (
    <Label position={[0, y, 0]}>
      <div
        className={`relative mb-2 whitespace-nowrap rounded-2xl border-2 px-3 py-1.5 text-[13px] font-semibold shadow-[0_3px_0_0_rgba(91,70,54,0.14)] ${
          tone === 'accent' ? 'border-accent-deep bg-accent text-white' : 'border-line bg-paper text-ink'
        }`}
      >
        {children}
        <span
          className={`absolute left-1/2 top-full -mt-[5px] h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 ${
            tone === 'accent' ? 'border-accent-deep bg-accent' : 'border-line bg-paper'
          }`}
        />
      </div>
    </Label>
  )
}

/** 머리 위 작은 아이콘 표식(방문자 종류 등) */
export function Marker({ children, y = 1.45 }: { children: ReactNode; y?: number }) {
  return (
    <Label position={[0, y, 0]}>
      <div className="mb-1 flex h-8 w-8 animate-bounce items-center justify-center rounded-full border-2 border-accent-deep bg-accent text-base shadow-[0_3px_0_0_rgba(91,70,54,0.18)]">
        {children}
      </div>
    </Label>
  )
}
