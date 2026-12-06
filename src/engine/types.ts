// 게임 전체가 공유하는 타입. 3D·UI·저장소·데이터 파일이 모두 이 파일만 바라봅니다.

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type Stock = Record<string, number>

// ───────── 데이터 정의 (src/data/ 아래 1파일 1항목) ─────────

export interface IngredientDef {
  id: string
  name: string
  emoji: string
  /** 1단위 가격(만원) */
  unitPrice: number
  /** true면 월말에 남은 양을 폐기합니다. */
  perishable: boolean
  seasonPrice?: Partial<Record<Season, number>>
}

export interface MenuDef {
  id: string
  name: string
  emoji: string
  kind: 'drink' | 'dessert'
  /** 판매가(만원) */
  price: number
  recipe: Stock
  /** 손님이 이 메뉴를 고르는 상대 비중 */
  appeal: number
  seasonAppeal?: Partial<Record<Season, number>>
  /** 0 = 처음부터 보유, 1 이상 = 신메뉴 개발 순서 */
  unlockOrder: number
}

export type AnimalKind = 'dog' | 'fox' | 'bear' | 'rabbit' | 'cat' | 'penguin' | 'otter' | 'owl' | 'deer' | 'hamster'

export type HatKind = 'cap' | 'beanie' | 'beret'
export type BagKind = 'backpack' | 'crossbody'

export interface AvatarLook {
  animal: AnimalKind
  fur: string
  accent: string
  outfit: string
  // ── 아래는 모두 선택 항목(손님을 다양하게 보이게 하는 소품). 없으면 예전 모습 그대로입니다. ──
  /** 모자 종류와 색 */
  hat?: HatKind
  hatColor?: string
  /** 동그란 안경 */
  glasses?: boolean
  /** 목도리 색 */
  scarf?: string
  /** 가방 종류와 색 */
  bag?: BagKind
  bagColor?: string
  /** 몸 크기 배율(1이 보통, 아이 손님은 0.75쯤) */
  scale?: number
}

export interface EmployeeDef {
  id: string
  name: string
  role: string
  look: AvatarLook
  /** 한 달 제조 처리량(손님 수 기준) */
  make: number
  /** 한 달 서빙 처리량(손님 수 기준) */
  serve: number
  /** 감성 1-10. 높을수록 신뢰도에 도움 */
  warmth: number
  /** 월급(만원) */
  salary: number
  personality: string
  lines: { idle: string[]; tired: string[]; happy: string[] }
}

export type FurnitureKind =
  | 'counter'
  | 'machine'
  | 'shelf'
  | 'ceoDesk'
  | 'sign'
  | 'table2'
  | 'table4'
  | 'table6'
  | 'sofa'
  | 'plant'
  | 'lamp'
  | 'bookshelf'
  | 'showcase'
  | 'restChair'
  | 'oven'
  | 'takeout'
  | 'roaster'
  | 'photoZone'

export interface FurnitureDef {
  id: string
  name: string
  kind: FurnitureKind
  /** 격자 칸 수(회전 전 기준) */
  w: number
  h: number
  price: number
  desc: string
  seats?: number
  ambience?: number
  /** 직원 컨디션 월 회복량 */
  staffRest?: number
  /** 디저트 메뉴 선호 배수 추가분 */
  dessertBoost?: number
  /** 필수 시설: 팔 수 없고 1개는 항상 있어야 합니다. */
  required?: boolean
  /** 사람 손의 제조량 배수 추가분. 필수 시설이면 두 번째 것부터 셉니다. */
  makeBoost?: number
  /** 사람 손의 서빙량 배수 추가분. 필수 시설이면 두 번째 것부터 셉니다. */
  serveBoost?: number
  /** 포장 손님 비율 추가분(좌석이 덜 필요해져요) */
  takeout?: number
  /** 판매가 추가분 */
  priceBoost?: number
  /** 매달 저절로 오르는 인지도 */
  buzz?: number
  /** 이 단계 매장(0부터)부터 들일 수 있습니다. */
  minLevel?: number
}

