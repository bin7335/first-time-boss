// 이동 입력(키보드 + 화면 조이스틱)을 한곳에 모읍니다. 3D 쪽은 매 프레임 moveVector()만 읽습니다.

const keys = new Set<string>()

/** 화면 조이스틱 값(-1 ~ 1). x = 좌우, z = 위아래(화면 아래가 +) */
export const joy = { x: 0, z: 0 }

const MOVE: Record<string, [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
}

export function moveVector(): [number, number] {
  let x = joy.x
  let z = joy.z
  for (const code of keys) {
    const m = MOVE[code]
    if (m) {
      x += m[0]
      z += m[1]
    }
  }
  const len = Math.hypot(x, z)
  if (len > 1) {
    x /= len
    z /= len
  }
  return [x, z]
}

function typing(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

export interface KeyHandlers {
  interact(): void
  escape(): void
  rotate(): void
}

export function bindKeyboard(handlers: KeyHandlers): () => void {
  const down = (e: KeyboardEvent) => {
    if (typing(e.target)) return
    if (MOVE[e.code]) {
      keys.add(e.code)
      e.preventDefault()
      return
    }
    if (e.repeat) return
    if (e.code === 'KeyE') handlers.interact()
    else if (e.code === 'Escape') handlers.escape()
    else if (e.code === 'KeyR') handlers.rotate()
  }
  const up = (e: KeyboardEvent) => keys.delete(e.code)
  const clear = () => keys.clear()
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', clear)
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', clear)
    keys.clear()
  }
}
