// 디자인 데모: 실제 게임과 같은 부품으로 "한 장면"을 구성해 화풍·색·HUD를 확인합니다.
// 맵은 두 개입니다. 매장 안(실내)과 마을(야외)을 문으로 오갑니다.
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Group, OrthographicCamera } from 'three'
import { Btn, Chip, DockBtn, EnergyBar, Panel, Stat } from '../components/kit'
import { EMPLOYEES, furnitureById, industryById } from '../data'
import { FOUNDER_LOOKS, type Mood } from '../engine/art/animals'
import { customerLooks } from '../engine/art/customers'
import { PALETTES, SEASON_LOOK, type Palette } from '../engine/art/palette'
import { Bubble, Character, Marker, type Doing } from '../engine/scene/Character'
import { cellToWorld, placedCenter } from '../engine/scene/coords'
import { FurnitureMesh } from '../engine/scene/FurnitureMesh'
import { Label, LabelLayer, LabelProjector } from '../engine/scene/labels'
import { Room } from '../engine/scene/Room'
import { Town, TOWN_SPOTS } from '../engine/scene/Town'
import { SEASON_NAME } from '../engine/sim/economy'
import type { AvatarLook, Placed, Season } from '../engine/types'

type MapId = 'shop' | 'town'

const LEVELS = industryById.cafe.officeLevels!
const FOV = 34
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180)

/** 1단계(12×8) 매장의 예시 배치 */
const BASE: Placed[] = [
  { uid: 'a', defId: 'machine', x: 1, y: 5, rot: 0 },
  { uid: 'b', defId: 'shelf', x: 0, y: 5, rot: 0 },
  { uid: 'c', defId: 'counter', x: 1, y: 7, rot: 0 },
  { uid: 'm', defId: 'showcase', x: 3, y: 7, rot: 0 },
  { uid: 'd', defId: 'ceo-desk', x: 10, y: 6, rot: 0 },
  { uid: 'e', defId: 'sign', x: 7, y: 7, rot: 0 },
  { uid: 'v', defId: 'plant', x: 9, y: 7, rot: 0 },
  { uid: 'j', defId: 'plant', x: 0, y: 0, rot: 0 },
  { uid: 'f', defId: 'table2', x: 1, y: 0, rot: 0 },
  { uid: 'g', defId: 'table2', x: 3, y: 0, rot: 0 },
  { uid: 'h', defId: 'sofa', x: 5, y: 0, rot: 0 },
  { uid: 'n', defId: 'table2', x: 8, y: 0, rot: 0 },
  { uid: 'o', defId: 'table2', x: 10, y: 0, rot: 0 },
  { uid: 'k', defId: 'lamp', x: 11, y: 0, rot: 0 },
  { uid: 'l', defId: 'rest-chair', x: 0, y: 3, rot: 0 },
  { uid: 'i', defId: 'table4', x: 4, y: 2, rot: 0 },
  { uid: 'p', defId: 'table4', x: 7, y: 2, rot: 0 },
  { uid: 'q', defId: 'table2', x: 10, y: 3, rot: 0 },
  { uid: 'r', defId: 'table4', x: 5, y: 4, rot: 0 },
  { uid: 's', defId: 'plant', x: 11, y: 4, rot: 0 },
  { uid: 't', defId: 'sofa', x: 8, y: 5, rot: 0 },
]

/** 매장을 넓히면 기존 가구는 문 기준 제자리에 있고, 뒤쪽·양옆에 새 공간이 생깁니다. */
function demoLayout(level: number): { layout: Placed[]; dx: number; dy: number } {
  const { w, h } = LEVELS[level]
  const dx = (w - LEVELS[0].w) / 2
  const dy = h - LEVELS[0].h
  const layout = BASE.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }))
  let n = 0
  const add = (defId: string, x: number, y: number) => layout.push({ uid: 'x' + n++, defId, x, y, rot: 0 })
  if (level >= 1) {
    add('plant', 0, 0)
    add('plant', w - 1, 0)
    for (let x = 1; x < w - 2; x += 2) add('table2', x, 0)
    add('table4', 0, dy + 3)
    add('sofa', w - 2, dy + 3)
  }
  if (level >= 2) {
    for (let x = 1; x < w - 2; x += 3) add('table4', x, 2)
    add('table4', 0, dy + 5)
    add('table4', 1, dy + 1)
    add('sofa', w - 3, dy + 5)
    add('table4', w - 3, dy + 1)
    add('lamp', w - 1, dy + 7)
    add('plant', 0, dy + 7)
  }
  return { layout, dx, dy }
}

