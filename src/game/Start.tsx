// 시작 화면: 제목 → 업종 → 난이도 → 대표·가게 이름. 뒤에는 마을이 천천히 흘러갑니다.
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Group, OrthographicCamera } from 'three'
import { Btn, Chip, cx, Panel } from '../components/kit'
import { DIFFICULTIES, INDUSTRIES } from '../data'
import { FOUNDER_LOOKS } from '../engine/art/animals'
import { paletteById, SEASON_LOOK } from '../engine/art/palette'
import { Character } from '../engine/scene/Character'
import { Town } from '../engine/scene/Town'
import { calendar, difficultyOf } from '../engine/sim/economy'
import type { AvatarLook } from '../engine/types'
import { won } from './fmt'
import { themeVars } from './Game'
import { useGame } from './store'
import { FOV, TAN } from './walk'

const palette = paletteById('cream')

// ───────── 배경: 마을을 천천히 훑는 카메라 ─────────

function Drift() {
  useFrame(({ camera, size, clock }) => {
    const x = Math.sin(clock.elapsedTime * 0.07) * 24
    const pitch = 0.42
    const dist = Math.min(40, Math.max(22, 14.5 / (TAN * (size.width / size.height))))
    camera.position.set(x, 1.2 + dist * Math.sin(pitch), -1.5 + dist * Math.cos(pitch))
    camera.lookAt(x, 2.2, -1.5)
  })
  return null
}

function Backdrop() {
  const look = SEASON_LOOK.spring
  return (
    <Canvas shadows flat dpr={[1, 1.5]} camera={{ fov: FOV, near: 0.1, far: 220 }}>
      <color attach="background" args={[look.skyLow]} />
      <fog attach="fog" args={[look.skyLow, 46, 108]} />
      <Drift />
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
      <Town season="spring" palette={palette} />
    </Canvas>
  )
}

// ───────── 대표 미리 보기 ─────────

function PreviewRig() {
  const camera = useThree((s) => s.camera) as OrthographicCamera
  const size = useThree((s) => s.size)
  useEffect(() => {
    camera.position.set(0, 2.2, 10)
    camera.lookAt(0, 0.62, 0)
    camera.zoom = Math.min(size.width / 1.5, size.height / 1.75)
    camera.updateProjectionMatrix()
  }, [camera, size])
  return null
}

function Sway({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.9) * 0.75
  })
  return <group ref={ref}>{children}</group>
}

function FounderPreview({ look }: { look: AvatarLook }) {
  return (
    <Canvas orthographic flat dpr={[1, 1.75]} camera={{ near: 0.1, far: 50 }}>
      <PreviewRig />
      <hemisphereLight args={['#fff6e8', '#e8d9c4', 1.2]} />
      <directionalLight position={[4, 8, 6]} intensity={1.2} />
      <Sway>
        <Character look={look} mood="happy" walking />
      </Sway>
    </Canvas>
  )
}

// ───────── 화면 ─────────

type Step = 'title' | 'industry' | 'difficulty' | 'founder'

function Steps({ step }: { step: Step }) {
  const all: [Step, string][] = [
    ['industry', '업종'],
    ['difficulty', '난이도'],
    ['founder', '대표'],
  ]
  const at = all.findIndex(([id]) => id === step)
  return (
    <div className="mb-3 flex items-center gap-1.5 text-xs font-bold">
      {all.map(([id, name], i) => (
        <span key={id} className={cx('rounded-full px-2.5 py-0.5', i === at ? 'bg-accent text-white' : i < at ? 'bg-leaf/30 text-leaf-deep' : 'bg-cream text-ink-soft')}>
          {i + 1}. {name}
        </span>
      ))}
    </div>
  )
}

