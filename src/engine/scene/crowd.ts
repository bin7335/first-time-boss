// 화면 속에서 서로 부딪히는 몸(대표·직원·손님·주민)의 위치를 한곳에 모읍니다.
// 누구든 걷기 전에 여기서 "그 자리에 가도 되는지"를 물어보므로, 서로 겹치지 않아요.
import { useEffect, useState } from 'react'

export interface Body {
  x: number
  z: number
  /** 몸 반지름. 0이면 부딪히지 않습니다(의자에 앉아 있을 때 등). */
  r: number
  /** 대표가 이 몸을 밀고 있던 시간(초). 길을 비켜 줄 때를 정하는 데 씁니다. */
  pushed: number
}

/** 주민·직원·손님의 몸 반지름 */
export const NPC_R = 0.4
/** 대표의 몸 반지름 */
export const PLAYER_R = 0.36

export const crowd = {
  bodies: new Set<Body>(),
  /** 지금 걷고 있는 대표의 몸. 대표가 없는 화면(디자인 데모 등)에서는 null */
  player: null as Body | null,
  /** 말을 걸 수 있는 대상 id → 몸. 표식이 움직이는 사람을 따라갈 때 씁니다. */
  tracked: new Map<string, Body>(),
}

export function makeBody(x: number, z: number, r: number = NPC_R): Body {
  return { x, z, r, pushed: 0 }
}

/**
 * (fromX, fromZ)에 있던 몸이 (x, z)로 가면 부딪히는 상대를 돌려줍니다. 없으면 null.
 * 이미 닿아 있더라도 멀어지는 움직임은 막지 않으므로, 서로 끼어서 못 움직이는 일이 없습니다.
 */
export function hitBody(
  bodies: Iterable<Body>,
  x: number,
  z: number,
  r: number,
  fromX: number,
  fromZ: number,
  self?: Body | null,
  margin = 0,
): Body | null {
  for (const b of bodies) {
    if (b === self || b.r <= 0) continue
    const d = Math.hypot(x - b.x, z - b.z)
    if (d >= b.r + r + margin) continue
    if (d < Math.hypot(fromX - b.x, fromZ - b.z) - 1e-6) return b
  }
  return null
}

/** 몸에 막힌 움직임(mx, mz)에서 상대 쪽으로 파고드는 성분을 빼, 옆으로 스치듯 돌아가게 합니다. */
export function slideAround(b: Body, x: number, z: number, mx: number, mz: number): [number, number] {
  const nx = x - b.x
  const nz = z - b.z
  const d = Math.hypot(nx, nz)
  if (d < 1e-6) return [mx, mz]
  const inward = (mx * nx + mz * nz) / d
  if (inward >= 0) return [mx, mz]
  return [mx - (inward * nx) / d, mz - (inward * nz) / d]
}

/**
 * 대표의 한 걸음. 벽·가구(canStand)와 사람(bodies)을 피해 pos를 옮기고, 가로막은 사람이 있으면 돌려줍니다.
 * 사람에 막히면 옆으로 미끄러지고, 벽에 막히면 축을 나눠 벽을 따라 움직입니다.
 */
export function walkStep(
  pos: { x: number; z: number },
  self: Body,
  mx: number,
  mz: number,
  canStand: (x: number, z: number) => boolean,
  bodies: Iterable<Body>,
): Body | null {
  const clear = (x: number, z: number) => canStand(x, z) && !hitBody(bodies, x, z, self.r, pos.x, pos.z, self)
  const hit = hitBody(bodies, pos.x + mx, pos.z + mz, self.r, pos.x, pos.z, self)
  if (hit) [mx, mz] = slideAround(hit, pos.x, pos.z, mx, mz)
  if (clear(pos.x + mx, pos.z + mz)) {
    pos.x += mx
    pos.z += mz
  } else {
    if (clear(pos.x + mx, pos.z)) pos.x += mx
    if (clear(pos.x, pos.z + mz)) pos.z += mz
  }
  self.x = pos.x
  self.z = pos.z
  return hit
}

/** 화면에 있는 동안 몸을 등록해 둡니다. id를 주면 표식이 따라갈 수 있어요. */
export function useBody(x: number, z: number, r: number = NPC_R, id?: string): Body {
  const [body] = useState(() => makeBody(x, z, r))
  useEffect(() => {
    crowd.bodies.add(body)
    if (id) crowd.tracked.set(id, body)
    return () => {
      crowd.bodies.delete(body)
      if (id && crowd.tracked.get(id) === body) crowd.tracked.delete(id)
    }
  }, [body, id])
  return body
}
