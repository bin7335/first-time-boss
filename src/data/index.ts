// 데이터 폴더를 통째로 읽어 목록으로 만듭니다.
// 새 항목은 해당 폴더에 파일 1개만 추가하면 되고, 이 파일은 고칠 필요가 없습니다(PR 충돌 방지).
import type {
  AiToolDef,
  BadgeDef,
  DifficultyDef,
  EmployeeDef,
  EventDef,
  FurnitureDef,
  InboxDef,
  IndustryDef,
  IngredientDef,
  InterviewDef,
  MenuDef,
  QuizDef,
} from '../engine/types'

function collect<T extends { id: string }>(mods: Record<string, { default: T }>): T[] {
  return Object.keys(mods)
    .sort()
    .map((k) => mods[k].default)
}

function index<T extends { id: string }>(list: T[]): Record<string, T> {
  const map: Record<string, T> = {}
  for (const item of list) {
    if (map[item.id]) throw new Error(`데이터 id가 겹쳐요: ${item.id}`)
    map[item.id] = item
  }
  return map
}

export const INGREDIENTS = collect(import.meta.glob<{ default: IngredientDef }>('./ingredients/*.ts', { eager: true }))
export const MENUS = collect(import.meta.glob<{ default: MenuDef }>('./menus/*.ts', { eager: true })).sort(
  (a, b) => a.unlockOrder - b.unlockOrder || a.price - b.price,
)
export const EMPLOYEES = collect(import.meta.glob<{ default: EmployeeDef }>('./employees/*.ts', { eager: true }))
export const FURNITURE = collect(import.meta.glob<{ default: FurnitureDef }>('./furniture/*.ts', { eager: true }))
export const AI_TOOLS = collect(import.meta.glob<{ default: AiToolDef }>('./aiTools/*.ts', { eager: true }))
export const EVENTS = collect(import.meta.glob<{ default: EventDef }>('./events/*.ts', { eager: true }))
export const BADGES = collect(import.meta.glob<{ default: BadgeDef }>('./badges/*.ts', { eager: true }))
export const DIFFICULTIES = collect(import.meta.glob<{ default: DifficultyDef }>('./difficulties/*.ts', { eager: true })).sort(
  (a, b) => a.tier - b.tier,
)
export const INDUSTRIES = collect(import.meta.glob<{ default: IndustryDef }>('./industries/*.ts', { eager: true })).sort(
  (a, b) => Number(a.locked) - Number(b.locked),
)
export const QUIZZES = collect(import.meta.glob<{ default: QuizDef }>('./quizzes/*.ts', { eager: true }))
export const INTERVIEWS = collect(import.meta.glob<{ default: InterviewDef }>('./interviews/*.ts', { eager: true }))

export const INBOX = collect(import.meta.glob<{ default: InboxDef }>('./inbox/*.ts', { eager: true }))

export const ingredientById = index(INGREDIENTS)
export const menuById = index(MENUS)
export const employeeById = index(EMPLOYEES)
export const furnitureById = index(FURNITURE)
export const aiToolById = index(AI_TOOLS)
export const eventById = index(EVENTS)
export const badgeById = index(BADGES)
export const difficultyById = index(DIFFICULTIES)
export const industryById = index(INDUSTRIES)
export const inboxById = index(INBOX)
index(QUIZZES)
index(INTERVIEWS)

/** 뱃지 표시 순서(성장 → 밸런스 → 도전) */
const GROUP_ORDER = { growth: 0, balance: 1, challenge: 2 } as const
export const BADGES_SORTED = [...BADGES].sort(
  (a, b) => GROUP_ORDER[a.group] - GROUP_ORDER[b.group] || Number(a.small ?? false) - Number(b.small ?? false),
)