export interface AiToolDef {
  id: string
  name: string
  emoji: string
  /** 설치비(만원, 1회) */
  install: number
  /** 월 구독료(만원) */
  monthly: number
  make: number
  serve: number
  /** 발주 예측 정확도 향상 */
  forecast?: boolean
  /** 가장 큰 매장에서 들일 수 있는 최대 대수(없으면 1대). 작은 매장은 더 적어요. */
  max?: number
  desc: string
}

export interface EventEffects {
  demandMult?: number
  ingredientPriceMult?: Record<string, number>
  menuAppealMult?: Record<string, number>
  /** 영구 월세 배수 */
  rentMult?: number
  cashDelta?: number
  trustDelta?: number
  awarenessDelta?: number
}

export interface EventDef {
  id: string
  name: string
  emoji: string
  desc: string
  tone: 'good' | 'bad'
  seasons?: Season[]
  /** 등장 가능한 난이도 단계(0 초급 - 3 헬) */
  minTier?: number
  /** 지속 개월 수 */
  duration: number
  weight: number
  effects: EventEffects
}

export interface DifficultyDef {
  id: string
  tier: number
  name: string
  emoji: string
  concept: string
  desc: string
  startCash: number
  rentMult: number
  demandMult: number
  /** 긴급 구제 횟수. null = 무제한 */
  rescueLimit: number | null
  eventSeverity: number
  /** 나쁜 이벤트가 뽑힐 가중치 배수 */
  badEventBias: number
  /** 매달 고정비 상승률(헬) */
  fixedCostCreep: number
  /** 대출 월 이자율 */
  loanRate: number
}

export interface OfficeLevel {
  name: string
  w: number
  h: number
  rent: number
  maxStaff: number
  menuSlots: number
  expandCost: number
  /** 한 달 행동력 배터리 용량 */
  energy: number
}

export interface IndustryDef {
  id: string
  name: string
  emoji: string
  concept: string
  desc: string
  locked: boolean
  officeLevels?: OfficeLevel[]
}

export interface BadgeDef {
  id: string
  name: string
  emoji: string
  group: 'growth' | 'balance' | 'challenge'
  desc: string
  /** 아직 못 받았을 때 보여 주는 '얻는 방법' */
  hint: string
  /** 작은 뱃지: 모으는 재미로만 두고 성적표 점수에는 넣지 않습니다. */
  small?: boolean
  /** 성적표에 붙는 칭호 */
  title: string
  /** 받으면 생기는 이득 */
  perk?: BadgePerk
  check: (g: GameState) => boolean
}

/** 뱃지 보상. 여러 뱃지의 보상은 더해집니다. */
export interface BadgePerk {
  /** 매달 행동력 최대치 + */
  energy?: number
  /** 대출 월 이자율에서 빼는 값(0.002 = 0.2%p) */
  loanRate?: number
  /** 월세 할인 비율(0.03 = 3%) */
  rent?: number
  /** 재료 매입가 할인 비율 */
  ingredient?: number
  /** 홍보로 오르는 인지도 + 비율 */
  promo?: number
  /** 받는 즉시 한 번 들어오는 축하금(만원) */
  cash?: number
}

// ───────── 제안(Offer): 싱글의 NPC와 2차 멀티의 다른 플레이어가 같은 틀을 씁니다 ─────────

export type OfferSource = 'npc' | 'player'

interface OfferBase {
  id: string
  source: OfferSource
  fromName: string
  avatar: AvatarLook
  message: string
}

/** 투자: 현금 ↔ 지분 */
export interface InvestOffer extends OfferBase {
  kind: 'invest'
  amount: number
  equityPercent: number
}

/** 인력지원: 직원을 n개월 파견 */
export interface StaffingOffer extends OfferBase {
  kind: 'staffing'
  employeeId: string
  months: number
  monthlyFee: number
}

/** 자원 교환: 내가 give를 주고 receive를 받음 */
export interface SwapOffer extends OfferBase {
  kind: 'swap'
  give: { ingredientId: string; qty: number }
  receive: { ingredientId: string; qty: number }
}

