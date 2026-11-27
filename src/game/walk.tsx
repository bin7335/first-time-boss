// 대표(플레이어) 캐릭터와 걷기. 매장·마을이 같은 부품을 씁니다.
import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import type { Group } from 'three'
import { Character } from '../engine/scene/Character'
import { Label } from '../engine/scene/labels'
import type { AvatarLook } from '../engine/types'
import { moveVector } from './input'
import { useGame } from './store'

export const FOV = 34
export const TAN = Math.tan(((FOV / 2) * Math.PI) / 180)
const SPEED = 3.6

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

/**
 * 대표 캐릭터. pose를 직접 고치며 걷고, 매 프레임 onStep으로 현재 위치를 알려 줍니다.
 * canStand(x, z)가 false인 곳으로는 가지 않습니다(가구·벽).
 */
export function Walker({
  look,
  pose,
  canStand,
  onStep,
}: {
  look: AvatarLook
  pose: Pose
  canStand: (x: number, z: number) => boolean
  onStep?: (pose: Pose, moving: boolean) => void
}) {
  const ref = useRef<Group>(null)
  const moving = useRef(false)
  const [walking, setWalking] = useState(false)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const [vx, vz] = frozen() ? [0, 0] : moveVector()
    const speed = Math.hypot(vx, vz)
    if (speed > 0.05) {
      const nx = pose.x + vx * SPEED * dt
      const nz = pose.z + vz * SPEED * dt
      // 축을 나눠 검사해서 벽을 따라 미끄러지듯 움직입니다.
      if (canStand(nx, pose.z)) pose.x = nx
      if (canStand(pose.x, nz)) pose.z = nz
      const want = Math.atan2(vx, vz)
      let diff = want - pose.facing
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      pose.facing += diff * Math.min(1, dt * 14)
    }
    const now = speed > 0.05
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
      <Character look={look} walking={walking} />
    </group>
  )
}

/** [E]로 말을 걸 수 있는 대상 위에 뜨는 표식 */
export function TargetMark() {
  const target = useGame((s) => s.target)
  if (!target) return null
  return (
    <Label position={target.pos}>
      <div
        className={
          'mb-1 flex h-7 min-w-7 animate-bounce items-center justify-center rounded-full border-2 px-1.5 font-display text-sm shadow-[0_3px_0_0_rgba(91,70,54,0.2)] ' +
          (target.disabled ? 'border-line bg-cream text-ink-soft' : 'border-ink bg-ink text-white')
        }
      >
        E
      </div>
    </Label>
  )
}
