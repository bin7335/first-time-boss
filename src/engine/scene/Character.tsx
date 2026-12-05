// 3D 로우폴리 캐릭터. 큰 머리·짧은 팔다리의 2.5등신이고, 도형만으로 만듭니다(외부 모델 파일 0개).
// 종류별 차이(귀·얼굴·꼬리)는 아래 Ears / Face / Tail에 모여 있어요. 새 동물을 추가하려면 거기에 case를 더하면 됩니다.
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode, type Ref } from 'react'
import * as THREE from 'three'
import type { Mood } from '../art/animals'
import type { AnimalKind, AvatarLook, BagKind, HatKind } from '../types'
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
// 소품용(모자·안경·목도리)
const DOME_CAP = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, 1.05)
const DOME_BEANIE = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, 1.2)
const RING = new THREE.TorusGeometry(1, 0.16, 6, 16)
const BRIM = new THREE.TorusGeometry(1, 0.12, 6, 18)
const SCARF = new THREE.TorusGeometry(1, 0.32, 8, 16)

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
const GLASSES = '#4a3a33'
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

function Ears({ kind, fur, accent, phone }: { kind: AnimalKind; fur: string; accent: string; phone?: boolean }) {
  switch (kind) {
    case 'dog':
      // 전화할 때는 휴대폰이 보이게 오른쪽 귀를 뒤로 젖혀요.
      return (
        <Pair>
          {(d) =>
            phone && d === 1 ? (
              <S p={[0.27, HEAD_Y + 0.06, -0.14]} s={[0.075, 0.2, 0.13]} c={accent} rot={[-1.05, 0, 0.75]} />
            ) : (
              <S p={[d * 0.33, HEAD_Y - 0.03, -0.02]} s={[0.075, 0.2, 0.13]} c={accent} rot={[0, 0, d * 0.22]} />
            )
          }
        </Pair>
      )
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

function Face({
  kind,
  accent,
  ink,
  mood,
  eyes,
  glasses,
}: {
  kind: AnimalKind
  accent: string
  ink: string
  mood: Mood
  /** 눈 묶음(깜빡임용) */
  eyes?: Ref<THREE.Group>
  /** 동그란 안경 */
  glasses?: boolean
}) {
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

      {/* 눈: 눈높이를 중심으로 납작해졌다 돌아오며 깜빡입니다. */}
      <group ref={eyes} position={[0, HEAD_Y + eyeY, 0]}>
        <group position={[0, -(HEAD_Y + eyeY), 0]}>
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
        </group>
      </group>

      {/* 안경: 눈을 감아도 안경은 그대로 있게 눈 묶음 밖에 둡니다. */}
      {glasses && (
        <>
          <Pair>
            {(d) => (
              <mesh
                geometry={RING}
                material={flat(GLASSES)}
                position={onHead(d * eyeX, eyeY, lift + 0.014)}
                rotation={[0, d * 0.35, 0]}
                scale={0.06}
              />
            )}
          </Pair>
          <Box p={onHead(0, eyeY + 0.012, lift + 0.01)} s={[eyeX * 2 - 0.12, 0.012, 0.012]} c={GLASSES} plain />
        </>
      )}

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

/** 모자. 머리 묶음 안에 그려서 고개를 돌리면 함께 움직입니다. */
function Hat({ kind, color, animal }: { kind: HatKind; color: string; animal: AnimalKind }) {
  const band = mix(color, '#3d2b24', 0.22)
  switch (kind) {
    case 'cap':
      // 머리에 꼭 맞는 둥근 모자를 살짝 뒤로 젖혀 이마·눈이 보이게 하고, 앞에 챙을 답니다.
      return (
        <>
          <mesh geometry={DOME_CAP} material={toon(color)} position={[0, HEAD_Y + 0.005, -0.005]} rotation={[-0.2, 0, 0]} scale={[0.35, 0.32, 0.335]} castShadow />
          <Tube p={[0, HEAD_Y + 0.2, 0.28]} s={[0.16, 0.014, 0.13]} c={band} rot={[0.16, 0, 0]} />
          <S p={[0, HEAD_Y + 0.315, -0.065]} s={0.022} c={band} low />
        </>
      )
    case 'beanie':
      return (
        <group position={[0, HEAD_Y, 0]} rotation={[-0.15, 0, 0]}>
          <mesh geometry={DOME_BEANIE} material={toon(color)} scale={[0.355, 0.33, 0.34]} castShadow />
          <mesh geometry={BRIM} material={toon(band)} position={[0, 0.118, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.335, 0.32, 0.32]} />
          {/* 토끼는 두 귀 사이가 좁아 방울을 달지 않아요. */}
          {animal !== 'rabbit' && <S p={[0, 0.345, 0]} s={0.065} c={mix(color, '#ffffff', 0.35)} low />}
        </group>
      )
    case 'beret':
      return (
        <>
          <S p={[0.03, HEAD_Y + 0.25, -0.03]} s={[0.29, 0.075, 0.27]} c={color} rot={[-0.2, 0, -0.22]} />
          <S p={[0.01, HEAD_Y + 0.325, -0.04]} s={0.024} c={band} low />
        </>
      )
  }
}

/** 목도리 */
function Scarf({ color }: { color: string }) {
  const shade = mix(color, '#3d2b24', 0.15)
  return (
    <>
      <mesh geometry={SCARF} material={toon(color)} position={[0, 0.465, 0]} rotation={[Math.PI / 2 - 0.1, 0, 0]} scale={[0.178, 0.17, 0.17]} castShadow />
      <Box p={[0.095, 0.37, 0.168]} s={[0.07, 0.15, 0.03]} c={shade} rot={[0.15, 0, 0.1]} />
    </>
  )
}

/** 가방: 등에 메는 배낭, 또는 어깨에 비스듬히 메는 작은 가방 */
function Bag({ kind, color }: { kind: BagKind; color: string }) {
  const strap = mix(color, '#3d2b24', 0.3)
  if (kind === 'backpack')
    return (
      <>
        <Box p={[0, 0.33, -0.2]} s={[0.24, 0.25, 0.11]} c={color} />
        <Box p={[0, 0.27, -0.26]} s={[0.15, 0.1, 0.03]} c={strap} />
        <Pair>{(d) => <Box p={[d * 0.1, 0.36, 0.15]} s={[0.035, 0.2, 0.02]} c={strap} rot={[-0.3, 0, 0]} />}</Pair>
      </>
    )
  return (
    <>
      <Box p={[0, 0.33, 0.18]} s={[0.03, 0.34, 0.015]} c={strap} rot={[-0.1, 0, 0.7]} />
      <Box p={[0.13, 0.2, 0.15]} s={[0.11, 0.09, 0.05]} c={color} />
    </>
  )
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

/**
 * 손에 든 것과 하는 일.
 * carry 쟁반 나르기 · serve 테이블에 내려놓기 · work 머신·오븐 앞에서 만들기 · reach 선반에서 꺼내기
 * wipe 테이블 닦기 · mop 대걸레질 · wave 손 흔들어 인사
 * phone 전화 받기 · text 휴대폰 보기(메신저) · bow 고개 숙여 사과하기
 */
export type Doing = 'carry' | 'serve' | 'work' | 'reach' | 'wipe' | 'mop' | 'wave' | 'phone' | 'text' | 'bow'

/** 휴대폰 */
function Phone() {
  return (
    <>
      <Box p={[0, 0, 0]} s={[0.05, 0.095, 0.014]} c="#3f4d63" />
      <Box p={[0, 0.004, 0.008]} s={[0.04, 0.075, 0.002]} c="#9fd3f0" />
    </>
  )
}

/** 쟁반과 그 위의 컵·쿠키 */
function Tray() {
  return (
    <>
      <Tube p={[0, 0, 0]} s={[0.2, 0.016, 0.2]} c="#c79a6b" />
      <Tube p={[-0.07, 0.06, 0.02]} s={[0.052, 0.1, 0.052]} c="#fffaf0" />
      <Tube p={[-0.07, 0.112, 0.02]} s={[0.042, 0.004, 0.042]} c="#8a5a3c" />
      <Tube p={[0.08, 0.024, -0.03]} s={[0.062, 0.026, 0.062]} c="#e8b877" />
      <Tube p={[0.05, 0.05, 0.09]} s={[0.04, 0.075, 0.04]} c="#ffd9e0" />
    </>
  )
}

/** 손에 든 컵 */
function Cup() {
  return (
    <>
      <Tube p={[0, 0, 0]} s={[0.04, 0.075, 0.04]} c="#fffaf0" />
      <Tube p={[0, 0.039, 0]} s={[0.031, 0.004, 0.031]} c="#8a5a3c" />
    </>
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

/** 허리 높이. 윗몸은 여기를 축으로 숙이고 돌립니다. */
const HIP = 0.18
const ARM_OUT = 0.38

/** 한 프레임의 자세(관절 각도). 목표 자세를 정한 뒤 부드럽게 따라가게 합니다. */
interface Pose {
  armLx: number
  armRx: number
  armLz: number
  armRz: number
  legL: number
  legR: number
  /** 윗몸 숙이기(+ 앞으로) · 돌리기 · 온몸 좌우 기울기 */
  lean: number
  twist: number
  sway: number
  headX: number
  headY: number
  headZ: number
  /** 몸 높이(통통 튀기 · 앉기) */
  y: number
  /** 쟁반 들어 올리기(0 → 1) */
  lift: number
  toolZ: number
  toolY: number
  tail: number
}

const restPose = (): Pose => ({
  armLx: 0,
  armRx: 0,
  armLz: -ARM_OUT,
  armRz: ARM_OUT,
  legL: 0,
  legR: 0,
  lean: 0,
  twist: 0,
  sway: 0,
  headX: -0.2,
  headY: 0,
  headZ: 0,
  y: 0,
  lift: 0,
  toolZ: 0,
  toolY: 0,
  tail: 0,
})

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
  /**
   * 걷는 빠르기(0 ~ 1, 뛰면 1보다 커요). 없으면 1.
   * 매 프레임 바뀌는 값은 { current } 꼴로 넘기면 화면을 다시 그리지 않고 읽어 가요.
   */
  pace?: number | { current: number }
  /** 발이 땅에 닿을 때마다 불러요(발소리용). */
  onFootfall?: () => void
  /** 앉은 자세. 값은 엉덩이가 닿는 높이(스툴 0.47, 소파 0.42) */
  seatY?: number
  /** 하고 있는 일(손에 든 것과 몸동작이 달라집니다) */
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
  pace,
  onFootfall,
  seatY,
  doing,
  children,
}: Props) {
  const root = useRef<THREE.Group>(null)
  const upper = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const eyes = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const tail = useRef<THREE.Group>(null)
  const tool = useRef<THREE.Group>(null)
  const tray = useRef<THREE.Group>(null)
  const propL = useRef<THREE.Group>(null)
  const propR = useRef<THREE.Group>(null)
  const phase = useMemo(() => Math.random() * 10, [])
  // 손님마다 키가 조금씩 달라요(아이 손님은 작게).
  const size = robot ? scale : scale * (look?.scale ?? 1)
  const seated = seatY !== undefined
  const act = seated ? undefined : doing
  /** 지금 자세와 동작 진행 상태(프레임마다 고쳐 씁니다) */
  const anim = useRef({
    pose: restPose(),
    walk: 0,
    /** 걸음 주기(라디안). 빠르기에 맞춰 돌아가므로 천천히 걸으면 천천히 늘어요. */
    cycle: phase * 10,
    /** 지난 프레임에 몸이 내려가던 쪽이었는지(발 닿는 순간을 찾으려고) */
    foot: false,
    act: undefined as Doing | undefined,
    since: 0,
    blink: 1.5,
    shut: 0,
    sipIn: 3,
    sip: 0,
  })

  const body = useMemo(() => {
    if (robot || !look) return null
    return { ...look, ink: mix(look.fur, '#3d2b24', 0.86) }
  }, [robot, look])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = clock.elapsedTime + phase
    const a = anim.current
    const ease = (rate: number) => 1 - Math.exp(-rate * dt)
    const tired = mood === 'tired'

    // 걷기 세기(0 ↔ 1)를 부드럽게 바꿔, 멈출 때 팔다리가 뚝 끊기지 않게 합니다.
    a.walk += ((walking ? 1 : 0) - a.walk) * ease(9)
    const w = a.walk
    const still = 1 - w
    if (a.act !== act) {
      a.act = act
      a.since = 0
    }
    a.since += dt

    const freq = tired ? 7.5 : 10
    // 천천히 걸으면 발을 덜 자주, 덜 크게 내딛습니다(빠르기 = 걸음 수 × 보폭). 그래야 발이 미끄러져 보이지 않아요.
    const speed = Math.max(0, pace === undefined ? 1 : typeof pace === 'number' ? pace : pace.current)
    const cadence = 0.45 + 0.55 * speed
    const stride = Math.min(1.25, Math.max(0.3, speed / cadence))
    a.cycle += dt * freq * cadence
    const step = Math.sin(a.cycle)
    // 몸이 가장 낮아지는 순간(cos가 0을 지날 때)이 발이 땅에 닿는 때예요.
    const down = Math.cos(a.cycle) >= 0
    if (down !== a.foot) {
      a.foot = down
      if (walking && w > 0.5 && speed > 0.1) onFootfall?.()
    }
    const want = restPose()

    // ── 기본: 걷기 + 숨쉬기
    want.armLx = step * 0.62 * w * stride
    want.armRx = -step * 0.62 * w * stride
    want.legL = -step * 0.8 * w * stride
    want.legR = step * 0.8 * w * stride
    want.lean = 0.07 * w + (tired ? 0.12 : 0)
    want.twist = step * 0.11 * w
    want.sway = step * 0.03 * w + Math.sin(t * 0.9) * 0.012 * still
    want.headX = tired ? -0.04 : -0.2
    want.headZ = step * 0.035 * w + Math.sin(t * 1.3) * 0.03 * still
    // 가만히 있을 때는 천천히 주위를 둘러봅니다.
    want.headY = Math.sin(t * 0.47) * Math.sin(t * 0.19 + phase) * 0.26 * still
    want.y = Math.abs(Math.cos(a.cycle)) * (mood === 'happy' ? 0.05 : 0.038) * w * stride + Math.sin(t * 2.2) * 0.006 * still
    want.tail = Math.sin(t * (mood === 'happy' ? 9 : 2.4)) * (mood === 'happy' ? 0.3 : 0.1)

    if (seated) {
      // 앉아서: 다리를 까딱이고, 가끔 컵을 들어 한 모금 마십니다.
      a.sipIn -= dt
      if (a.sipIn <= 0) {
        a.sip = 1.5
        a.sipIn = 5 + ((t * 7.3) % 7)
      }
      a.sip = Math.max(0, a.sip - dt)
      const sip = a.sip > 0 ? Math.sin((1 - a.sip / 1.5) * Math.PI) : 0
      want.legL = -1.45 + Math.sin(t * 1.7) * 0.07
      want.legR = -1.45 + Math.sin(t * 1.7 + 1.4) * 0.07
      want.armLx = -0.9
      want.armRx = -0.95 - sip * 1.15
      want.armRz = ARM_OUT - sip * 0.34
      want.headX += -sip * 0.12
      want.headY *= 1 - sip
      want.lean = tired ? 0.14 : 0.03
      want.y = seatY / size - 0.15 + Math.sin(t * 2.2) * 0.004
    } else if (act === 'carry' || act === 'serve') {
      // 쟁반: 두 손으로 받쳐 들고, 테이블 앞에서는 높이 들어 올려 내려놓습니다.
      const lift = act === 'serve' ? Math.sin(Math.min(1, a.since / 1.5) * Math.PI) : 0
      want.armLx = want.armRx = -1.15 - lift * 0.95
      want.armLz = -0.2
      want.armRz = 0.2
      want.twist *= 0.3
      want.headY = 0
      want.headX = -0.2 + lift * 0.14
      want.lean = 0.03 * w + lift * 0.1
      want.y += lift * 0.03
      want.lift = lift
    } else if (act === 'mop') {
      // 대걸레: 서 있을 때는 몸을 숙여 좌우로 쓸고 밀고 당깁니다. 걸을 때는 앞으로 밀며 갑니다.
      const stroke = Math.sin(t * 3.4) * still
      const sweep = Math.sin(t * 1.7) * still
      want.toolZ = stroke * 0.12
      want.toolY = sweep * 0.36
      want.armLx = want.armRx = -0.82 - stroke * 0.26
      want.armLz = -0.24
      want.armRz = 0.24
      want.lean = 0.16 + (0.06 + stroke * 0.07) * still
      want.twist = sweep * 0.2 + step * 0.04 * w
      want.sway = sweep * 0.035
      want.headX = -0.02
      want.headY = sweep * 0.12
    } else if (act === 'work') {
      // 만들기: 왼손에 컵을 들고 오른손으로 젓다가, 한 번씩 꾹꾹 눌러 담습니다.
      const beat = (t * 0.3) % 1
      const press = beat > 0.7 ? Math.abs(Math.sin(((beat - 0.7) / 0.3) * Math.PI * 3)) : 0
      want.armLx = -1.55
      want.armLz = -0.14
      want.armRx = -1.7 + Math.sin(t * 7) * 0.09 * (1 - press) + press * 0.3
      want.armRz = 0.14 + Math.cos(t * 7) * 0.14 * (beat > 0.7 ? 0 : 1)
      want.lean = 0.08 + press * 0.05
      want.headX = -0.03
      want.headY = Math.sin(t * 0.8) * 0.06
    } else if (act === 'reach') {
      // 선반에서 꺼내기: 까치발로 서서 두 손을 번갈아 뻗습니다.
      const r = Math.sin(t * 2.3)
      want.armRx = -2.15 - r * 0.3
      want.armLx = -1.45 + r * 0.3
      want.armLz = -0.2
      want.armRz = 0.2
      want.headX = -0.4
      want.headY = 0
      want.lean = -0.05
      want.y += 0.02 + Math.max(0, r) * 0.025
    } else if (act === 'wipe') {
      // 닦기: 한 손으로 테이블을 둥글게 문지릅니다.
      const c = t * 6.5
      want.armRx = -2.25 + Math.sin(c) * 0.12
      want.armRz = 0.1 + Math.cos(c) * 0.3
      want.armLx = -0.35
      want.lean = 0.12
      want.twist = Math.cos(c) * 0.06
      want.headX = -0.05
      want.headY = Math.cos(c) * 0.05
    } else if (act === 'phone') {
      // 전화 받기: 오른손으로 휴대폰을 귀에 대고, 고개를 살짝 기울여 끄덕이며 듣습니다.
      const up = Math.min(1, a.since / 0.3)
      want.armRx = -0.9 * up
      want.armRz = ARM_OUT + up * 1.85
      want.armLx = -0.25 + Math.sin(t * 1.6) * 0.12 * still
      want.headZ = -0.16 * up
      want.headY = 0
      want.headX = -0.12 + Math.max(0, Math.sin(t * 2.6)) * 0.12 * still
    } else if (act === 'text') {
      // 휴대폰 보기: 두 손으로 가슴 앞에 들고 내려다보며 엄지로 톡톡 누릅니다.
      const tap = Math.abs(Math.sin(t * 11)) * still
      want.armLx = -1.2
      want.armRx = -1.25 - tap * 0.08
      want.armLz = 0.18
      want.armRz = -0.18
      want.headX = 0.3
      want.headY = 0
      want.lean = 0.05 + 0.07 * w
    } else if (act === 'bow') {
      // 사과: 두 손을 모으고 허리를 숙였다가 천천히 일어납니다.
      const k = Math.min(1, a.since / 1.8)
      // 빠르게 숙이고(0.4초) 잠깐 멈췄다가(0.8초) 천천히 일어납니다.
      const bend = k < 0.22 ? k / 0.22 : k < 0.66 ? 1 : 1 - (k - 0.66) / 0.34
      want.lean = 0.72 * bend
      want.headX = 0.15 * bend
      want.headY = 0
      want.armLx = want.armRx = -0.35 * bend
      want.armLz = -0.05
      want.armRz = 0.05
      want.twist = 0
    } else if (act === 'wave') {
      // 인사: 한 손을 번쩍 들어 흔듭니다.
      const up = Math.min(1, a.since / 0.18)
      want.armRx = 0
      want.armRz = ARM_OUT + up * (2.1 + Math.sin(t * 13) * 0.32)
      want.headZ = -0.1 * up
      want.headY = 0
      want.y += Math.abs(Math.sin(t * 6.5)) * 0.018
      want.tail = Math.sin(t * 10) * 0.3
    }

    // 목표 자세를 부드럽게 따라갑니다.
    const p = a.pose
    const k = ease(16)
    for (const key of Object.keys(want) as (keyof Pose)[]) p[key] += (want[key] - p[key]) * (key === 'y' && seated ? ease(11) : k)

    if (root.current) {
      root.current.position.y = p.y
      root.current.rotation.z = p.sway
    }
    if (upper.current) {
      upper.current.rotation.x = p.lean
      upper.current.rotation.y = p.twist
      upper.current.scale.y = 1 + Math.sin(t * 2.2) * 0.012 * still
    }
    if (head.current) head.current.rotation.set(p.headX, p.headY, p.headZ)
    if (armL.current) armL.current.rotation.set(p.armLx, 0, p.armLz)
    if (armR.current) armR.current.rotation.set(p.armRx, 0, p.armRz)
    if (legL.current) {
      legL.current.rotation.x = p.legL
      // 앞으로 내딛는 발은 살짝 들어 올립니다.
      legL.current.position.y = 0.16 + Math.max(0, -step) * 0.035 * w
    }
    if (legR.current) {
      legR.current.rotation.x = p.legR
      legR.current.position.y = 0.16 + Math.max(0, step) * 0.035 * w
    }
    if (tail.current) tail.current.rotation.y = p.tail
    if (tool.current) {
      tool.current.position.z = p.toolZ
      tool.current.rotation.y = p.toolY
    }
    if (tray.current) {
      // 몸을 숙여도 쟁반은 기울지 않게 받쳐 듭니다.
      tray.current.position.y = (body ? 0.33 : 0.56) + p.lift * 0.3
      tray.current.position.z = 0.3 + p.lift * 0.05
      tray.current.rotation.x = -p.lean
    }
    // 손에 든 물건은 팔이 움직여도 똑바로 서 있게 합니다(마실 때만 살짝 기울여요).
    if (propL.current) propL.current.rotation.x = -p.armLx - p.lean
    if (propR.current) propR.current.rotation.x = -p.armRx - p.lean - (seated && a.sip > 0 ? 0.5 * Math.sin((1 - a.sip / 1.5) * Math.PI) : 0)

    // 눈 깜빡임
    a.blink -= dt
    if (a.blink <= 0) {
      a.shut = 0.12
      a.blink = 2.2 + ((t * 3.7) % 3.4)
    }
    a.shut -= dt
    if (eyes.current) eyes.current.scale.y = a.shut > 0 && mood === 'normal' ? 0.12 : 1
  })

  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.27 * size, 20]} />
        <meshBasicMaterial color="#5b4636" transparent opacity={0.13} depthWrite={false} />
      </mesh>
      <group rotation={[0, facing, 0]} scale={size}>
        <group ref={root}>
          {body && (
            <>
              {/* 다리 */}
              <group ref={legL} position={[-0.09, 0.16, 0]}>
                <S p={[0, -0.09, 0.015]} s={[0.075, 0.085, 0.1]} c={body.fur} />
              </group>
              <group ref={legR} position={[0.09, 0.16, 0]}>
                <S p={[0, -0.09, 0.015]} s={[0.075, 0.085, 0.1]} c={body.fur} />
              </group>
            </>
          )}
          {/* 윗몸: 허리를 축으로 숙이고 돌립니다. */}
          <group ref={upper} position={[0, HIP, 0]}>
            <group position={[0, -HIP, 0]}>
              {body ? (
                <>
                  {/* 몸통(옷) */}
                  <S p={[0, 0.3, 0]} s={[0.2, 0.21, 0.175]} c={body.outfit} />
                  <S p={[0, 0.2, 0]} s={[0.185, 0.1, 0.165]} c={mix(body.outfit, '#3d2b24', 0.18)} />
                  <Box p={[0, 0.29, 0.168]} s={[0.11, 0.08, 0.02]} c={mix(body.outfit, '#ffffff', 0.6)} />
                  {body.scarf && <Scarf color={body.scarf} />}
                  {body.bag && <Bag kind={body.bag} color={body.bagColor ?? mix(body.outfit, '#3d2b24', 0.35)} />}
                  {/* 팔 */}
                  <group ref={armL} position={[-0.2, 0.4, 0]} rotation={[0, 0, -ARM_OUT]}>
                    <S p={[0, -0.08, 0]} s={[0.055, 0.1, 0.055]} c={body.outfit} />
                    <S p={[0, -0.175, 0]} s={0.055} c={body.fur} />
                    {act === 'work' && (
                      <group ref={propL} position={[0, -0.2, 0.05]}>
                        <Cup />
                      </group>
                    )}
                  </group>
                  <group ref={armR} position={[0.2, 0.4, 0]} rotation={[0, 0, ARM_OUT]}>
                    <S p={[0, -0.08, 0]} s={[0.055, 0.1, 0.055]} c={body.outfit} />
                    <S p={[0, -0.175, 0]} s={0.055} c={body.fur} />
                    {seated && (
                      <group ref={propR} position={[0, -0.2, 0.05]}>
                        <Cup />
                      </group>
                    )}
                    {(act === 'phone' || act === 'text') && (
                      <group ref={propR} position={[0, -0.21, 0.05]}>
                        <Phone />
                      </group>
                    )}
                    {act === 'wipe' && (
                      <group ref={propR} position={[0, -0.22, 0.03]}>
                        <Box p={[0, 0, 0]} s={[0.14, 0.025, 0.11]} c="#9fd3c0" />
                      </group>
                    )}
                  </group>
                  <group ref={tail}>
                    <Tail kind={body.animal} fur={body.fur} accent={body.accent} />
                  </group>
                  {/* 머리 */}
                  <group ref={head} position={[0, 0.5, 0]}>
                    <group position={[0, -0.5, 0]}>
                      <S p={[0, HEAD_Y, 0]} s={HEAD} c={body.fur} />
                      <Ears kind={body.animal} fur={body.fur} accent={body.accent} phone={act === 'phone'} />
                      <Face kind={body.animal} accent={body.accent} ink={body.ink} mood={mood} eyes={eyes} glasses={body.glasses} />
                      {body.hat && <Hat kind={body.hat} color={body.hatColor ?? mix(body.outfit, '#3d2b24', 0.2)} animal={body.animal} />}
                    </group>
                  </group>
                </>
              ) : (
                <Robot />
              )}
              {(act === 'carry' || act === 'serve') && (
                <group ref={tray} position={[0, body ? 0.33 : 0.56, 0.3]}>
                  <Tray />
                </group>
              )}
            </group>
          </group>
          {act === 'mop' && (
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