function ShopRig({ w, h }: { w: number; h: number }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  useEffect(() => {
    const pitch = 0.62
    const aspect = size.width / size.height
    const byHeight = ((h * Math.sin(pitch) + 2.3 * Math.cos(pitch)) / 2 + 1.5) / TAN
    const byWidth = (w / 2 + 1.6) / (TAN * aspect) + (h / 2) * Math.cos(pitch)
    const dist = Math.max(byHeight, byWidth)
    camera.position.set(0, 0.5 + dist * Math.sin(pitch), 0.5 + dist * Math.cos(pitch))
    camera.lookAt(0, 0.5, 0.5)
  }, [camera, size, w, h])
  return null
}

const CUSTOMERS: AvatarLook[] = [
  { animal: 'penguin', fur: '#5d6b86', accent: '#ffffff', outfit: '#f6c85f' },
  { animal: 'otter', fur: '#b98f72', accent: '#f3e0cc', outfit: '#9fd3c0' },
  { animal: 'owl', fur: '#b9a48c', accent: '#f6ead9', outfit: '#5b6b8c' },
]

function ShopScene({ palette, season, level }: { palette: Palette; season: Season; level: number }) {
  const look = SEASON_LOOK[season]
  const { w: W, h: H } = LEVELS[level]
  const { layout, dx, dy } = useMemo(() => demoLayout(level), [level])
  const at = (x: number, y: number): [number, number, number] => {
    const [wx, wz] = cellToWorld(W, H, x + dx, y + dy)
    return [wx, 0, wz]
  }
  /** 가구(uid) 중심에서 ox·oz만큼 떨어진 자리 */
  const seat = (uid: string, ox: number, oz: number): [number, number, number] => {
    const [x, z] = placedCenter(W, H, layout.find((p) => p.uid === uid)!)
    return [x + ox, 0, z + oz]
  }
  const fox = EMPLOYEES.find((e) => e.id === 'fox-latte')!
  const rabbit = EMPLOYEES.find((e) => e.id === 'rabbit-somi')!
  const bear = EMPLOYEES.find((e) => e.id === 'bear-mocha')!
  const reach = Math.max(W, H) / 2 + 4
  const door = at(6, 7)
  return (
    <>
      <color attach="background" args={[look.skyLow]} />
      <ShopRig w={W} h={H} />
      <LabelProjector />
      <hemisphereLight args={[look.light, '#e8d9c4', 1.15]} />
      <directionalLight
        position={[5, 12, 7]}
        intensity={1.25}
        color={look.light}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-far={50}
        shadow-bias={-0.0004}
      />
      <Room w={W} h={H} season={season} palette={palette} />
      {layout.map((p) => {
        const [x, z] = placedCenter(W, H, p)
        return (
          <group key={p.uid} position={[x, 0, z]} rotation={[0, p.rot ? Math.PI / 2 : 0, 0]}>
            <FurnitureMesh kind={furnitureById[p.defId].kind} palette={palette} />
          </group>
        )
      })}
      {/* 대표와 직원 */}
      <Character look={FOUNDER_LOOKS[0].look} position={at(5.9, 5.8)} facing={0.25} />
      <Character look={fox.look} mood="happy" position={at(1.7, 4.15)} facing={0.3}>
        <Bubble>오늘 원두 향이 좋네요!</Bubble>
      </Character>
      <Character look={rabbit.look} position={at(3.4, 1.3)} facing={1.0} walking />
      <Character look={bear.look} mood="tired" position={seat('l', 0, 0.08)} seatY={0.42} facing={0.35} />
      <Character robot position={at(9.3, 3.95)} facing={-0.4} />
      {/* 손님 */}
      <Character look={FOUNDER_LOOKS[1].look} position={seat('f', 0.36, 0.06)} seatY={0.47} facing={-0.7} />
      <Character look={FOUNDER_LOOKS[3].look} mood="happy" position={seat('h', -0.42, 0.08)} seatY={0.42}>
        <Bubble y={1.7}>여기 분위기 좋다!</Bubble>
      </Character>
      <Character look={FOUNDER_LOOKS[4].look} position={seat('i', 0.32, -0.36)} seatY={0.47} />
      <Character look={FOUNDER_LOOKS[5].look} mood="happy" position={seat('p', -0.32, -0.36)} seatY={0.47} facing={0.3} />
      <Character look={CUSTOMERS[0]} position={seat('n', -0.36, 0.06)} seatY={0.47} facing={0.7} />
      <Character look={CUSTOMERS[1]} position={seat('t', 0.42, 0.08)} seatY={0.42} />
      {/* 찾아온 투자자 */}
      <Character look={CUSTOMERS[2]} position={at(7.3, 6.2)} facing={-0.5}>
        <Marker>💼</Marker>
      </Character>
      {/* 문: 마을로 나가는 곳 */}
      <Label position={[door[0], 0.55, door[2] + 1.9]}>
        <div className="whitespace-nowrap rounded-full border-2 border-accent-deep bg-accent px-3 py-1 font-display text-[14px] text-white shadow-[0_3px_0_0_var(--color-accent-deep)]">
          🚪 마을로 나가기
        </div>
      </Label>
    </>
  )
}

