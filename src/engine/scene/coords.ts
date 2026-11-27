// 격자 칸 ↔ 3D 좌표 변환. 매장 중심이 원점이고, 격자 y가 3D의 z입니다(문은 +z 쪽).
import { footprint } from '../sim/layout'
import type { Placed } from '../types'

export function cellToWorld(w: number, h: number, x: number, y: number): [number, number] {
  return [x - w / 2 + 0.5, y - h / 2 + 0.5]
}

export function worldToCell(w: number, h: number, wx: number, wz: number): { x: number; y: number } {
  return { x: Math.floor(wx + w / 2), y: Math.floor(wz + h / 2) }
}

export function placedCenter(w: number, h: number, p: Placed): [number, number] {
  const r = footprint(p)
  return [r.x + r.w / 2 - w / 2, r.y + r.h / 2 - h / 2]
}
