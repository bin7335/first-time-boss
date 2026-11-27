// 매장 건물: 바닥·벽·창문·문. 창밖 풍경이 계절마다 바뀝니다.
import { useMemo } from 'react'
import * as THREE from 'three'
import type { Palette } from '../art/palette'
import { SEASON_LOOK } from '../art/palette'
import { entryCell } from '../sim/layout'
import type { Season } from '../types'
import { Ball, Block, Cyl, Toon, toonGradient } from './toon'

const WALL_H = 2.3
const WALL_T = 0.24

function useFloorTexture(color: string, line: string, w: number, h: number) {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = line
    ctx.lineWidth = 3
    for (let row = 0; row < 4; row++) {
      const y = row * 64
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(256, y)
      ctx.stroke()
      const offset = row % 2 === 0 ? 64 : 160
      for (const x of [offset, (offset + 128) % 256]) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x, y + 64)
        ctx.stroke()
      }
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(w / 2, h / 2)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }, [color, line, w, h])
}

function Window({ x, z, season, palette }: { x: number; z: number; season: Season; palette: Palette }) {
  const look = SEASON_LOOK[season]
  return (
    <group position={[x, 1.38, z]}>
      <Block size={[1.5, 1.14, 0.1]} pos={[0, 0, 0]} color={palette.wood} r={0.04} shadow={false} />
      <mesh position={[0, 0, 0.056]}>
        <planeGeometry args={[1.34, 0.98]} />
        <meshBasicMaterial color={look.sky} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.34, 0.058]}>
        <planeGeometry args={[1.34, 0.3]} />
        <meshBasicMaterial color={look.ground} toneMapped={false} />
      </mesh>
      {/* 창밖 나무 */}
      <mesh position={[-0.3, -0.22, 0.06]}>
        <planeGeometry args={[0.07, 0.36]} />
        <meshBasicMaterial color="#b08968" toneMapped={false} />
      </mesh>
      <mesh position={[-0.3, 0.08, 0.062]}>
        <circleGeometry args={[0.27, 24]} />
        <meshBasicMaterial color={look.tree} toneMapped={false} />
      </mesh>
      <mesh position={[0.34, -0.12, 0.062]}>
        <circleGeometry args={[0.18, 24]} />
        <meshBasicMaterial color={look.tree} toneMapped={false} />
      </mesh>
      <mesh position={[0.34, -0.3, 0.06]}>
        <planeGeometry args={[0.05, 0.2]} />
        <meshBasicMaterial color="#b08968" toneMapped={false} />
      </mesh>
      <Block size={[0.05, 1.0, 0.05]} pos={[0, 0, 0.07]} color={palette.wood} r={0.01} shadow={false} />
      <Block size={[1.62, 0.08, 0.2]} pos={[0, -0.6, 0.08]} color={palette.top} r={0.03} shadow={false} />
      {/* 커튼 */}
      <Block size={[0.2, 1.1, 0.06]} pos={[-0.72, 0.02, 0.09]} color={palette.fabric} r={0.03} shadow={false} />
      <Block size={[0.2, 1.1, 0.06]} pos={[0.72, 0.02, 0.09]} color={palette.fabric} r={0.03} shadow={false} />
    </group>
  )
}

