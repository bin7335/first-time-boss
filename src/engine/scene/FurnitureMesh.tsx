// 가구 12종의 3D 모양. 전부 둥근 상자·원기둥·공 조합이라 외부 모델 파일이 없습니다.
// 기준: 1칸 = 1, 가구 중심이 원점, 정면은 +z(카메라 쪽).
import { memo } from 'react'
import type { Palette } from '../art/palette'
import type { FurnitureKind } from '../types'
import { Ball, Block, Cyl } from './toon'

interface Props {
  kind: FurnitureKind
  palette: Palette
  /** AI 도구가 있으면 해당 장비를 얹어 보여 줍니다. */
  extras?: { kiosk?: boolean; roboBarista?: boolean }
}

const JAR = ['#f6c85f', '#f3a6a0', '#9fd3c0', '#c5b4ea', '#f7d7b0', '#a7c7e7']
const SWEET = ['#f7b6c2', '#fbe3a1', '#f3a36b', '#fdf2e0', '#c9e4a8']

function Stool({ x, z, p }: { x: number; z: number; p: Palette }) {
  return (
    <>
      <Cyl r={0.13} h={0.07} pos={[x, 0.44, z]} color={p.fabric} />
      <Cyl r={0.035} h={0.42} pos={[x, 0.21, z]} color={p.woodDark} seg={8} />
    </>
  )
}