/** 무역: n개월 납품 계약 */
export interface TradeOffer extends OfferBase {
  kind: 'trade'
  menuId: string
  qtyPerMonth: number
  months: number
  payPerMonth: number
  penalty: number
}

export type Offer = InvestOffer | StaffingOffer | SwapOffer | TradeOffer
export type OfferKind = Offer['kind']

export interface Visitor {
  id: string
  type: 'applicant' | 'offer'
  name: string
  avatar: AvatarLook
  /** 면접자일 때 */
  employeeId?: string
  offer?: Offer
  /** 행동력을 써서 이야기를 들었는지 */
  met: boolean
  /** 면접 미니게임 결과(면접을 봤을 때만) */
  interview?: Grade
}

// ───────── 게임 상태 ─────────

export interface Placed {
  uid: string
  defId: string
  x: number
  y: number
  /** 0 = 그대로, 1 = 90도 회전 */
  rot: 0 | 1
}

export interface StaffMember {
  uid: string
  defId: string
  condition: number
  lowStreak: number
  monthsWorked: number
  /** 파견 직원이면 남은 개월 수와 월 파견비 */
  temp?: { monthsLeft: number; monthlyFee: number }
  /** 면접을 잘 봐서 조정된 월급 배율(없으면 1) */
  salaryMult?: number
}

export interface Investor {
  name: string
  avatar: AvatarLook
  source: OfferSource
  amount: number
  equityPercent: number
  turn: number
}

export interface Contract {
  id: string
  fromName: string
  menuId: string
  qtyPerMonth: number
  monthsLeft: number
  payPerMonth: number
  penalty: number
}

export interface ActiveEvent {
  id: string
  monthsLeft: number
}

export type Bottleneck = 'demand' | 'seats' | 'make' | 'serve' | 'blocked'

export interface MonthRecord {
  turn: number
  revenue: number
  contractIncome: number
  rent: number
  salaries: number
  aiFees: number
  ingredientCost: number
  wasteValue: number
  interest: number
  penalties: number
  profit: number
  cashAfter: number
  demand: number
  served: number
  bottleneck: Bottleneck
  stockoutRatio: number
  automation: number
  trust: number
  regulars: number
  awareness: number
  valuation: number
  serveEff: number
  makeEff: number
}

export interface MonthReport extends MonthRecord {
  trustDelta: number
  regularsDelta: number
  sales: { menuId: string; sold: number; wanted: number }[]
  purchased: Stock
  wasted: Stock
  notes: string[]
  newBadges: string[]
  golden: boolean
}

export type Phase = 'explore' | 'settled' | 'rescue' | 'bankrupt' | 'final'

export interface GameStats {
  hires: number
  furnitureBought: number
  aiAdopted: number
  goldenStreak: number
  bestGoldenStreak: number
  crisesSurvived: number
  everBorrowed: boolean
  rescuesUsed: number
}

export interface GameState {
  version: 1
  rngState: number
  nextId: number
  companyName: string
  /** 한 줄 IR 소개 (2차 커뮤니티 게시용) */
  pitchLine: string
  founder: AvatarLook
  industryId: string
  difficultyId: string
  /** 0부터 시작하는 월 번호. 60이 되면 5년 완주 */
  turn: number
  phase: Phase
  finalSeen: boolean
  cash: number
  debt: number
  /** 대표 지분율(%) */
  equity: { founder: number }
  investors: Investor[]
  valuation: number
  /** 이번 달 남은 행동력(배터리). 하는 일마다 드는 양이 달라요. */
  energy: number
  officeLevel: number
  /** 이벤트로 누적된 영구 월세 배수 */
  rentMult: number
  awareness: number
  regulars: number
  trust: number
  rdPoints: number
  quality: number
  unlockedMenus: string[]
  activeMenus: string[]
  stock: Stock
  order: { mode: 'auto' | 'manual'; manual: Stock }
  staff: StaffMember[]
  aiTools: string[]
  furniture: Placed[]
  visitors: Visitor[]
  contracts: Contract[]
  events: ActiveEvent[]
  /** 방금 시작되어 아직 알리지 않은 이벤트 id */
  announce: string | null
  /** 이번 달 한정 효과 */
  /** serveBonus: 서빙 미니게임으로 얻은 추가 서빙 처리량 */
  /** tidy: 창고 정리로 월말에 살리는 신선 재료 비율(0이면 정리 안 함) */
  /** inboxCount: 이번 달 들어온 업무 수 · sinceInbox: 마지막 업무 뒤로 한 일 수 */
  month: { helped: boolean; promos: number; serveBonus?: number; tidy?: number; inboxCount?: number; sinceInbox?: number; inboxCalls?: number }
  /** 한 달 안에 들어오는 작은 업무(전화·메신저·컴플레인). 예전 저장에는 없어요. */
  inbox?: InboxItem[]
  /** 업무 알림 전용 난수 상태. 장사 규칙의 난수 흐름(rngState)을 건드리지 않으려고 따로 둡니다. */
  inboxRng?: number
  history: MonthRecord[]
  badges: { id: string; turn: number }[]
  stats: GameStats
}

