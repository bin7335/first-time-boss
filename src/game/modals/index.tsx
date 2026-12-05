// 지금 띄울 창 하나를 고릅니다. 한 달의 흐름(결산 → 구제 → 성적표 → 소식)이 메뉴 창보다 먼저예요.
import { PlayModal } from '../minigames/PlayModal'
import { useGame } from '../store'
import { AiModal, BadgesModal, BankModal, BoardModal, FinanceModal, MenuModal, OrderModal, SystemModal } from './manage'
import { DeskModal, EndModal, EventModal, ReportModal, RescueModal } from './month'
import { StaffModal, TeamModal, VisitorModal } from './people'

export function Overlays() {
  const g = useGame((s) => s.g)
  const modal = useGame((s) => s.modal)
  if (!g) return null
  if (g.phase === 'settled') return <ReportModal />
  if (g.phase === 'rescue') return <RescueModal />
  if (g.phase === 'bankrupt' || g.phase === 'final') return <EndModal />
  if (g.announce) return <EventModal id={g.announce} />
  if (!modal) return null
  switch (modal.id) {
    case 'order':
      return <OrderModal from={modal.from} />
    case 'menu':
      return <MenuModal />
    case 'ai':
      return <AiModal />
    case 'finance':
      return <FinanceModal />
    case 'bank':
      return <BankModal />
    case 'board':
      return <BoardModal />
    case 'badges':
      return <BadgesModal />
    case 'system':
      return <SystemModal />
    case 'desk':
      return <DeskModal />
    case 'staff':
      return <StaffModal uid={modal.uid} />
    case 'team':
      return <TeamModal />
    case 'visitor':
      return <VisitorModal vid={modal.vid} />
    case 'play':
      // key: 다른 미니게임으로 바뀌면 처음부터 새로 시작합니다.
      return <PlayModal key={`${modal.kind}:${modal.vid ?? ''}`} kind={modal.kind} vid={modal.vid} />
  }
}
