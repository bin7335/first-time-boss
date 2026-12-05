// 대표 머리 위로 떠오르는 숫자(+12만 💰 · −10⚡ · 신뢰 +1).
// 저장소의 pulse(대표가 한 행동으로 바뀐 수치)를 보고 떠올라요. 결산·불러오기처럼 행동이 아닌 변화에는 뜨지 않아요.
// 매장·마을 장면 안(캔버스 안)에 한 번씩 둡니다.
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import type { Group } from 'three'
import { cx, reducedMotion } from '../components/kit'
import { crowd } from '../engine/scene/crowd'
import { Label } from '../engine/scene/labels'
import { won } from './fmt'
import { useGame, type Pulse } from './store'

/** 한 숫자가 떠 있는 시간 */
const LIFE_MS = 1500
/** 이 시간 안에 연달아 바뀐 수치는 한 줄로 합쳐요. */
const MERGE_MS = 240
/** 여러 줄이 겹칠 때 위로 쌓는 간격(px) */
const STEP_PX = 28
/** 머리 위 높이. 전화·휴대폰 말풍선(1.45)보다 조금 위예요. */
const HEAD_Y = 1.9

interface Pop {
  id: number
  born: number
  slot: number
  cash: number
  energy: number
  trust: number
  awareness: number
}

const MINUS = '−'
const sign = (n: number) => (n > 0 ? '+' : MINUS)

/** 한 줄에 들어갈 글자 조각들. 오르면 초록, 내리면 장밋빛 */
function pieces(p: Pop): { text: string; up: boolean }[] {
  const out: { text: string; up: boolean }[] = []
  if (p.cash) out.push({ text: `${sign(p.cash)}${won(Math.abs(p.cash))} 💰`, up: p.cash > 0 })
  if (p.energy) out.push({ text: `${sign(p.energy)}${Math.abs(p.energy)}⚡`, up: p.energy > 0 })
  if (p.trust) out.push({ text: `신뢰 ${sign(p.trust)}${Math.abs(p.trust)}`, up: p.trust > 0 })
  if (p.awareness) out.push({ text: `인지도 ${sign(p.awareness)}${Math.abs(p.awareness)}`, up: p.awareness > 0 })
  return out
}

function PopLine({ pop }: { pop: Pop }) {
  const ref = useRef<HTMLDivElement>(null)
  // 처음 나타날 때 한 번만 움직임을 붙여요(합쳐져 글자가 바뀌어도 이어서 떠올라요).
  useEffect(() => {
    const el = ref.current
    if (!el?.animate) return
    const frames: Keyframe[] = reducedMotion()
      ? [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }]
      : [
          { transform: 'translateY(8px) scale(0.6)', opacity: 0 },
          { transform: 'translateY(-4px) scale(1.12)', opacity: 1, offset: 0.12 },
          { transform: 'translateY(-14px) scale(1)', opacity: 1, offset: 0.6 },
          { transform: 'translateY(-40px) scale(1)', opacity: 0 },
        ]
    const anim = el.animate(frames, { duration: LIFE_MS, easing: 'ease-out', fill: 'forwards' })
    return () => anim.cancel()
  }, [])
  const list = pieces(pop)
  if (list.length === 0) return null
  return (
    <div className="absolute left-1/2 -translate-x-1/2" style={{ bottom: pop.slot * STEP_PX }}>
      <div
        ref={ref}
        className="flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-line bg-paper/95 px-2.5 py-1 font-display text-[15px] leading-none shadow-[0_3px_0_0_rgba(91,70,54,0.16)]"
        style={{ opacity: 0 }}
      >
        {list.map((piece) => (
          <span key={piece.text} className={cx(piece.up ? 'text-leaf-deep' : 'text-rose')}>
            {piece.text}
          </span>
        ))}
      </div>
    </div>
  )
}

/** 대표를 따라다니며 바뀐 수치를 머리 위로 띄워요. */
export function FounderPops() {
  const [pops, setPops] = useState<Pop[]>([])
  const ref = useRef<Group>(null)

  useEffect(() => {
    // 장면이 열릴 때 이미 있던 수치 변화는 지나간 일이라 띄우지 않아요(가게 ↔ 마을 이동 등).
    let seen = useGame.getState().pulse?.seq ?? 0
    let list: Pop[] = []
    const timers = new Set<number>()
    const put = (next: Pop[]) => {
      list = next
      setPops(next)
    }
    const unsub = useGame.subscribe((s) => {
      const p: Pulse | null = s.pulse
      if (!p || p.seq <= seen) return
      seen = p.seq
      const now = performance.now()
      const last = list[list.length - 1]
      if (last && now - last.born < MERGE_MS) {
        // 거의 동시에 바뀐 수치는 한 줄로 합쳐요.
        const merged = {
          ...last,
          cash: last.cash + p.cash,
          energy: last.energy + p.energy,
          trust: last.trust + p.trust,
          awareness: last.awareness + p.awareness,
        }
        put([...list.slice(0, -1), merged])
        return
      }
      // 앞 줄이 아직 떠 있으면 그 위 빈자리에 쌓아요.
      const used = new Set(list.map((x) => x.slot))
      let slot = 0
      while (used.has(slot)) slot++
      const id = p.seq
      const timer = window.setTimeout(() => {
        timers.delete(timer)
        put(list.filter((x) => x.id !== id))
      }, LIFE_MS + 60)
      timers.add(timer)
      put([...list, { id, born: now, slot, cash: p.cash, energy: p.energy, trust: p.trust, awareness: p.awareness }])
    })
    return () => {
      unsub()
      for (const t of timers) window.clearTimeout(t)
    }
  }, [])

  useFrame(() => {
    const body = crowd.player
    if (body && ref.current) ref.current.position.set(body.x, 0, body.z)
  })

  return (
    <group ref={ref}>
      {pops.length > 0 && (
        <Label position={[0, HEAD_Y, 0]}>
          <div className="relative h-0 w-0">
            {pops.map((pop) => (
              <PopLine key={pop.id} pop={pop} />
            ))}
          </div>
        </Label>
      )}
    </group>
  )
}
