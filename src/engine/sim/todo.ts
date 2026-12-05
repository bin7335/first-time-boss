// "이번 달 할 일" 목록. 지금 상태를 보고 무엇을 하면 좋을지 차례대로 골라 줍니다.
// 화면과 무관한 순수 함수라서, 할 일을 늘리거나 순서를 바꿀 때는 이 파일만 고치면 됩니다.
import { employeeById, furnitureById, inboxById } from '../../data'
import { IGNORE_PENALTY, senderName } from './inbox'
import { josa } from '../josa'
import type { FurnitureKind, GameState } from '../types'
import { creditLeft, forecastMonth, levelOf, runway } from './economy'
import { canAfford, canStillAct, ENERGY_COST, PROMO_COST } from './energy'

/** 할 일을 하러 가는 곳 */
export type TodoPlace =
  /** 가게 안의 방문자 */
  | { kind: 'visitor'; id: string }
  /** 가게 안의 직원 */
  | { kind: 'staff'; uid: string }
  /** 가게 안의 가구(대표 자리·커피 머신 등) */
  | { kind: 'furniture'; furniture: FurnitureKind }
  /** 마을의 장소 */
  | { kind: 'town'; spot: 'bank' | 'market' | 'plaza' }
  /** 걸어가지 않고 바로 여는 것 */
  | { kind: 'edit' }
  | { kind: 'window'; window: 'ai' | 'menu' }
  /** 업무 알림 카드(메신저)를 바로 펼치기 */
  | { kind: 'inbox'; uid: string }

export interface Todo {
  id: string
  icon: string
  /** 할 일(짧게) */
  title: string
  /** 왜 하면 좋은지, 어디서 하는지 */
  why: string
  /** 드는 행동력 */
  energy?: number
  /** 이미 끝낸 일(이번 달에 해낸 것을 보여 주려고 남깁니다) */
  done?: boolean
  /** 서둘러야 하는 일 */
  urgent?: boolean
  place: TodoPlace
}

/** 컨디션이 이 값 아래면 챙겨 달라고 알려 줍니다. */
const TIRED = 40
/** 런웨이가 이 개월 수 이하면 돈 걱정을 알려 줍니다. */
const LOW_RUNWAY = 3