function TownRig({ focusX }: { focusX: number }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const cur = useRef(focusX)
  useFrame((_, dt) => {
    cur.current += (focusX - cur.current) * Math.min(1, dt * 2.6)
    const pitch = 0.5
    const aspect = size.width / size.height
    const dist = Math.min(40, Math.max(22, 14.5 / (TAN * aspect)))
    camera.position.set(cur.current, 1.2 + dist * Math.sin(pitch), -1.5 + dist * Math.cos(pitch))
    camera.lookAt(cur.current, 1.2, -1.5)
  })
  return null
}

function TownScene({ palette, season, focusX }: { palette: Palette; season: Season; focusX: number }) {
  const look = SEASON_LOOK[season]
  return (
    <>
      <color attach="background" args={[look.skyLow]} />
      <fog attach="fog" args={[look.skyLow, 46, 108]} />
      <TownRig focusX={focusX} />
      <LabelProjector />
      <hemisphereLight args={[look.light, '#e8d9c4', 1.15]} />
      <directionalLight
        position={[14, 26, 18]}
        intensity={1.25}
        color={look.light}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-48}
        shadow-camera-right={48}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-far={110}
        shadow-bias={-0.0006}
      />
      <Town season={season} palette={palette} founder={FOUNDER_LOOKS[0].look} />
    </>
  )
}

// ── 캐릭터 모음(3D) ─────────────────────────────────────────────────────
const COLS = 6;
const GAP_X = 1.3;
const GAP_Y = 1.8;

function LineupRig({ rows }: { rows: number }) {
  const camera = useThree((s) => s.camera) as OrthographicCamera;
  const size = useThree((s) => s.size);
  useEffect(() => {
    camera.position.set(0, 2.2, 10);
    camera.lookAt(0, 0.35, 0);
    camera.zoom = Math.min(
      size.width / (COLS * GAP_X + 0.3),
      size.height / (GAP_Y * rows + 0.5),
    );
    camera.updateProjectionMatrix();
  }, [camera, size, rows]);
  return null;
}

/** 좌우로 천천히 돌려 입체감을 보여 줍니다. */
function Sway({ children, offset }: { children: ReactNode; offset: number }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current)
      ref.current.rotation.y =
        Math.sin(clock.elapsedTime * 0.9 + offset) * 0.75;
  });
  return <group ref={ref}>{children}</group>;
}

interface Entry {
  name: string;
  look?: AvatarLook;
  mood?: Mood;
  walking?: boolean;
  robot?: boolean;
  doing?: Doing;
  /** 내려놓기처럼 한 번 하고 끝나는 동작은 잠깐 쉬었다가 되풀이합니다. */
  repeat?: boolean;
  seated?: boolean;
}

/** 한 번 하고 끝나는 동작을 2.4초마다 다시 보여 줍니다. */
function Repeating({ entry }: { entry: Entry }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setOn((v) => !v), 2400);
    return () => clearInterval(id);
  }, []);
  return <Character look={entry.look} doing={on ? entry.doing : "carry"} />;
}

/** cast: 캐릭터 모음 · moves: 동작 모음 · crowd: 손님 모음(무작위로 뽑은 손님 24명) */
type LineupKind = "cast" | "moves" | "crowd";

