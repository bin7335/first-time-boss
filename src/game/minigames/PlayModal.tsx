// 미니게임 창: 안내(규칙·보상) → 게임 → 결과. 게임이 끝나는 순간에만 실제 행동(행동력·돈)이 일어납니다.
// 그래서 도중에 그만두면 아무것도 쓰지 않고, 건너뛰면 예전처럼 기본 효과만 납니다.
import { useCallback, useState } from 'react'
import { Btn, Chip, cx } from '../../components/kit'
import { employeeById } from '../../data'
import type { Doing } from '../../engine/scene/Character'
import { careStaff, developMenu, helpServing, interviewApplicant, promote, tidyStorage } from '../../engine/sim/actions'
import { ENERGY_COST, PROMO_COST } from '../../engine/sim/energy'
import { GRADES, GRADE_LABEL, gradeOf, rewardText, type PlayKind } from '../../engine/sim/play'
import type { GameState, Grade } from '../../engine/types'
import { josa } from '../fmt'
import { sfx } from '../sfx'
import { useGame } from '../store'
import { Box, Head, Sheet } from '../ui'
import { BrewTiming } from './BrewTiming'
import { CardFlip } from './CardFlip'
import { Interview } from './Interview'
import { Quiz } from './Quiz'
import { RecipeMemory } from './RecipeMemory'
import { ServeRush } from './ServeRush'
import { ShisenMatch } from './ShisenMatch'
import { ANIMAL_EMOJI, pickOne, type DoneExtra } from './util'

type Variant = 'serve' | 'memory' | 'brew' | 'quiz' | 'cards' | 'interview' | 'shisen'

const INFO: Record<Variant, { icon: string; title: string; how: string }> = {
  serve: {
    icon: '🍽️',
    title: '주문 맞추기',
    how: '손님이 말한 메뉴를 시간 안에 눌러서 쟁반에 담아요. 손님은 모두 6명! 다른 메뉴를 담으면 그 손님은 실패예요.',
  },
  memory: {
    icon: '🧪',
    title: '레시피 순서 외우기',
    how: '재료가 하나씩 나와요. 순서를 잘 보고 같은 순서로 눌러요. 3번 도전하고, 갈수록 재료가 늘어요.',
  },
  brew: {
    icon: '☕',
    title: '추출 타이밍 맞추기',
    how: '바늘이 좌우로 움직여요. 초록 칸에 왔을 때 [멈춰!]를 눌러요. 3번 도전하고, 갈수록 빨라져요.',
  },
  quiz: {
    icon: '📣',
    title: '전단지 문구 퀴즈',
    how: '똑똑한 사장님의 전단지는 더 잘 읽혀요! 경영 퀴즈 3문제를 풀어요. 틀려도 풀이를 보면서 배울 수 있어요.',
  },
  cards: {
    icon: '🃏',
    title: '간식 짝 맞추기',
    how: '커피와 함께 건넬 간식을 골라요. 카드 12장 속에 같은 간식이 2장씩 숨어 있어요. 처음 4초 동안 모두 보여 줄 테니 잘 기억해 두세요. 두 장씩 뒤집어 짝을 모두 찾아요. 한 번 본 카드를 또 틀리면 실수예요.',
  },
  shisen: {
    icon: '🧹',
    title: '재료 짝 잇기',
    how: '창고에 뒤섞인 재료를 정리해요. 같은 재료 두 칸을 두 번까지 꺾인 선으로 이을 수 있으면 함께 치워져요. 선은 판 바깥으로 돌아가도 돼요. 120초 안에 60칸을 모두 치워 보세요! 길이 막힌 짝을 누르면 2초가 줄어요.',
  },
  interview: {
    icon: '🎤',
    title: '면접 보기',
    how: '좋은 질문을 2번 고르고, 지원자의 질문에 1번 답해요. 서로를 존중하는 말을 고를수록 호감이 올라요.',
  },
}

const variantOf = (kind: PlayKind): Variant => {
  switch (kind) {
    case 'serve':
      return 'serve'
    case 'menu':
      return pickOne<Variant>(['memory', 'brew'])
    case 'promo':
      return 'quiz'
    case 'care':
      return 'cards'
    case 'interview':
      return 'interview'
    case 'tidy':
      return 'shisen'
  }
}

/** 행동마다 드는 행동력. 면접은 들지 않아요. */
const COST: Record<PlayKind, number> = {
  serve: ENERGY_COST.serve,
  menu: ENERGY_COST.develop,
  promo: ENERGY_COST.promo,
  care: ENERGY_COST.care,
  tidy: ENERGY_COST.tidy,
  interview: 0,
}

