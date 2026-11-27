// 3D 공간의 한 점을 따라다니는 화면 글자(말풍선·이름표·표식).
// 3D 쪽에는 <Label>을 두고, 캔버스 밖에는 <LabelLayer>, 캔버스 안에는 <LabelProjector>를 한 번씩 둡니다.
// 글자는 일반 화면(DOM)에 그려지므로 Tailwind 클래스를 그대로 쓸 수 있습니다.
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { create } from 'zustand'

interface LabelItem {
  id: string
  /** 캔버스가 여러 개일 때 어느 화면의 글자인지 */
  layer: string
  content: ReactNode
}

const useLabels = create<{ items: LabelItem[] }>(() => ({ items: [] }))
const anchors = new Map<string, { obj: THREE.Object3D; layer: string }>()
const elements = new Map<string, HTMLElement>()
let serial = 0

/** 3D 장면 안에 두는 닻. children이 화면 글자로 그려집니다. */
export function Label({
  position,
  layer = 'main',
  children,
}: {
  position?: [number, number, number]
  layer?: string
  children: ReactNode
}) {
  const [id] = useState(() => `label-${++serial}`)
  const ref = useRef<THREE.Group>(null)

  useEffect(() => {
    if (ref.current) anchors.set(id, { obj: ref.current, layer })
    return () => {
      anchors.delete(id)
      useLabels.setState((s) => ({ items: s.items.filter((i) => i.id !== id) }))
    }
  }, [id, layer])

  useEffect(() => {
    useLabels.setState((s) => {
      const item = { id, layer, content: children }
      return s.items.some((i) => i.id === id)
        ? { items: s.items.map((i) => (i.id === id ? item : i)) }
        : { items: [...s.items, item] }
    })
  }, [id, layer, children])

  return <group ref={ref} position={position} />
}

const v = new THREE.Vector3()

/** 캔버스 안에 한 번만 둡니다. 매 프레임 닻의 화면 위치를 계산합니다. */
export function LabelProjector({ layer = 'main' }: { layer?: string }) {
  useFrame(({ camera, size }) => {
    for (const [id, anchor] of anchors) {
      if (anchor.layer !== layer) continue
      const obj = anchor.obj
      const el = elements.get(id)
      if (!el) continue
      obj.getWorldPosition(v)
      v.project(camera)
      if (v.z > 1 || v.z < -1) {
        el.style.opacity = '0'
        continue
      }
      const x = (v.x * 0.5 + 0.5) * size.width
      const y = (-v.y * 0.5 + 0.5) * size.height
      el.style.opacity = '1'
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`
    }
  })
  return null
}

/** 캔버스와 같은 크기의 부모 안, 캔버스 바로 뒤에 둡니다. */
export function LabelLayer({ layer = 'main' }: { layer?: string }) {
  const all = useLabels((s) => s.items)
  const items = all.filter((i) => i.layer === layer)
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {items.map((item) => (
        <div
          key={item.id}
          ref={(el) => {
            if (el) elements.set(item.id, el)
            else elements.delete(item.id)
          }}
          className="absolute left-0 top-0 will-change-transform"
          style={{ opacity: 0 }}
        >
          {item.content}
        </div>
      ))}
    </div>
  )
}
