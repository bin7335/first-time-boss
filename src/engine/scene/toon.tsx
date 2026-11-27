// 툰 셰이딩 공용 재질과 기본 도형. 모든 가구가 이것만으로 만들어집니다.
import { RoundedBox } from '@react-three/drei'
import type { ReactNode } from 'react'
import * as THREE from 'three'

let gradient: THREE.DataTexture | null = null

/** 명암을 3단계로 끊어 주는 그라디언트(툰 느낌의 핵심) */
export function toonGradient(): THREE.DataTexture {
  if (!gradient) {
    gradient = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat)
    gradient.minFilter = THREE.NearestFilter
    gradient.magFilter = THREE.NearestFilter
    gradient.needsUpdate = true
  }
  return gradient
}

export function Toon({ color, opacity, emissive }: { color: string; opacity?: number; emissive?: string }) {
  return (
    <meshToonMaterial
      color={color}
      gradientMap={toonGradient()}
      transparent={opacity !== undefined}
      opacity={opacity ?? 1}
      emissive={emissive ?? '#000000'}
      emissiveIntensity={emissive ? 0.6 : 0}
    />
  )
}

type Vec3 = [number, number, number]

export function Block({
  size,
  pos,
  color,
  r = 0.06,
  rot,
  opacity,
  shadow = true,
}: {
  size: Vec3
  pos: Vec3
  color: string
  r?: number
  rot?: Vec3
  opacity?: number
  shadow?: boolean
}) {
  const radius = Math.min(r, Math.min(...size) / 2 - 0.001)
  return (
    <RoundedBox args={size} radius={Math.max(0.005, radius)} smoothness={3} position={pos} rotation={rot} castShadow={shadow} receiveShadow>
      <Toon color={color} opacity={opacity} />
    </RoundedBox>
  )
}

export function Cyl({
  r,
  rTop,
  h,
  pos,
  color,
  seg = 20,
  emissive,
  shadow = true,
}: {
  r: number
  rTop?: number
  h: number
  pos: Vec3
  color: string
  seg?: number
  emissive?: string
  shadow?: boolean
}) {
  return (
    <mesh position={pos} castShadow={shadow} receiveShadow>
      <cylinderGeometry args={[rTop ?? r, r, h, seg]} />
      <Toon color={color} emissive={emissive} />
    </mesh>
  )
}

export function Ball({ r, pos, color, scale }: { r: number; pos: Vec3; color: string; scale?: Vec3 }) {
  return (
    <mesh position={pos} scale={scale} castShadow>
      <icosahedronGeometry args={[r, 2]} />
      <Toon color={color} />
    </mesh>
  )
}

export function Group({ children, pos, rotY }: { children: ReactNode; pos?: Vec3; rotY?: number }) {
  return (
    <group position={pos} rotation={rotY ? [0, rotY, 0] : undefined}>
      {children}
    </group>
  )
}