export function monthTodos(g: GameState): Todo[] {
  if (g.phase !== 'explore') return []
  const list: Todo[] = []
  const has = (kind: FurnitureKind) => g.furniture.some((p) => furnitureById[p.defId].kind === kind)
  const at = (furniture: FurnitureKind): TodoPlace => ({ kind: 'furniture', furniture })
  const lv = levelOf(g)
  const view = forecastMonth(g)
  const canAct = canStillAct(g)

  // 1. 급한 불부터
  if (view.tight === 'blocked') {
    list.push({
      id: 'unblock',
      icon: '🚧',
      title: '막힌 입구 길 열기',
      why: '손님이 문에서 카운터까지 못 가요. 배치에서 가구를 옮겨 길을 터 주세요.',
      urgent: true,
      place: { kind: 'edit' },
    })
  }
  const left = runway(g)
  if (left !== null && left <= LOW_RUNWAY && creditLeft(g) > 0) {
    list.push({
      id: 'bank',
      icon: '🏦',
      title: '은행에서 대출 상담하기',
      why: `${left < 1 ? '이번 달 안에' : `이대로면 약 ${left}개월 뒤`} 현금이 바닥날 수 있어요. 마을 은행에서 미리 빌릴 수 있어요.`,
      urgent: true,
      place: { kind: 'town', spot: 'bank' },
    })
  }
  for (const s of g.staff) {
    if (s.condition >= TIRED) continue
    list.push({
      id: 'care:' + s.uid,
      icon: '🍵',
      title: `지친 ${employeeById[s.defId].name} 챙기기`,
      why: '컨디션이 낮으면 일이 느려지고, 바닥이 이어지면 그만둬요.',
      energy: ENERGY_COST.care,
      urgent: s.condition < 20,
      place: { kind: 'staff', uid: s.uid },
    })
  }

  // 2. 가게에 찾아온 사람
  const unmet = g.visitors.filter((v) => !v.met)
  const waiting = g.visitors.filter((v) => v.met)
  if (unmet.length > 0) {
    const first = unmet[0]
    list.push({
      id: 'meet',
      icon: '🚪',
      title: unmet.length > 1 ? `방문자 ${unmet.length}명과 이야기하기` : `${josa(first.name, '과', '와')} 이야기하기`,
      why:
        first.type === 'applicant'
          ? '일하고 싶다는 면접자예요. 이야기를 들어야 채용할 수 있어요.'
          : '제안을 들고 온 손님이에요. 들어 보고 받을지 정해요.',
      energy: ENERGY_COST.meet,
      place: { kind: 'visitor', id: first.id },
    })
  }
  if (waiting.length > 0) {
    const first = waiting[0]
    list.push({
      id: 'answer',
      icon: first.type === 'applicant' ? '🤝' : '💌',
      title: first.type === 'applicant' ? `${first.name} 채용할지 정하기` : `${first.name}의 제안에 답하기`,
      why: '이야기는 들었어요. 결산하면 돌아가니 그 전에 답해 주세요.',
      place: { kind: 'visitor', id: first.id },
    })
  }

  // 2-1. 답하지 않은 업무(결산하면 조금 손해)
  for (const item of g.inbox ?? []) {
    const def = inboxById[item.defId]
    if (def?.channel === 'complaint') {
      const table = g.furniture.find((p) => furnitureById[p.defId].kind.startsWith('table'))
      if (!table) continue
      list.push({
        id: 'complaint',
        icon: def.emoji ?? '😠',
        title: `${def.from} 응대하기`,
        why: `불편을 말하고 있어요. 결산 전에 응대하지 않으면 신뢰도가 ${-IGNORE_PENALTY.complaintTrust} 내려가요.`,
        urgent: true,
        place: at(furnitureById[table.defId].kind),
      })
    } else if (def?.channel === 'chat') {
      const name = senderName(g, item)
      list.push({
        id: 'chat',
        icon: '💬',
        title: `${name}의 메신저에 답하기`,
        why: `결산 전에 답하지 않으면 ${name}의 컨디션이 ${-IGNORE_PENALTY.chatCondition} 내려가요.`,
        place: { kind: 'inbox', uid: item.uid },
      })
    }
  }

  // 3. 장사가 막히는 곳 풀기
  switch (view.tight) {
    case 'serve':
      if (g.month.helped) break
      list.push({
        id: 'help',
        icon: '🍽️',
        title: '카운터에서 직접 서빙 돕기',
        why: `손님 ${view.demand}명 중 ${Math.round(view.cap.serveCap)}명만 서빙할 수 있어요. 대표가 도우면 이번 달 서빙이 늘어요.`,
        energy: ENERGY_COST.serve,
        place: at('counter'),
      })
      break
    case 'demand':
      if (g.cash < PROMO_COST) break
      list.push({
        id: 'promote',
        icon: '📣',
        title: '입간판에서 전단지 돌리기',
        why: `자리는 남는데 손님이 ${view.demand}명뿐이에요. 홍보하면 가게를 아는 사람이 늘어요. (${PROMO_COST}만원)`,
        energy: ENERGY_COST.promo,
        place: at('sign'),
      })
      break
    case 'seats':
      list.push({
        id: 'seats',
        icon: '🪑',
        title: '테이블 더 놓기',
        why: `앉을 자리가 모자라 손님을 돌려보내요. 배치에서 테이블을 들여 보세요.`,
        place: { kind: 'edit' },
      })
      break
    case 'make':
      list.push({
        id: 'make',
        icon: '🤖',
        title: '만드는 손 늘리기',
        why: '주문을 다 만들지 못해요. 직원을 뽑거나 AI 도구를 들이면 풀려요.',
        place: { kind: 'window', window: 'ai' },
      })
      break
    default:
      break
  }
  if (view.tight !== 'blocked' && view.layout.warnings.length > 0) {
    list.push({
      id: 'layout',
      icon: '🧭',
      title: '가구 동선 손보기',
      why: view.layout.warnings[0],
      place: { kind: 'edit' },
    })
  }

  // 4. 살림 챙기기
  const last = g.history[g.history.length - 1]
  if (last && last.stockoutRatio > 0.08) {
    list.push({
      id: 'order',
      icon: '📦',
      title: '재료 주문 늘리기',
      why: `지난달에 재료가 떨어져 주문의 ${Math.round(last.stockoutRatio * 100)}%를 못 팔았어요. 재료 선반에서 주문량을 봐요.`,
      place: at('shelf'),
    })
  }
  if (last && last.wasteValue >= 3 && !g.month.tidy && canAfford(g, 'tidy')) {
    list.push({
      id: 'tidy',
      icon: '🧹',
      title: '재료 선반에서 창고 정리하기',
      why: `지난달에 신선 재료 ${Math.round(last.wasteValue)}만원어치를 버렸어요. 정리하면 일부를 다음 달로 살려요.`,
      energy: ENERGY_COST.tidy,
      place: at('shelf'),
    })
  }
  const resting = g.unlockedMenus.filter((id) => !g.activeMenus.includes(id))
  if (resting.length > 0 && g.activeMenus.length < lv.menuSlots) {
    list.push({
      id: 'menu',
      icon: '📋',
      title: '쉬고 있는 메뉴 팔기 시작',
      why: '메뉴판에 빈칸이 있어요. 메뉴가 많을수록 손님이 조금씩 늘어요.',
      place: has('showcase') ? at('showcase') : { kind: 'window', window: 'menu' },
    })
  }

  // 5. 남은 행동력으로 하면 좋은 일
  if (canAfford(g, 'develop')) {
    list.push({
      id: 'develop',
      icon: '☕',
      title: '커피 머신에서 신메뉴 연구하기',
      why: g.rdPoints % 2 === 1 ? '한 번만 더 연구하면 결과가 나와요!' : '두 번 연구하면 새 메뉴가 생겨요.',
      energy: ENERGY_COST.develop,
      place: at('machine'),
    })
  }

  // 이번 달에 이미 해낸 일
  if (g.month.helped) {
    list.push({ id: 'helped', icon: '🍽️', title: '직접 서빙 돕는 중', why: '이번 달 서빙이 늘었어요.', done: true, place: at('counter') })
  }
  if (g.month.promos > 0) {
    list.push({
      id: 'promoted',
      icon: '📣',
      title: `전단지 ${g.month.promos}번 돌림`,
      why: '가게를 아는 사람이 늘었어요.',
      done: true,
      place: at('sign'),
    })
  }

  // 6. 마지막은 언제나 결산
  list.push({
    id: 'settle',
    icon: '📅',
    title: '대표 자리에서 결산하기',
    why: canAct
      ? `행동력이 ${g.energy} 남았어요. 다 쓰고 결산하면 더 좋아요. 결산하면 다음 달로 넘어가요.`
      : '행동력을 알뜰하게 다 썼어요. 결산해서 이번 달 장사 결과를 확인해요.',
    urgent: !canAct,
    place: at('ceoDesk'),
  })

  // 남은 행동력으로 할 수 없는 일은 뺍니다.
  const doable = list.filter((t) => t.done || !t.energy || g.energy >= t.energy)
  return doable.filter((t) => t.place.kind !== 'furniture' || has(t.place.furniture))
}

/** 지금 가장 먼저 하면 좋은 일 */
export function nextTodo(todos: Todo[]): Todo | null {
  return todos.find((t) => !t.done) ?? null
}