function LineupScene({ kind, seed = 1 }: { kind: LineupKind; seed?: number }) {
  const fox = EMPLOYEES.find((e) => e.id === "fox-latte")!;
  const owl: AvatarLook = {
    animal: "owl",
    fur: "#b9a48c",
    accent: "#f6ead9",
    outfit: "#5b6b8c",
  };
  const all: Entry[][] = [
    FOUNDER_LOOKS.map((f) => ({ name: "대표 · " + f.name, look: f.look })),
    EMPLOYEES.map((e) => ({ name: e.name + " · " + e.role, look: e.look })),
    [
      { name: "걷기", look: FOUNDER_LOOKS[3].look, walking: true },
      { name: "쟁반 나르기", look: fox.look, walking: true, doing: "carry" },
      { name: "내려놓기", look: fox.look, doing: "serve", repeat: true },
      { name: "만들기", look: EMPLOYEES[0].look, doing: "work" },
      { name: "선반에서 꺼내기", look: EMPLOYEES[1].look, doing: "reach" },
      { name: "테이블 닦기", look: EMPLOYEES[2].look, doing: "wipe" },
    ],
    [
      { name: "대걸레질", look: EMPLOYEES[3].look, doing: "mop" },
      { name: "인사", look: fox.look, mood: "happy", doing: "wave" },
      { name: "앉아서 마시기", look: owl, seated: true },
      { name: "기쁨", look: fox.look, mood: "happy" },
      { name: "지침", look: fox.look, mood: "tired" },
      { name: "서빙 로봇", robot: true, walking: true, doing: "carry" },
    ],
    [
      { name: "전화 받기", look: FOUNDER_LOOKS[0].look, doing: "phone" },
      { name: "휴대폰 보기", look: FOUNDER_LOOKS[1].look, doing: "text" },
      { name: "사과하기", look: FOUNDER_LOOKS[2].look, doing: "bow", repeat: true },
      { name: "걸으며 통화", look: FOUNDER_LOOKS[3].look, walking: true, doing: "phone" },
    ],
  ];
  // 손님 모음: 한 줄에 여섯 명씩 네 줄. 이름표 없이 모습만 보여 줍니다.
  const crowd: Entry[][] = [];
  if (kind === "crowd") {
    const looks = customerLooks(seed * 7919 + 13, COLS * 4);
    for (let r = 0; r < 4; r++)
      crowd.push(looks.slice(r * COLS, (r + 1) * COLS).map((look) => ({ name: "", look })));
  }
  const rows = kind === "crowd" ? crowd : kind === "cast" ? all.slice(0, 2) : all.slice(2);
  const mid = (rows.length - 1) / 2;
  return (
    <>
      <LineupRig rows={rows.length} />
      <LabelProjector layer="lineup" />
      <hemisphereLight args={["#fff6e8", "#e8d9c4", 1.2]} />
      <directionalLight position={[4, 8, 6]} intensity={1.2} />
      {rows.map((row, r) =>
        row.map((c, i) => (
          <group
            key={r + "-" + i}
            position={[(i - (row.length - 1) / 2) * GAP_X, (mid - r) * GAP_Y, 0]}
          >
            <mesh position={[0, -0.04, 0]}>
              <cylinderGeometry args={[0.46, 0.5, 0.08, 28]} />
              <meshToonMaterial color="#f3dfbd" />
            </mesh>
            <Sway offset={i * 0.7 + r}>
              {c.seated && (
                <mesh position={[0, 0.27, 0]}>
                  <cylinderGeometry args={[0.2, 0.17, 0.54, 16]} />
                  <meshToonMaterial color="#d9a679" />
                </mesh>
              )}
              {c.repeat ? (
                <Repeating entry={c} />
              ) : (
                <Character
                  look={c.look}
                  mood={c.mood}
                  walking={c.walking}
                  robot={c.robot}
                  doing={c.doing}
                  seatY={c.seated ? 0.47 : undefined}
                />
              )}
            </Sway>
            {c.name && (
              <Label layer="lineup" position={[0, -0.5, 0]}>
                <div className="whitespace-nowrap rounded-full bg-cream px-2.5 py-1 font-display text-[13px] text-ink">
                  {c.name}
                </div>
              </Label>
            )}
          </group>
        )),
      )}
    </>
  );
}

