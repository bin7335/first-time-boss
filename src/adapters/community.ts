// 다른 플레이어와 주고받는 기능(2차)의 연결부.
// 지금은 오프라인 구현만 있고, 서버가 생기면 CommunityAdapter를 구현해 갈아 끼웁니다.
// 받은 제안은 engine/sim/visitors.ts의 addOfferVisitor로 넘기면 방문자로 나타납니다.
import type { GameState, Offer } from '../engine/types'

export interface PitchCard {
  companyName: string
  pitchLine: string
  months: number
  valuation: number
}

export interface CommunityAdapter {
  readonly online: boolean
  /** 다른 플레이어가 보낸 투자·인력·교환·무역 제안 */
  fetchOffers(g: GameState): Promise<Offer[]>
  /** 마을 게시판에 내 가게 소개 올리기 */
  postPitch(card: PitchCard): Promise<void>
  /** 게시판에 올라온 다른 가게 소개 */
  listPitches(): Promise<PitchCard[]>
}

export const offlineCommunity: CommunityAdapter = {
  online: false,
  async fetchOffers() {
    return []
  },
  async postPitch() {},
  async listPitches() {
    return []
  },
}
