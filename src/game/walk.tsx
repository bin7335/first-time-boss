// 대표(플레이어) 캐릭터와 걷기. 매장·마을이 같은 부품을 씁니다.
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Group } from 'three'
import { Character } from '../engine/scene/Character'
import { crowd, makeBody, PLAYER_R, walkStep, type Body } from '../engine/scene/crowd'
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

/** frozen()을 화면이 따라 바뀌게 읽어요(창이 열리면 다시 그림). */
export function usePaused(): boolean {
  return useGame((s) => !!s.modal || !!s.fade || !!s.edit || s.g?.phase !== 'explore' || !!s.g?.announce)
}

/**
 * 대표 캐릭터. pose를 직접 고치며 걷고, 매 프레임 onStep으로 현재 위치를 알려 줍니다.
 * canStand(x, z)가 false인 곳으로는 가지 않습니다(가구·벽). 다른 사람과도 겹치지 않아요.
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
  const [body] = useState(() => makeBody(pose.x, pose.z, PLAYER_R))
  const act = useGame((s) => s.playerAct)

  useEffect(() => {
    crowd.bodies.add(body)
    crowd.player = body
    return () => {
      crowd.bodies.delete(body)
      if (crowd.player === body) crowd.player = null
    }
  }, [body])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const [vx, vz] = frozen() ? [0, 0] : moveVector()
    const speed = Math.hypot(vx, vz)
    let pushing: Body | null = null
    if (speed > 0.05) {
      pushing = walkStep(pose, body, vx * SPEED * dt, vz * SPEED * dt, canStand, crowd.bodies)
      const want = Math.atan2(vx, vz)
      let diff = want - pose.facing
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      pose.facing += diff * Math.min(1, dt * 14)
    }
    body.x = pose.x
    body.z = pose.z
    // 누구를 얼마나 오래 밀고 있는지 적어 둡니다. 밀린 사람은 이걸 보고 길을 비켜 줘요.
    for (const b of crowd.bodies) b.pushed = b === pushing ? b.pushed + dt : Math.max(0, b.pushed - dt * 2)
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
      <Character look={look} walking={walking} doing={act ?? undefined} />
    </group>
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