export function Start() {
  const saved = useGame((s) => s.saved)
  const startNew = useGame((s) => s.startNew)
  const continueSaved = useGame((s) => s.continueSaved)
  const [step, setStep] = useState<Step>('title')
  const [industryId, setIndustryId] = useState('cafe')
  const [difficultyId, setDifficultyId] = useState('easy')
  const [lookIdx, setLookIdx] = useState(0)
  const [companyName, setCompanyName] = useState('처음 카페')
  const [pitchLine, setPitchLine] = useState('동네에서 가장 따뜻한 한 잔')
  const [sure, setSure] = useState(false)

  const begin = () =>
    startNew({
      companyName: companyName.trim() || '처음 카페',
      pitchLine: pitchLine.trim() || '동네에서 가장 따뜻한 한 잔',
      founder: FOUNDER_LOOKS[lookIdx].look,
      industryId,
      difficultyId,
      seed: (Date.now() % 2147483646) + 1,
    })

  return (
    <div className="relative h-full w-full overflow-hidden" style={themeVars}>
      <Backdrop />
      <div className="absolute inset-0 bg-gradient-to-b from-paper/10 via-paper/0 to-paper/50" />

      {step === 'title' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 p-4">
          <div className="pop-in text-center">
            <div className="mx-auto mb-2 inline-block rounded-full border-2 border-line bg-paper/90 px-3 py-0.5 text-xs font-bold text-ink-soft">
              ☕ 60개월 스타트업 경영 시뮬레이션
            </div>
            <h1
              className="font-display text-6xl leading-none text-white sm:text-8xl"
              style={{ textShadow: '0 5px 0 var(--color-accent-deep), 0 10px 22px rgba(91,70,54,0.35)', WebkitTextStroke: '2px var(--color-accent-deep)', paintOrder: 'stroke fill' }}
            >
              사장은 처음이라
            </h1>
            <p className="mx-auto mt-4 inline-block rounded-full bg-paper/90 px-4 py-1 text-sm font-semibold">
              작은 카페를 열고, 사람과 AI의 황금비율을 찾아 5년을 버텨 보세요.
            </p>
          </div>
          <Panel className="pop-in flex w-full max-w-sm flex-col gap-2 p-4">
            {saved && (
              <Btn tone="primary" size="lg" onClick={continueSaved}>
                ▶ 이어하기
                <span className="ml-2 text-xs font-normal opacity-90">
                  {saved.g.companyName} · {calendar(saved.g.turn).label} · {difficultyOf(saved.g).name}
                </span>
              </Btn>
            )}
            {saved && sure ? (
              <div className="rounded-xl bg-cream p-2 text-center text-sm">
                지금 저장된 가게는 사라져요. 새로 시작할까요?
                <div className="mt-1.5 flex justify-center gap-2">
                  <Btn size="sm" tone="primary" onClick={() => setStep('industry')}>
                    네, 새로 시작
                  </Btn>
                  <Btn size="sm" tone="ghost" onClick={() => setSure(false)}>
                    아니요
                  </Btn>
                </div>
              </div>
            ) : (
              <Btn tone={saved ? 'soft' : 'primary'} size="lg" onClick={() => (saved ? setSure(true) : setStep('industry'))}>
                ✨ 새로 시작하기
              </Btn>
            )}
            <div className="text-center text-[11px] text-ink-soft">진행 상황은 이 기기에 자동으로 저장돼요 · 설치·로그인 없음</div>
          </Panel>
        </div>
      )}

      {step !== 'title' && (
        <div className="absolute inset-0 flex items-center justify-center p-3">
          <Panel className="pop-in soft-scroll max-h-full w-full max-w-3xl overflow-y-auto p-5">
            <Steps step={step} />

            {step === 'industry' && (
              <>
                <h2 className="font-display text-2xl">어떤 가게를 열까요?</h2>
                <p className="text-sm text-ink-soft">지금은 카페부터 깊게 만들었어요. 다른 업종은 차례로 열려요.</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {INDUSTRIES.map((ind) => (
                    <button
                      key={ind.id}
                      type="button"
                      disabled={ind.locked}
                      onClick={() => setIndustryId(ind.id)}
                      className={cx(
                        'rounded-2xl border-2 p-3 text-left',
                        ind.locked ? 'cursor-not-allowed border-line bg-cream/50 opacity-60' : 'cursor-pointer',
                        !ind.locked && (industryId === ind.id ? 'border-accent-deep bg-accent/15' : 'border-line bg-paper'),
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-3xl">{ind.emoji}</span>
                        <span className="font-display text-lg">{ind.name}</span>
                        {ind.locked && <Chip>🔒 준비 중</Chip>}
                      </div>
                      <div className="mt-1 text-xs font-bold text-ink-soft">{ind.concept}</div>
                      <div className="text-xs text-ink-soft">{ind.desc}</div>
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex justify-between">
                  <Btn tone="ghost" onClick={() => setStep('title')}>
                    ← 처음으로
                  </Btn>
                  <Btn tone="primary" onClick={() => setStep('difficulty')}>
                    다음 →
                  </Btn>
                </div>
              </>
            )}

            {step === 'difficulty' && (
              <>
                <h2 className="font-display text-2xl">얼마나 어렵게 할까요?</h2>
                <p className="text-sm text-ink-soft">처음이라면 초급을 추천해요. 어려울수록 성적표 점수가 더 붙어요.</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {DIFFICULTIES.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficultyId(d.id)}
                      className={cx(
                        'cursor-pointer rounded-2xl border-2 p-3 text-left',
                        difficultyId === d.id ? 'border-accent-deep bg-accent/15' : 'border-line bg-paper',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-3xl">{d.emoji}</span>
                        <span className="font-display text-lg">{d.name}</span>
                        <span className="text-xs font-bold text-ink-soft">{d.concept}</span>
                      </div>
                      <div className="mt-1 text-xs text-ink-soft">{d.desc}</div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <Chip tone="accent">시작 자금 {won(d.startCash)}</Chip>
                        <Chip>긴급 구제 {d.rescueLimit === null ? '무제한' : `${d.rescueLimit}번`}</Chip>
                        <Chip>대출 이자 월 {(d.loanRate * 100).toFixed(1)}%</Chip>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex justify-between">
                  <Btn tone="ghost" onClick={() => setStep('industry')}>
                    ← 이전
                  </Btn>
                  <Btn tone="primary" onClick={() => setStep('founder')}>
                    다음 →
                  </Btn>
                </div>
              </>
            )}

            {step === 'founder' && (
              <>
                <h2 className="font-display text-2xl">대표님을 소개해 주세요</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-[220px_1fr]">
                  <div className="h-56 rounded-2xl border-2 border-line bg-cream">
                    <FounderPreview look={FOUNDER_LOOKS[lookIdx].look} />
                  </div>
                  <div>
                    <div className="mb-1 text-[11px] font-bold text-ink-soft">대표 캐릭터</div>
                    <div className="flex flex-wrap gap-1.5">
                      {FOUNDER_LOOKS.map((f, i) => (
                        <button
                          key={f.name}
                          type="button"
                          onClick={() => setLookIdx(i)}
                          className={cx(
                            'flex cursor-pointer items-center gap-1.5 rounded-full border-2 px-3 py-1 font-display text-sm',
                            lookIdx === i ? 'border-accent-deep bg-accent text-white' : 'border-line bg-paper',
                          )}
                        >
                          <span className="h-3 w-3 rounded-full border border-black/10" style={{ background: f.look.fur }} />
                          {f.name}
                        </button>
                      ))}
                    </div>
                    <label className="mt-3 block">
                      <span className="mb-1 block text-[11px] font-bold text-ink-soft">가게 이름 (간판에 걸려요)</span>
                      <input
                        value={companyName}
                        maxLength={12}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full rounded-xl border-2 border-line bg-paper px-3 py-2 font-display text-lg outline-none focus:border-accent-deep"
                      />
                    </label>
                    <label className="mt-2 block">
                      <span className="mb-1 block text-[11px] font-bold text-ink-soft">한 줄 소개 (투자자에게 보여 줄 말)</span>
                      <input
                        value={pitchLine}
                        maxLength={30}
                        onChange={(e) => setPitchLine(e.target.value)}
                        className="w-full rounded-xl border-2 border-line bg-paper px-3 py-2 text-sm outline-none focus:border-accent-deep"
                      />
                    </label>
                    <div className="mt-2 text-[11px] text-ink-soft">실제 이름이나 학교·반 정보는 쓰지 않아도 돼요.</div>
                  </div>
                </div>
                <div className="mt-4 flex justify-between">
                  <Btn tone="ghost" onClick={() => setStep('difficulty')}>
                    ← 이전
                  </Btn>
                  <Btn tone="primary" size="lg" onClick={begin}>
                    ☕ 가게 문 열기
                  </Btn>
                </div>
              </>
            )}
          </Panel>
        </div>
      )}

      <a href="#design" className="absolute bottom-2 right-3 text-[11px] text-ink-soft underline decoration-dotted">
        디자인 데모 보기
      </a>
    </div>
  )
}