/** 결과를 확인하고 마을로 돌아왔을 때 대표가 보여 주는 동작 시간(ms) */
const AFTER_MOTION_MS = 1500

/** 결과에 어울리는 대표의 동작. '최고'면 손을 흔들고, 아니면 한 일에 맞춰 움직여요. */
const motionAfter = (kind: PlayKind, grade: Grade): Doing | null => {
  if (grade === 'great') return 'wave'
  if (kind === 'serve') return 'serve'
  if (kind === 'menu') return 'work'
  return null
}

/** vid: 면접이면 방문자 id, 커피 건네기면 직원 uid */
export function PlayModal({ kind, vid }: { kind: PlayKind; vid?: string }) {
  const visitor = useGame((s) => (vid ? s.g?.visitors.find((v) => v.id === vid) : undefined))
  const staffName = useGame((s) => {
    const member = kind === 'care' && vid ? s.g?.staff.find((x) => x.uid === vid) : undefined
    return member ? employeeById[member.defId].name : '직원'
  })
  const [variant] = useState(() => variantOf(kind))
  const [stage, setStage] = useState<'intro' | 'game' | 'result'>('intro')
  const [result, setResult] = useState<{ grade: Grade; score: number; max: number; unit?: string; message?: string; resting?: boolean } | null>(null)
  const info = INFO[variant]
  const isInterview = kind === 'interview'

  /** 창을 닫습니다. 면접·커피 건네기는 이야기하던 사람의 창으로 돌아가요. */
  const leave = useCallback(() => {
    const api = useGame.getState()
    if (kind === 'interview' && vid && api.g?.visitors.some((v) => v.id === vid)) api.open({ id: 'visitor', vid })
    else if (kind === 'care' && vid && api.g?.staff.some((s) => s.uid === vid)) api.open({ id: 'staff', uid: vid })
    else if (kind === 'tidy') api.open({ id: 'order' })
    else api.close()
  }, [kind, vid])

  /** 실제 행동을 일으킵니다. grade가 없으면 보너스 없는 기본 효과예요. */
  const commit = useCallback(
    (grade?: Grade) => {
      const rule = (g: GameState) => {
        switch (kind) {
          case 'serve':
            return helpServing(g, grade)
          case 'menu':
            return developMenu(g, grade)
          case 'promo':
            return promote(g, grade)
          case 'care':
            return careStaff(g, vid ?? '', grade)
          case 'tidy':
            return tidyStorage(g, grade)
          case 'interview':
            return interviewApplicant(g, vid ?? '', grade ?? 'poor')
        }
      }
      // 결과 화면이 있으면 거기서 알려 주니, 알림은 건너뛸 때만 띄웁니다.
      return useGame.getState().act(rule, grade !== undefined)
    },
    [kind, vid],
  )

  const onDone = useCallback(
    (score: number, max: number, extra?: DoneExtra) => {
      const grade = extra?.grade ?? gradeOf(score, max)
      const known = useGame.getState().g?.unlockedMenus.length ?? 0
      const res = commit(grade)
      if (!res.ok) {
        leave()
        return
      }
      // 새 메뉴가 나왔는데 메뉴판이 꽉 차서 쉬고 있으면, 결과 화면에서 바로 바꿔 걸 수 있게 알려 줍니다.
      const after = useGame.getState().g
      const fresh = after && after.unlockedMenus.length > known ? after.unlockedMenus[after.unlockedMenus.length - 1] : null
      const resting = !!fresh && !after!.activeMenus.includes(fresh)
      if (res.ok) sfx(grade === 'great' ? 'great' : grade === 'good' ? 'good' : 'open')
      setResult({ grade, score, max, unit: extra?.unit, message: res.message, resting })
      setStage('result')
    },
    [commit, leave],
  )

  const skip = () => {
    if (!isInterview) commit()
    leave()
  }

  /** 결과를 확인하고 창을 닫아요. 다른 창이 열리지 않고 마을로 바로 돌아가면, 대표가 잠깐 동작을 보여 줘요. */
  const confirm = () => {
    leave()
    const api = useGame.getState()
    if (!result || api.modal) return
    const act = motionAfter(kind, result.grade)
    if (!act) return
    api.setPlayerAct(act)
    window.setTimeout(() => {
      // 그사이 다른 동작(전화 받기 등)으로 바뀌었으면 건드리지 않아요.
      const now = useGame.getState()
      if (now.playerAct === act) now.setPlayerAct(null)
    }, AFTER_MOTION_MS)
  }

  const who = { name: visitor?.name ?? '지원자', emoji: visitor ? ANIMAL_EMOJI[visitor.avatar.animal] : '🙂' }

  if (stage === 'intro') {
    return (
      <Sheet
        icon={info.icon}
        title={info.title}
        sub={
          isInterview
            ? `${josa(who.name, '과', '와')} 이야기를 나눠요`
            : kind === 'care'
              ? `${staffName}에게 커피와 함께 줄 간식을 골라요`
              : kind === 'tidy'
                ? '창고 정리 · 월말에 버려질 신선 재료를 살려요'
              : '미니게임 · 결과에 따라 보상이 달라져요'
        }
        onClose={leave}
      >
        <Box>{info.how}</Box>
        <Head>결과별 보상</Head>
        <div className="flex flex-col gap-1.5">
          {GRADES.map((grade) => (
            <div key={grade} className="flex items-center gap-2 rounded-xl bg-cream px-3 py-2 text-sm">
              <span className="w-24 shrink-0 font-display">
                {GRADE_LABEL[grade].emoji} {GRADE_LABEL[grade].name}
              </span>
              <span className={cx('flex-1', grade === 'poor' && 'text-ink-soft')}>{rewardText(kind, grade)}</span>
            </div>
          ))}
        </div>
        <div className="mt-1.5 text-xs text-ink-soft">
          {isInterview
            ? '면접은 행동력이 들지 않아요. 지원자마다 한 번만 볼 수 있어요.'
            : '못해도 손해는 없어요. 도중에 그만두면 행동력도 쓰지 않아요.'}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Btn tone="primary" size="lg" autoFocus onClick={() => setStage('game')}>
            ▶ 시작하기
          </Btn>
          {!isInterview && <Chip tone="accent">행동력 {COST[kind]}</Chip>}
          {kind === 'promo' && <Chip>홍보비 {PROMO_COST}만</Chip>}
          <Btn size="sm" tone="ghost" className="ml-auto" onClick={skip}>
            {isInterview ? '돌아가기' : '건너뛰기 · 보너스 없이 진행'}
          </Btn>
        </div>
      </Sheet>
    )
  }

  if (stage === 'game') {
    return (
      <Sheet icon={info.icon} title={info.title}>
        {variant === 'serve' && <ServeRush onDone={onDone} />}
        {variant === 'memory' && <RecipeMemory onDone={onDone} />}
        {variant === 'brew' && <BrewTiming onDone={onDone} />}
        {variant === 'quiz' && <Quiz onDone={onDone} />}
        {variant === 'cards' && <CardFlip onDone={onDone} />}
        {variant === 'shisen' && <ShisenMatch onDone={onDone} />}
        {variant === 'interview' && <Interview onDone={onDone} who={who} />}
        <div className="mt-2 flex justify-start">
          <Btn size="sm" tone="ghost" onClick={leave}>
            그만두기
          </Btn>
        </div>
      </Sheet>
    )
  }

  if (!result) return null
  const label = GRADE_LABEL[result.grade]
  return (
    <Sheet icon={info.icon} title={`${info.title} · 결과`}>
      <div className="pop-in flex flex-col items-center py-2 text-center">
        <div className="text-6xl leading-none">{label.emoji}</div>
        <div className="mt-2 font-display text-2xl">{label.name}!</div>
        <div className="mt-1 text-sm text-ink-soft">
          {result.unit ? `${result.unit} ${result.score} / ${result.max}` : `${result.score} / ${result.max}점`}
        </div>
      </div>
      <Box>
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-ink-soft">{isInterview ? '채용 조건' : '보상'}</span>
          <span className={cx('font-display text-base', result.grade !== 'poor' && 'text-leaf-deep')}>
            {rewardText(kind, result.grade)}
          </span>
        </div>
        {result.message && <div className="mt-1">{result.message}</div>}
        {isInterview && <div className="mt-1 text-xs text-ink-soft">이 조건은 {josa(who.name, '을', '를')} 채용하면 적용돼요.</div>}
      </Box>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {result.resting && (
          <Btn tone="leaf" size="lg" onClick={() => useGame.getState().open({ id: 'menu' })}>
            📋 메뉴판에서 바꿔 걸기
          </Btn>
        )}
        <Btn tone={result.resting ? 'soft' : 'primary'} size="lg" autoFocus onClick={confirm}>
          확인
        </Btn>
      </div>
    </Sheet>
  )
}