function Lineup({ kind, onClose }: { kind: LineupKind; onClose: () => void }) {
  const [seed, setSeed] = useState(1);
  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-ink/30 p-4"
      onClick={onClose}
    >
      <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <Panel className="pop-in p-5">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-display text-2xl">
              {kind === "crowd" ? "손님 모음" : kind === "cast" ? "캐릭터 모음" : "동작 모음"}
            </h2>
            <div className="flex gap-2">
              {kind === "crowd" && (
                <Btn size="sm" tone="leaf" onClick={() => setSeed((v) => v + 1)}>
                  다시 뽑기
                </Btn>
              )}
              <Btn size="sm" onClick={onClose}>
                닫기
              </Btn>
            </div>
          </div>
          {kind !== "crowd" && (
            <p className="text-xs text-ink-soft">
              전부 3D 모델이에요. 그림 파일 없이 도형으로만 만들었고, 색과 옷은
              자유롭게 바꿀 수 있어요.
            </p>
          )}
          <div className="relative mt-2 h-[min(600px,70vh)]">
            <Canvas
              orthographic
              flat
              dpr={[1, 1.75]}
              camera={{ near: 0.1, far: 50 }}
            >
              <LineupScene kind={kind} seed={seed} />
            </Canvas>
            <LabelLayer layer="lineup" />
          </div>
        </Panel>
      </div>
    </div>
  );
}

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
const pick = 'flex-1 cursor-pointer rounded-xl border-2 py-1.5 font-display text-sm '
const on = (active: boolean) => (active ? 'border-ink bg-cream' : 'border-line bg-paper')

