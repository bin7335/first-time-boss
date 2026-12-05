// 게임 화면: 3D 장면(가게 또는 마을) 위에 HUD와 창을 얹습니다.
import { Canvas } from '@react-three/fiber'
import { useEffect, type CSSProperties } from 'react'
import { paletteById } from '../engine/art/palette'
import { LabelLayer } from '../engine/scene/labels'
import { EditPanel } from './EditPanel'
import { Hud } from './Hud'
import { InboxLayer } from './Inbox'
import { bindKeyboard } from './input'
import { Overlays } from './modals'
import { ShopWorld } from './ShopWorld'
import { useGame } from './store'
import { TownWorld } from './TownWorld'
import { FOV } from './walk'
import { topCloser } from './ui'

const palette = paletteById('cream')

export const themeVars = {
  '--accent': palette.accent,
  '--accent-deep': `color-mix(in srgb, ${palette.accent} 78%, #5b4636)`,
} as CSSProperties

export function Game() {
  const map = useGame((s) => s.map)
  const fade = useGame((s) => s.fade)
  const edit = useGame((s) => s.edit)

  useEffect(
    () =>
      bindKeyboard({
        interact: () => useGame.getState().interact(),
        escape: () => {
          const s = useGame.getState()
          if (s.modal) (topCloser() ?? s.close)()
          else if (s.edit?.held) s.dropHeld()
          else if (s.edit) s.exitEdit()
        },
        rotate: () => useGame.getState().rotateHeld(),
      }),
    [],
  )

  return (
    <div className="relative h-full w-full overflow-hidden" style={themeVars}>
      <Canvas shadows flat dpr={[1, 1.75]} camera={{ fov: FOV, near: 0.1, far: 220 }}>
        {map === 'shop' ? <ShopWorld palette={palette} /> : <TownWorld palette={palette} />}
      </Canvas>
      <LabelLayer />
      <Hud />
      <InboxLayer />
      {edit && <EditPanel />}
      <div
        className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#fdf3e2] transition-opacity duration-200"
        style={{ opacity: fade ? 1 : 0 }}
      >
        <span className="font-display text-xl text-ink-soft">
          {fade === 'town' ? '🚪 마을로 나가는 중…' : fade === 'shop' ? '🚪 가게로 들어가는 중…' : fade === 'closing' ? '🌙 가게 문을 닫는 중…' : ''}
        </span>
      </div>
      <Overlays />
    </div>
  )
}
