// 이동 입력(키보드 + 화면 조이스틱)을 한곳에 모읍니다. 3D 쪽은 매 프레임 moveVector()만 읽습니다.
import { useGame } from './store'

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

const SHIFT = new Set(['ShiftLeft', 'ShiftRight'])
/** 말 걸기 키. E 말고도 스페이스·엔터로 할 수 있어요. */
const TALK = new Set(['KeyE', 'Space', 'Enter', 'NumpadEnter'])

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

/** 뛰고 싶은지: Shift를 누르고 있거나 조이스틱을 끝까지(90% 넘게) 밀었을 때 */
export function running(): boolean {
  for (const code of SHIFT) if (keys.has(code)) return true
  return Math.hypot(joy.x, joy.z) > 0.9
}

function typing(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

/** 스페이스·엔터가 원래 하는 일(단추 누르기·고르기)이 있는 곳에 포커스가 있는지 */
function pressable(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el || !el.tagName) return false
  return typing(el) || ['BUTTON', 'A', 'SELECT', 'SUMMARY'].includes(el.tagName) || el.getAttribute('role') === 'button'
}

/** 지금 걸어 다니는 화면인지(창·배치 모드·화면 전환·결산 중이 아니고) */
function walkingAround(): boolean {
  const s = useGame.getState()
  return !s.modal && !s.edit && !s.fade && s.g?.phase === 'explore' && !s.g.announce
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
    if (SHIFT.has(e.code)) {
      keys.add(e.code)
      return
    }
    if (e.repeat) return
    if (TALK.has(e.code)) {
      // 스페이스·엔터는 단추 위에 있거나 창이 열려 있으면 원래 하던 일을 하게 둡니다.
      if (e.code !== 'KeyE' && (pressable(e.target) || !walkingAround())) return
      if (e.code !== 'KeyE') e.preventDefault()
      handlers.interact()
    } else if (e.code === 'Escape') handlers.escape()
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
