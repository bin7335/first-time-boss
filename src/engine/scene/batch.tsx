// 움직이지 않는 도형 묶어 그리기.
// 마을처럼 작은 도형 수백 개로 만든 장면은 도형마다 따로 그리면(그림자까지 두 번씩) 프레임이 끊깁니다.
// 여기서는 한 번만 모든 도형을 재질 종류별로 합쳐 두고, 색은 꼭짓점 색으로 옮겨서 몇 덩어리만 그립니다.
// 주의: 안에 든 도형은 움직이거나(useFrame) 나중에 색이 바뀌면 안 됩니다. 바뀌는 조건은 signature에 넣어 주세요.
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Simple = THREE.MeshToonMaterial | THREE.MeshBasicMaterial

interface Bucket {
  material: Simple
  cast: boolean
  receive: boolean
  parts: THREE.BufferGeometry[]
}

function simpleMaterial(mesh: THREE.Mesh): Simple | null {
  const m = mesh.material
  if (Array.isArray(m)) return null
  if (m.type !== 'MeshToonMaterial' && m.type !== 'MeshBasicMaterial') return null
  const s = m as Simple
  // 비치는 재질·무늬가 있는 재질은 그리는 순서가 중요하니 그대로 둡니다.
  if (s.transparent || s.map) return null
  return s
}

function bucketKey(mesh: THREE.Mesh, m: Simple): string {
  const toon = m as THREE.MeshToonMaterial
  const glow = toon.emissive ? `${toon.emissive.getHex()}:${toon.emissiveIntensity}` : ''
  return [m.type, mesh.castShadow, mesh.receiveShadow, m.side, m.toneMapped, glow].join('|')
}

/**
 * children 안의 고정된 도형을 합쳐서 그립니다.
 * signature: 도형의 모양이나 색이 달라지는 조건(계절·색 테마 등). 이 값이 바뀌면 다시 합칩니다.
 */
export function StaticBatch({ children, signature }: { children: ReactNode; signature: string }) {
  const src = useRef<THREE.Group>(null)
  const out = useRef<THREE.Group>(null)

  useLayoutEffect(() => {
    const root = src.current
    const target = out.current
    if (!root || !target) return
    root.updateWorldMatrix(true, true)
    const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert()
    const local = new THREE.Matrix4()
    const buckets = new Map<string, Bucket>()
    const hidden: THREE.Mesh[] = []

    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh || (o as THREE.InstancedMesh).isInstancedMesh || !mesh.visible) return
      const material = simpleMaterial(mesh)
      if (!material) return
      local.multiplyMatrices(inverse, mesh.matrixWorld)
      // 뒤집힌(거울) 도형은 면 방향이 바뀌므로 합치지 않습니다.
      if (local.determinant() < 0) return
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
      if (!g.getAttribute('normal')) g.computeVertexNormals()
      const part = new THREE.BufferGeometry()
      part.setAttribute('position', g.getAttribute('position'))
      part.setAttribute('normal', g.getAttribute('normal'))
      part.applyMatrix4(local)
      const count = part.getAttribute('position').count
      const colors = new Float32Array(count * 3)
      const { r, g: green, b } = material.color
      for (let i = 0; i < count; i++) {
        colors[i * 3] = r
        colors[i * 3 + 1] = green
        colors[i * 3 + 2] = b
      }
      part.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      const key = bucketKey(mesh, material)
      let bucket = buckets.get(key)
      if (!bucket) {
        bucket = { material, cast: mesh.castShadow, receive: mesh.receiveShadow, parts: [] }
        buckets.set(key, bucket)
      }
      bucket.parts.push(part)
      hidden.push(mesh)
    })

    const made: THREE.Mesh[] = []
    for (const bucket of buckets.values()) {
      const geometry = mergeGeometries(bucket.parts, false)
      bucket.parts.forEach((p) => p.dispose())
      if (!geometry) continue
      const material = bucket.material.clone()
      material.color.set('#ffffff')
      material.vertexColors = true
      const mesh = new THREE.Mesh(geometry, material)
      mesh.castShadow = bucket.cast
      mesh.receiveShadow = bucket.receive
      target.add(mesh)
      made.push(mesh)
    }
    // 합친 원본은 그리지 않습니다(이름표 같은 다른 것들은 그대로 둡니다).
    hidden.forEach((m) => (m.visible = false))

    return () => {
      hidden.forEach((m) => (m.visible = true))
      for (const m of made) {
        target.remove(m)
        m.geometry.dispose()
        ;(m.material as THREE.Material).dispose()
      }
    }
  }, [signature])

  return (
    <group>
      <group ref={src}>{children}</group>
      <group ref={out} />
    </group>
  )
}