export function Room({ w, h, season, palette }: { w: number; h: number; season: Season; palette: Palette }) {
  const floorTex = useFloorTexture(palette.floor, palette.floorLine, w, h)
  const look = SEASON_LOOK[season]
  const entry = entryCell(w, h)
  const doorX = entry.x - w / 2 + 0.5
  const frontZ = h / 2 + WALL_T / 2
  const leftLen = doorX - 0.6 - -w / 2
  const rightLen = w / 2 - (doorX + 0.6)

  const windows = useMemo(() => {
    const count = Math.max(2, Math.floor(w / 2.6))
    const gap = w / count
    return Array.from({ length: count }, (_, i) => -w / 2 + gap * (i + 0.5))
  }, [w])

  return (
    <group>
      {/* 바깥 땅 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshToonMaterial color={look.ground} gradientMap={toonGradient()} />
      </mesh>
      {/* 매장 앞 보도 */}
      <Block size={[w + 1.4, 0.06, 2.2]} pos={[0, -0.02, h / 2 + 1.3]} color={palette.trim} r={0.02} shadow={false} />

      {/* 바닥 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w, h]} />
        <meshToonMaterial map={floorTex} gradientMap={toonGradient()} />
      </mesh>

      {/* 뒷벽 + 창문 */}
      <Block size={[w + WALL_T * 2, WALL_H, WALL_T]} pos={[0, WALL_H / 2, -h / 2 - WALL_T / 2]} color={palette.wall} r={0.05} />
      <Block size={[w, 0.16, 0.06]} pos={[0, 0.08, -h / 2 + 0.03]} color={palette.trim} r={0.02} shadow={false} />
      <Block size={[w + WALL_T * 2 + 0.1, 0.14, WALL_T + 0.1]} pos={[0, WALL_H + 0.05, -h / 2 - WALL_T / 2]} color={palette.trim} r={0.04} shadow={false} />
      {windows.map((x) => (
        <Window key={x} x={x} z={-h / 2 + 0.03} season={season} palette={palette} />
      ))}

      {/* 옆벽 */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Block
            size={[WALL_T, WALL_H, h + WALL_T]}
            pos={[side * (w / 2 + WALL_T / 2), WALL_H / 2, -WALL_T / 2]}
            color={palette.wall}
            r={0.05}
          />
          <Block size={[0.06, 0.16, h]} pos={[side * (w / 2 - 0.03), 0.08, 0]} color={palette.trim} r={0.02} shadow={false} />
          <Block
            size={[WALL_T + 0.1, 0.14, h + WALL_T + 0.1]}
            pos={[side * (w / 2 + WALL_T / 2), WALL_H + 0.05, -WALL_T / 2]}
            color={palette.trim}
            r={0.04}
            shadow={false}
          />
        </group>
      ))}

      {/* 앞쪽 낮은 턱(시야를 가리지 않도록) + 문 */}
      {leftLen > 0.05 && (
        <Block size={[leftLen, 0.34, WALL_T]} pos={[-w / 2 + leftLen / 2, 0.17, frontZ]} color={palette.wall} r={0.05} />
      )}
      {rightLen > 0.05 && (
        <Block size={[rightLen, 0.34, WALL_T]} pos={[w / 2 - rightLen / 2, 0.17, frontZ]} color={palette.wall} r={0.05} />
      )}
      {[-0.62, 0.62].map((dx) => (
        <group key={dx} position={[doorX + dx, 0, frontZ]}>
          <Cyl r={0.09} h={1.1} pos={[0, 0.55, 0]} color={palette.wood} seg={12} />
          <Ball r={0.13} pos={[0, 1.2, 0]} color="#fff3c9" />
        </group>
      ))}
      <Block size={[1.0, 0.03, 0.6]} pos={[doorX, 0.03, h / 2 + 0.55]} color={palette.accent} r={0.01} shadow={false} />

      {/* 벽 장식: 가랜드 */}
      {Array.from({ length: Math.floor(w * 1.6) }, (_, i) => {
        const t = (i + 0.5) / Math.floor(w * 1.6)
        const x = -w / 2 + 0.3 + t * (w - 0.6)
        const sag = Math.sin(t * Math.PI * windows.length) * 0.06
        const colors = [palette.accent, palette.leaf, '#f6c85f', palette.fabric]
        return (
          <mesh key={i} position={[x, 2.1 - Math.abs(sag), -h / 2 + 0.04]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.07, 0.14, 3]} />
            <Toon color={colors[i % colors.length]} />
          </mesh>
        )
      })}
    </group>
  )
}