function FurnitureMeshImpl({ kind, palette: p, extras }: Props) {
  switch (kind) {
    case 'counter':
      return (
        <group>
          <Block size={[1.86, 0.92, 0.7]} pos={[0, 0.46, 0]} color={p.wood} r={0.08} />
          <Block size={[1.96, 0.08, 0.82]} pos={[0, 0.96, 0]} color={p.top} r={0.04} />
          <Block size={[1.86, 0.1, 0.72]} pos={[0, 0.05, 0]} color={p.woodDark} r={0.03} />
          <Block size={[0.4, 0.26, 0.3]} pos={[-0.55, 1.13, 0]} color={p.metal} r={0.05} />
          <Block size={[0.3, 0.2, 0.02]} pos={[-0.55, 1.3, 0.1]} color="#3f4d63" r={0.01} rot={[-0.5, 0, 0]} />
          <Cyl r={0.07} h={0.16} pos={[0.5, 1.08, 0.1]} color="#ffffff" />
          <Cyl r={0.07} h={0.16} pos={[0.68, 1.08, -0.08]} color={p.accent} />
          {extras?.kiosk && (
            <group position={[0.1, 1, -0.05]}>
              <Block size={[0.34, 0.5, 0.08]} pos={[0, 0.3, 0]} color="#eef3f8" r={0.03} rot={[-0.25, 0, 0]} />
              <Block size={[0.27, 0.36, 0.02]} pos={[0, 0.32, 0.05]} color="#8ff0e0" r={0.01} rot={[-0.25, 0, 0]} />
            </group>
          )}
        </group>
      )
    case 'machine':
      return (
        <group>
          <Block size={[1.86, 0.88, 0.7]} pos={[0, 0.44, 0]} color={p.woodDark} r={0.08} />
          <Block size={[1.96, 0.08, 0.82]} pos={[0, 0.92, 0]} color={p.top} r={0.04} />
          <Block size={[0.8, 0.46, 0.46]} pos={[-0.42, 1.19, -0.08]} color={p.metal} r={0.08} />
          <Block size={[0.82, 0.1, 0.5]} pos={[-0.42, 1.46, -0.08]} color={p.accent} r={0.04} />
          <Cyl r={0.05} h={0.14} pos={[-0.6, 1.08, 0.2]} color="#3f4d63" seg={10} />
          <Cyl r={0.05} h={0.14} pos={[-0.24, 1.08, 0.2]} color="#3f4d63" seg={10} />
          <Cyl r={0.07} h={0.12} pos={[-0.6, 1.02, 0.28]} color="#ffffff" />
          <Block size={[0.5, 0.05, 0.4]} pos={[0.5, 0.99, 0]} color={p.wood} r={0.02} />
          <Ball r={0.09} pos={[0.38, 1.08, 0.04]} color="#f3c98b" scale={[1, 0.7, 1]} />
          <Ball r={0.09} pos={[0.58, 1.08, -0.06]} color="#e9b872" scale={[1, 0.7, 1]} />
          {extras?.roboBarista && (
            <group position={[0.1, 0.96, -0.2]}>
              <Cyl r={0.09} h={0.1} pos={[0, 0.05, 0]} color="#56657a" />
              <Block size={[0.08, 0.5, 0.08]} pos={[0, 0.34, 0]} color="#eef3f8" r={0.03} />
              <Block size={[0.4, 0.08, 0.08]} pos={[0.16, 0.6, 0]} color="#eef3f8" r={0.03} rot={[0, 0, -0.3]} />
              <Ball r={0.06} pos={[0.36, 0.52, 0]} color="#8ff0e0" />
            </group>
          )}
        </group>
      )
    case 'shelf':
      return (
        <group>
          <Block size={[0.88, 1.7, 0.46]} pos={[0, 0.85, -0.1]} color={p.wood} r={0.06} />
          {[0.42, 0.9, 1.38].map((y, row) => (
            <group key={y}>
              <Block size={[0.78, 0.36, 0.3]} pos={[0, y, 0.02]} color={p.woodDark} r={0.03} />
              {[-0.24, 0, 0.24].map((x, i) => (
                <Cyl key={x} r={0.085} h={0.2} pos={[x, y - 0.02, 0.14]} color={JAR[(row * 3 + i) % JAR.length]} seg={12} />
              ))}
            </group>
          ))}
        </group>
      )
    case 'ceoDesk':
      return (
        <group>
          <Block size={[1.8, 0.08, 0.6]} pos={[0, 0.76, -0.14]} color={p.top} r={0.03} />
          <Block size={[0.5, 0.7, 0.54]} pos={[-0.6, 0.37, -0.14]} color={p.wood} r={0.05} />
          <Block size={[0.1, 0.72, 0.5]} pos={[0.8, 0.36, -0.14]} color={p.wood} r={0.04} />
          <Block size={[0.44, 0.03, 0.3]} pos={[0.1, 0.82, -0.1]} color="#dfe5ec" r={0.01} />
          <Block size={[0.44, 0.3, 0.03]} pos={[0.1, 0.97, -0.26]} color="#dfe5ec" r={0.01} rot={[-0.2, 0, 0]} />
          <Block size={[0.38, 0.24, 0.01]} pos={[0.1, 0.97, -0.24]} color="#9cc9e8" r={0.005} rot={[-0.2, 0, 0]} />
          <Cyl r={0.06} h={0.12} pos={[0.6, 0.86, -0.1]} color={p.accent} seg={12} />
          <Cyl r={0.07} h={0.1} pos={[-0.6, 0.85, -0.2]} color={p.pot} seg={12} />
          <Ball r={0.11} pos={[-0.6, 0.98, -0.2]} color={p.leaf} />
          {/* 대표 의자 */}
          <Block size={[0.46, 0.1, 0.42]} pos={[0.1, 0.46, 0.3]} color={p.accent} r={0.05} />
          <Block size={[0.46, 0.5, 0.1]} pos={[0.1, 0.74, 0.47]} color={p.accent} r={0.05} />
          <Cyl r={0.04} h={0.42} pos={[0.1, 0.21, 0.3]} color="#7b8794" seg={8} />
          <Cyl r={0.2} h={0.04} pos={[0.1, 0.03, 0.3]} color="#7b8794" seg={12} />
        </group>
      )
    case 'sign':
      return (
        <group>
          <Block size={[0.56, 0.84, 0.05]} pos={[0, 0.44, 0.13]} color={p.woodDark} r={0.02} rot={[-0.26, 0, 0]} />
          <Block size={[0.56, 0.84, 0.05]} pos={[0, 0.44, -0.13]} color={p.woodDark} r={0.02} rot={[0.26, 0, 0]} />
          <Block size={[0.46, 0.66, 0.02]} pos={[0, 0.46, 0.165]} color="#4d5b52" r={0.01} rot={[-0.26, 0, 0]} />
          <Block size={[0.3, 0.05, 0.01]} pos={[0, 0.64, 0.135]} color="#fff7e0" r={0.004} rot={[-0.26, 0, 0]} />
          <Block size={[0.22, 0.04, 0.01]} pos={[-0.04, 0.5, 0.17]} color={p.accent} r={0.004} rot={[-0.26, 0, 0]} />
          <Block size={[0.26, 0.04, 0.01]} pos={[0, 0.38, 0.2]} color="#fff7e0" r={0.004} rot={[-0.26, 0, 0]} />
        </group>
      )
    case 'table2':
      return (
        <group>
          <Cyl r={0.27} h={0.06} pos={[0, 0.7, 0]} color={p.top} seg={24} />
          <Cyl r={0.045} h={0.66} pos={[0, 0.35, 0]} color={p.woodDark} seg={8} />
          <Cyl r={0.16} h={0.04} pos={[0, 0.02, 0]} color={p.woodDark} seg={16} />
          <Stool x={-0.36} z={0.06} p={p} />
          <Stool x={0.36} z={0.06} p={p} />
          <Cyl r={0.045} h={0.09} pos={[0.08, 0.78, 0.04]} color="#ffffff" seg={10} />
        </group>
      )
    case 'table4':
      return (
        <group>
          <Block size={[1.2, 0.07, 0.44]} pos={[0, 0.7, 0]} color={p.top} r={0.03} />
          <Block size={[0.08, 0.66, 0.3]} pos={[-0.46, 0.34, 0]} color={p.woodDark} r={0.03} />
          <Block size={[0.08, 0.66, 0.3]} pos={[0.46, 0.34, 0]} color={p.woodDark} r={0.03} />
          <Stool x={-0.32} z={-0.36} p={p} />
          <Stool x={0.32} z={-0.36} p={p} />
          <Stool x={-0.32} z={0.36} p={p} />
          <Stool x={0.32} z={0.36} p={p} />
          <Cyl r={0.045} h={0.09} pos={[-0.2, 0.78, 0.04]} color="#ffffff" seg={10} />
          <Cyl r={0.045} h={0.09} pos={[0.26, 0.78, -0.06]} color={p.accent} seg={10} />
        </group>
      )
    case 'sofa':
      return (
        <group>
          <Block size={[1.84, 0.36, 0.76]} pos={[0, 0.24, 0]} color={p.fabric} r={0.12} />
          <Block size={[1.84, 0.56, 0.22]} pos={[0, 0.58, -0.29]} color={p.fabric} r={0.1} />
          <Block size={[0.2, 0.34, 0.76]} pos={[-0.84, 0.5, 0]} color={p.fabric} r={0.09} />
          <Block size={[0.2, 0.34, 0.76]} pos={[0.84, 0.5, 0]} color={p.fabric} r={0.09} />
          <Block size={[0.36, 0.3, 0.12]} pos={[-0.4, 0.58, -0.12]} color={p.top} r={0.06} rot={[-0.2, 0, 0.1]} />
          <Block size={[0.36, 0.3, 0.12]} pos={[0.4, 0.58, -0.12]} color={p.accent} r={0.06} rot={[-0.2, 0, -0.1]} />
        </group>
      )
    case 'plant':
      return (
        <group>
          <Cyl r={0.2} rTop={0.26} h={0.36} pos={[0, 0.18, 0]} color={p.pot} seg={16} />
          <Ball r={0.3} pos={[0, 0.66, 0]} color={p.leaf} />
          <Ball r={0.22} pos={[0.16, 0.94, 0.04]} color={p.leaf} />
          <Ball r={0.2} pos={[-0.14, 0.98, -0.06]} color={p.leaf} />
          <Ball r={0.15} pos={[0.02, 1.2, 0]} color={p.leaf} />
        </group>
      )
    case 'lamp':
      return (
        <group>
          <Cyl r={0.2} h={0.05} pos={[0, 0.025, 0]} color={p.woodDark} seg={16} />
          <Cyl r={0.03} h={1.3} pos={[0, 0.68, 0]} color={p.woodDark} seg={8} />
          <Cyl r={0.3} rTop={0.17} h={0.36} pos={[0, 1.48, 0]} color="#fff3c9" seg={18} emissive="#ffd98a" shadow={false} />
        </group>
      )
    case 'showcase':
      return (
        <group>
          <Block size={[1.86, 0.5, 0.7]} pos={[0, 0.25, 0]} color={p.wood} r={0.07} />
          <Block size={[1.8, 0.04, 0.64]} pos={[0, 0.53, 0]} color={p.top} r={0.01} />
          {SWEET.map((c, i) => (
            <group key={c} position={[-0.68 + i * 0.34, 0.55, 0]}>
              <Cyl r={0.12} h={0.02} pos={[0, 0.01, 0]} color="#ffffff" seg={14} />
              <Cyl r={0.09} h={0.12} pos={[0, 0.08, 0]} color={c} seg={14} />
              <Ball r={0.035} pos={[0, 0.17, 0]} color={p.accent} />
            </group>
          ))}
          <Block size={[1.8, 0.56, 0.64]} pos={[0, 0.84, 0]} color="#dff3fb" r={0.07} opacity={0.3} shadow={false} />
          <Block size={[1.86, 0.06, 0.7]} pos={[0, 1.14, 0]} color={p.woodDark} r={0.02} />
        </group>
      )
    case 'restChair':
      return (
        <group>
          <Block size={[0.72, 0.34, 0.7]} pos={[0, 0.25, 0.02]} color={p.leaf} r={0.12} />
          <Block size={[0.72, 0.6, 0.2]} pos={[0, 0.62, -0.26]} color={p.leaf} r={0.1} />
          <Block size={[0.16, 0.28, 0.7]} pos={[-0.32, 0.48, 0.02]} color={p.leaf} r={0.07} />
          <Block size={[0.16, 0.28, 0.7]} pos={[0.32, 0.48, 0.02]} color={p.leaf} r={0.07} />
          <Block size={[0.34, 0.26, 0.1]} pos={[0, 0.56, -0.12]} color={p.top} r={0.05} rot={[-0.2, 0, 0]} />
        </group>
      )
  }
}

export const FurnitureMesh = memo(FurnitureMeshImpl)