// ───────── 미니게임 ─────────

/** 미니게임 결과 등급: 최고 · 좋아요 · 아쉬워요 */
export type Grade = 'great' | 'good' | 'poor'

/** 경영 퀴즈 한 문제(전단지를 돌릴 때 나옵니다) */
/**
 * 퀴즈 주제 묶음. 한 판(세 문제)에 같은 묶음이 겹치지 않게 뽑을 때 써요.
 * store 가게 운영 · economy 경제 기초 · money 금융 · consumer 광고 윤리·소비자
 * work 노동과 사람 · green 환경·지역 · digital 디지털·AI · math 계산
 */
export type QuizTheme = 'store' | 'economy' | 'money' | 'consumer' | 'work' | 'green' | 'digital' | 'math'

export interface QuizDef {
  id: string
  /** 무엇에 관한 문제인지(화면에 작은 글씨로 보여요) */
  topic: string
  /** 주제 묶음. 없으면 묶음을 따지지 않고 뽑아요. */
  theme?: QuizTheme
  q: string
  choices: string[]
  /** 정답의 choices 순번(0부터) */
  answer: number
  /** 답을 고른 뒤 보여 주는 한 줄 풀이 */
  why: string
}

/** 면접의 한 장면: 내가 질문을 고르거나(ask), 지원자의 질문에 답합니다(answer). */
export interface InterviewDef {
  id: string
  kind: 'ask' | 'answer'
  /** ask면 상황 설명, answer면 지원자가 묻는 말 */
  prompt: string
  choices: {
    text: string
    /** 2 = 아주 좋음, 1 = 무난함, 0 = 좋지 않음 */
    score: 0 | 1 | 2
    /** 지원자의 반응 */
    reply: string
    /** 왜 좋은(나쁜) 선택인지 */
    why: string
  }[]
}

// ───────── 업무 알림(전화·메신저·컴플레인) ─────────

export type InboxChannel = 'call' | 'chat' | 'complaint'

/** 고른 답의 효과. 돈은 만원, 나머지는 게임 수치 그대로예요. */
export interface InboxEffect {
  cash?: number
  trust?: number
  awareness?: number
  regulars?: number
  /** 메신저를 보낸 직원의 컨디션 */
  condition?: number
  /** 받는 재료 */
  stock?: Partial<Record<string, number>>
}

export interface InboxOption {
  label: string
  /** 드는 행동력 */
  energy?: number
  effect: InboxEffect
  /** 고른 뒤 보여 주는 한 줄 */
  reply: string
  /** 봇이 고르는 답 */
  best?: boolean
}

export interface InboxDef {
  id: string
  channel: InboxChannel
  /** 전화·컴플레인에서 말하는 사람. 메신저는 직원 이름을 씁니다. */
  from?: string
  emoji?: string
  text: string
  options: InboxOption[]
  /** 뽑힐 가능성(기본 1). 이 이벤트가 진행 중이면 3배 */
  weight?: number
  boostEvent?: string
  /** 들어오는 조건 */
  needs?: { staff?: boolean; ingredient?: string }
}

export interface InboxItem {
  uid: string
  defId: string
  /** 메신저를 보낸 직원 */
  staffUid?: string
}
