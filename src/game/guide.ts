// 할 일 목록(engine/sim/todo.ts)을 화면의 "어디로 가면 되는지"로 바꿔 줍니다.
import { furnitureById } from '../data'
import { spotPoint, townSpot } from '../engine/scene/Town'
import type { Todo } from '../engine/sim/todo'
import type { GameState } from '../engine/types'
import type { MapId } from './store'

export interface TodoSpot {
  map: MapId
  /** 그 자리의 Target.id (cast.ts·TownWorld.tsx에서 붙이는 이름과 같아야 합니다) */
  targetId: string
  /** 마을 장소라면 큰길에서의 x 위치와 이름 */
  town?: { x: number; name: string }
}

/** 걸어가서 하는 일이면 그 자리를, 바로 여는 일이면 null을 돌려줍니다. */
export function todoSpot(g: GameState, todo: Todo): TodoSpot | null {
  const place = todo.place
  switch (place.kind) {
    case 'visitor':
      return { map: 'shop', targetId: 'visitor:' + place.id }
    case 'staff':
      return { map: 'shop', targetId: 'staff:' + place.uid }
    case 'furniture': {
      const p = g.furniture.find((f) => furnitureById[f.defId].kind === place.furniture)
      return p ? { map: 'shop', targetId: 'furniture:' + p.uid } : null
    }
    case 'town': {
      const spot = townSpot(place.spot)
      return { map: 'town', targetId: 'town:' + spot.id, town: { x: spotPoint(spot)[0], name: spot.name } }
    }
    default:
      return null
  }
}

/** 지금 안내할 할 일: 직접 고른 것이 아직 남아 있으면 그것, 아니면 맨 위의 할 일 */
export function trackedTodo(todos: Todo[], track: string | null): Todo | null {
  return todos.find((t) => !t.done && t.id === track) ?? todos.find((t) => !t.done) ?? null
}

/** 다른 맵에 있을 때는 문부터 안내합니다. */
export function guideTargetId(spot: TodoSpot, map: MapId): string {
  if (spot.map === map) return spot.targetId
  return map === 'shop' ? 'door' : 'town:shop'
}