export default function DesignDemo() {
  const [paletteId, setPaletteId] = useState('cream')
  const [season, setSeason] = useState<Season>('spring')
  const [map, setMap] = useState<MapId>('shop')
  /** 이동 중인 목적지(가림막에 표시). 이동이 끝나면 null */
  const [fade, setFade] = useState<MapId | null>(null)
  const [dest, setDest] = useState<MapId>('town')
  const [level, setLevel] = useState(0)
  const [spotIdx, setSpotIdx] = useState(TOWN_SPOTS.findIndex((s) => s.id === 'shop'))
  // 주소 끝이 #moves면 동작 모음, #crowd면 손님 모음부터 엽니다.
  const [lineup, setLineup] = useState<LineupKind | null>(() =>
    window.location.hash === '#moves' ? 'moves' : window.location.hash === '#crowd' ? 'crowd' : null,
  )
  // 화면이 작으면(미리보기 창 등) 장면을 가리지 않도록 패널을 접어 둡니다.
  const [roomy] = useState(() => window.innerHeight >= 700)
  const [card, setCard] = useState(roomy)
  const [open, setOpen] = useState(roomy)
  const palette = PALETTES.find((p) => p.id === paletteId)!
  const spot = TOWN_SPOTS[spotIdx]
  const lv = LEVELS[level]
  const vars = {
    '--accent': palette.accent,
    '--accent-deep': `color-mix(in srgb, ${palette.accent} 78%, #5b4636)`,
  } as CSSProperties

  /** 문을 지나 다른 맵으로(화면이 잠깐 가려졌다가 열립니다) */
  const go = (next: MapId) => {
    if (next === map || fade) return
    setFade(next)
    setDest(next)
    window.setTimeout(() => {
      setMap(next)
      window.setTimeout(() => setFade(null), 140)
    }, 260)
  }
  const step = (d: number) => setSpotIdx((i) => (i + d + TOWN_SPOTS.length) % TOWN_SPOTS.length)

  return (
    <div className="relative h-full w-full overflow-hidden" style={vars}>
      <Canvas shadows flat dpr={[1, 1.75]} camera={{ fov: FOV, near: 0.1, far: 220 }}>
        {map === 'shop' ? (
          <ShopScene palette={palette} season={season} level={level} />
        ) : (
          <TownScene palette={palette} season={season} focusX={spot.x} />
        )}
      </Canvas>
      <LabelLayer />

      {/* 맵 전환 가림막 */}
      <div
        className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-paper transition-opacity duration-300"
        style={{ opacity: fade ? 1 : 0 }}
      >
        <span className="font-display text-2xl text-ink-soft">{dest === 'town' ? '🚪 마을로 나가는 중…' : '🚪 가게로 들어가는 중…'}</span>
      </div>

      {/* 상단 HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start gap-2 p-3">
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-accent-deep bg-accent px-3.5 py-2 text-white shadow-[0_4px_0_0_var(--color-accent-deep)]">
          <span className="font-display text-lg leading-none">1년차 3월</span>
          <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs font-bold">{SEASON_NAME[season]} · 1/60</span>
        </div>
        <Stat icon="💰" label="현금" value="3,000만" />
        <Stat icon="🛫" label="런웨이" value="12개월" />
        <Stat icon="💛" label="신뢰도" value="55" />
        <Stat icon="🏢" label="기업가치" value="3,000만" />
        <div className="pointer-events-auto ml-auto">
          <EnergyBar energy={70} max={100} />
        </div>
      </div>

      {/* 지금 있는 곳 */}
      <div className="pointer-events-none absolute left-3 top-[4.6rem]">
        <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-paper/95 px-3 py-1 font-display text-sm shadow-[0_3px_0_0_rgba(91,70,54,0.12)]">
          <span>📍</span>
          {map === 'shop' ? (
            <>
              <span>매장 안 · {lv.name}</span>
              <span className="text-xs text-ink-soft">
                {lv.w}×{lv.h}칸
              </span>
            </>
          ) : (
            <>
              <span>마을 큰길 · {spot.name} 앞</span>
              <span className="text-xs text-ink-soft">장소 {TOWN_SPOTS.length}곳</span>
            </>
          )}
        </div>
      </div>

      {/* 오른쪽 메뉴 */}
      <div className="absolute bottom-20 right-3 top-24 flex flex-col flex-wrap-reverse content-start gap-2.5">
        <DockBtn icon={map === 'shop' ? '🗺️' : '☕'} label={map === 'shop' ? '마을' : '가게'} onClick={() => go(map === 'shop' ? 'town' : 'shop')} />
        <DockBtn icon="🪑" label="배치" />
        <DockBtn icon="🛒" label="상점" />
        <DockBtn icon="📦" label="발주" />
        <DockBtn icon="📋" label="메뉴" />
        <DockBtn icon="📊" label="재무" />
        <DockBtn icon="🏅" label="뱃지" badge={2} />
      </div>

      {/* 상호작용 안내 */}
      <div className={'pointer-events-none absolute inset-x-0 flex justify-center ' + (open ? 'bottom-5' : 'bottom-[4.2rem]')}>
        <div className="flex items-center gap-2.5 rounded-full border-2 border-line bg-paper/95 py-2 pl-2 pr-4 shadow-[0_4px_0_0_rgba(91,70,54,0.14)]">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink font-display text-white">E</span>
          <span className="font-display text-base">{map === 'shop' ? '라떼에게 커피 건네기' : spot.action}</span>
          {map === 'shop' || ['bank', 'market', 'plaza'].includes(spot.kind) ? (
            <Chip tone="accent">행동력 15</Chip>
          ) : spot.locked ? (
            <Chip>준비 중</Chip>
          ) : null}
        </div>
      </div>

      {/* 결산 카드 예시 */}
      {card && map === 'shop' && (
        <Panel className="pop-in absolute bottom-4 right-3 w-[300px] p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg">3월 결산</h3>
            <Chip tone="leaf">흑자</Chip>
          </div>
          <div className="mt-2 space-y-1 text-sm">
            {[
              ['매출', '+512만'],
              ['재료비', '-96만'],
              ['월세', '-120만'],
              ['월급', '-230만'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span className="text-ink-soft underline decoration-dotted underline-offset-4">{k}</span>
                <span className="font-display">{v}</span>
              </div>
            ))}
            <div className="mt-1 flex justify-between border-t-2 border-dashed border-line pt-2">
              <span className="font-bold">순이익</span>
              <span className="font-display text-lg text-leaf-deep">+66만</span>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Btn tone="primary" className="flex-1">
              다음 달로
            </Btn>
            <Btn onClick={() => setCard(false)}>닫기</Btn>
          </div>
        </Panel>
      )}

      {/* 데모 조작 패널 */}
      {!open && (
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-2xl border-2 border-line bg-paper/95 p-1.5 shadow-[0_4px_0_0_rgba(91,70,54,0.14)]">
          <Btn size="sm" tone={map === 'shop' ? 'primary' : 'soft'} onClick={() => go('shop')}>
            ☕ 매장 안
          </Btn>
          <Btn size="sm" tone={map === 'town' ? 'primary' : 'soft'} onClick={() => go('town')}>
            🗺️ 마을
          </Btn>
          {map === 'town' ? (
            <>
              <Btn size="sm" onClick={() => step(-1)}>
                ◀
              </Btn>
              <span className="min-w-24 text-center font-display text-sm">
                {spot.emoji} {spot.name}
              </span>
              <Btn size="sm" onClick={() => step(1)}>
                ▶
              </Btn>
            </>
          ) : (
            LEVELS.map((l, i) => (
              <Btn key={l.name} size="sm" tone={i === level ? 'leaf' : 'soft'} onClick={() => setLevel(i)}>
                {i + 1}단계
              </Btn>
            ))
          )}
          <Btn size="sm" onClick={() => setOpen(true)}>
            ⚙️ 색·계절
          </Btn>
        </div>
      )}
      <Panel className={'absolute bottom-4 left-3 w-[310px] p-4 ' + (open ? '' : 'hidden')}>
        <div className="flex items-center justify-between">
          <div className="font-display text-lg">디자인 데모</div>
          <Btn size="sm" onClick={() => setOpen(false)}>
            접기
          </Btn>
        </div>
        <div className="mt-2 text-[11px] font-bold text-ink-soft">맵 (문으로 오가요)</div>
        <div className="mt-1 flex gap-1.5">
          <button type="button" onClick={() => go('shop')} className={pick + on(map === 'shop')}>
            ☕ 매장 안
          </button>
          <button type="button" onClick={() => go('town')} className={pick + on(map === 'town')}>
            🗺️ 마을
          </button>
        </div>
        {map === 'shop' ? (
          <>
            <div className="mt-3 text-[11px] font-bold text-ink-soft">매장 크기 (확장 단계)</div>
            <div className="mt-1 flex gap-1.5">
              {LEVELS.map((l, i) => (
                <button key={l.name} type="button" onClick={() => setLevel(i)} className={pick + 'leading-tight ' + on(i === level)}>
                  {i + 1}단계
                  <span className="block text-[11px] text-ink-soft">
                    {l.w}×{l.h}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="mt-3 text-[11px] font-bold text-ink-soft">마을 둘러보기</div>
            <div className="mt-1 flex items-center gap-1.5">
              <Btn size="sm" onClick={() => step(-1)}>
                ◀
              </Btn>
              <div className="flex-1 rounded-xl border-2 border-line bg-paper py-1.5 text-center font-display text-sm">
                {spot.emoji} {spot.name}
                <span className="ml-1 text-[11px] text-ink-soft">
                  {spotIdx + 1}/{TOWN_SPOTS.length}
                </span>
              </div>
              <Btn size="sm" onClick={() => step(1)}>
                ▶
              </Btn>
            </div>
          </>
        )}
        <div className="mt-3 text-[11px] font-bold text-ink-soft">색 조합</div>
        <div className="mt-1 flex gap-1.5">
          {PALETTES.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPaletteId(p.id)}
              className={`flex-1 cursor-pointer rounded-xl border-2 px-1 py-1.5 font-display text-xs ${on(p.id === paletteId)}`}
            >
              <span className="mb-1 flex justify-center gap-0.5">
                {[p.wall, p.fabric, p.accent, p.leaf].map((c) => (
                  <span key={c} className="h-3 w-3 rounded-full border border-black/10" style={{ background: c }} />
                ))}
              </span>
              {['A', 'B', 'C'][i]} {p.name}
            </button>
          ))}
        </div>
        <div className="mt-3 text-[11px] font-bold text-ink-soft">계절</div>
        <div className="mt-1 flex gap-1.5">
          {SEASONS.map((s) => (
            <button key={s} type="button" onClick={() => setSeason(s)} className={pick + on(s === season)}>
              {SEASON_NAME[s]}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <Btn size="sm" tone="leaf" onClick={() => setLineup('cast')}>
            캐릭터 모음
          </Btn>
          <Btn size="sm" tone="leaf" onClick={() => setLineup('moves')}>
            동작 모음
          </Btn>
          {map === 'shop' && (
            <Btn size="sm" onClick={() => setCard((v) => !v)}>
              결산 카드
            </Btn>
          )}
        </div>
      </Panel>

      {lineup && <Lineup kind={lineup} onClose={() => setLineup(null)} />}
    </div>
  )
}
