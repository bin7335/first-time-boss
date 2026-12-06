// 사람과 만나는 창: 직원 · 방문자(면접자, 제안을 들고 온 손님)
import { useEffect, useState } from 'react'
import { Btn, Chip } from '../../components/kit'
import { employeeById, ingredientById, menuById } from '../../data'
import { acceptOffer, dismissVisitor, fireStaff, hireApplicant, meetVisitor, severancePay } from '../../engine/sim/actions'
import { GRADE_LABEL, PLAY, rewardText } from '../../engine/sim/play'
import { fixedCosts, forecastMonth, levelOf } from '../../engine/sim/economy'
import { ENERGY_COST } from '../../engine/sim/energy'
import { describeOffer, OFFER_LABEL } from '../../engine/sim/visitors'
import type { Bottleneck, EmployeeDef, GameState, Offer } from '../../engine/types'
import { josa, won } from '../fmt'
import { useGame } from '../store'
import { Box, Head, Meter, Row, Sheet, Term } from '../ui'

const close = () => useGame.getState().close()

/** 채용해도 손님이 늘지 않을 때, 지금 정말 막히는 곳을 알려 주는 말 */
const HIRE_HINT: Record<Bottleneck, string> = {
  demand: '지금 막히는 곳은 일손이 아니라 손님 수예요. 홍보로 손님을 먼저 늘리는 게 좋아요.',
  seats: '지금 막히는 곳은 일손이 아니라 좌석이에요. 테이블을 먼저 늘리는 게 좋아요.',
  blocked: '입구 길이 막혀 있어요. 가구 배치부터 손봐야 해요.',
  make: '이 직원의 특기가 지금 막히는 곳(만드는 손)과 달라요.',
  serve: '이 직원의 특기가 지금 막히는 곳(서빙)과 달라요.',
}

function Skills({ def }: { def: EmployeeDef }) {
  return (
    <div className="grid grid-cols-3 gap-1.5 text-center">
      <div className="rounded-xl bg-cream px-2 py-1.5">
        <div className="text-[11px] font-bold text-ink-soft">☕ 제조</div>
        <div className="font-display text-base">{def.make}</div>
      </div>
      <div className="rounded-xl bg-cream px-2 py-1.5">
        <div className="text-[11px] font-bold text-ink-soft">🍽️ 서빙</div>
        <div className="font-display text-base">{def.serve}</div>
      </div>
      <div className="rounded-xl bg-cream px-2 py-1.5">
        <div className="text-[11px] font-bold text-ink-soft">💛 감성</div>
        <div className="font-display text-base">{def.warmth}/10</div>
      </div>
    </div>
  )
}

// ───────── 직원 ─────────

export function StaffModal({ uid }: { uid: string }) {
  const g = useGame((s) => s.g)!
  const act = useGame((s) => s.act)
  const [sure, setSure] = useState(false)
  const member = g.staff.find((s) => s.uid === uid)
  useEffect(() => {
    if (!member) close()
  }, [member])
  if (!member) return null
  const def = employeeById[member.defId]
  const c = member.condition
  const pool = c < 40 ? def.lines.tired : c >= 80 ? def.lines.happy : def.lines.idle
  const line = pool[g.turn % pool.length]
  const tone = c < 40 ? 'rose' : c < 70 ? 'sun' : 'leaf'
  const pay = severancePay(member)
  return (
    <Sheet
      icon="🧑‍🍳"
      title={def.name}
      sub={`${def.role} · ${def.personality}${member.temp ? ` · 파견 ${member.temp.monthsLeft}개월 남음` : ` · 함께한 지 ${member.monthsWorked}개월`}`}
      onClose={close}
    >
      <Box className="mb-2 font-display">“{line}”</Box>
      <Skills def={def} />
      <div className="mt-1 text-xs text-ink-soft">숫자는 한 달에 맡을 수 있는 손님 수예요. 컨디션이 낮으면 그만큼 줄어요.</div>

      <Head>컨디션</Head>
      <Box>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Meter value={c} max={100} tone={tone} />
          </div>
          <span className="w-10 text-right font-display">{Math.round(c)}</span>
        </div>
        <div className="mt-1 text-xs text-ink-soft">
          {c < 40
            ? '많이 지쳤어요. 이대로 두면 그만둘 수 있어요.'
            : c < 70
              ? '조금 피곤해 보여요. 휴게 의자를 두면 매달 조금씩 회복돼요.'
              : '기운이 넘쳐요!'}
        </div>
        <Row
          label="월급"
          value={member.temp ? `파견비 월 ${won(member.temp.monthlyFee)}` : `월 ${won(def.salary * (member.salaryMult ?? 1))}`}
        />
      </Box>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Btn tone="primary" disabled={g.energy < ENERGY_COST.care || c >= 95} onClick={() => useGame.getState().play('care', uid)}>
          ☕ 커피 건네기
        </Btn>
        <Chip tone="accent">행동력 {ENERGY_COST.care}</Chip>
        <Chip>
          컨디션 +{PLAY.care.poor.condition}-{PLAY.care.great.condition}
        </Chip>
        <Chip tone="leaf">카드 뒤집기</Chip>
        <span className="ml-auto" />
        {sure ? (
          <>
            <Btn
              size="sm"
              onClick={() => {
                if (act((s) => fireStaff(s, uid)).ok) close()
              }}
            >
              네, 해고할게요
            </Btn>
            <Btn size="sm" tone="ghost" onClick={() => setSure(false)}>
              아니요
            </Btn>
          </>
        ) : (
          <Btn size="sm" onClick={() => setSure(true)}>
            해고하기
          </Btn>
        )}
      </div>
      {sure && pay === 0 && (
        <div className="mt-1.5 text-right text-xs text-ink-soft">
          {member.temp ? '파견 계약을 끝내요. 따로 드는 돈은 없어요.' : '함께한 지 석 달이 안 돼서 해고 수당은 없어요. 다음 달부터 월급이 나가지 않아요.'}
        </div>
      )}
      {sure && pay > 0 && (
        <div className="mt-1.5 text-right text-xs text-rose">석 달 넘게 일한 직원이라 한 달 치 월급 {won(pay)}을 해고 수당으로 줘야 하고, 신뢰도가 조금 내려가요.</div>
      )}
    </Sheet>
  )
}

// ───────── 직원 목록 ─────────

export function TeamModal() {
  const g = useGame((s) => s.g)!
  const open = useGame((s) => s.open)
  const total = g.staff.reduce(
    (sum, m) => sum + (m.temp ? m.temp.monthlyFee : employeeById[m.defId].salary * (m.salaryMult ?? 1)),
    0,
  )
  return (
    <Sheet icon="👥" title="직원" sub={g.staff.length ? `${g.staff.length}명 · 한 달 인건비 ${won(total)}` : undefined} onClose={close}>
      {g.staff.length === 0 ? (
        <Box>아직 직원이 없어요. 일할 사람이 면접을 보러 가게로 찾아오면 만나 볼 수 있어요.</Box>
      ) : (
        <div className="flex flex-col gap-2">
          {g.staff.map((m) => {
            const def = employeeById[m.defId]
            const c = m.condition
            const tone = c < 40 ? 'rose' : c < 70 ? 'sun' : 'leaf'
            return (
              <button
                key={m.uid}
                type="button"
                onClick={() => open({ id: 'staff', uid: m.uid })}
                className="flex items-center gap-3 rounded-2xl border-2 border-line bg-paper px-3 py-2 text-left hover:border-accent"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-display">
                    {def.name} <span className="text-xs text-ink-soft">{def.role}{m.temp ? ' · 파견' : ` · ${m.monthsWorked}개월`}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex-1">
                      <Meter value={c} max={100} tone={tone} />
                    </div>
                    <span className="w-8 text-right text-xs font-bold">{Math.round(c)}</span>
                  </div>
                </div>
                <div className="text-right text-xs text-ink-soft">
                  월 {won(m.temp ? m.temp.monthlyFee : def.salary * (m.salaryMult ?? 1))}
                  <div className="font-bold text-accent-deep">자세히 ›</div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </Sheet>
  )
}

// ───────── 방문자 ─────────

function OfferDetail({ g, offer }: { g: GameState; offer: Offer }) {
  switch (offer.kind) {
    case 'invest': {
      const after = Math.round(g.equity.founder * (1 - offer.equityPercent / 100) * 10) / 10
      return (
        <>
          <Row label="받는 돈" value={`+${won(offer.amount)}`} tone="good" />
          <Row label={<Term k="equity">내주는 지분</Term>} value={`${offer.equityPercent}%`} tone="bad" />
          <Row label="내 지분" value={`${g.equity.founder}% → ${after}%`} strong />
          <div className="mt-1 text-xs text-ink-soft">
            이자도 갚을 필요도 없지만, 회사의 일부가 투자자 것이 돼요(
            <Term k="dilution" />
            ). 성적표의 ‘내 몫’은 기업가치 × 내 지분이에요.
          </div>
        </>
      )
    }
    case 'staffing': {
      const def = employeeById[offer.employeeId]
      return (
        <>
          <Skills def={def} />
          <Row label="기간" value={`${offer.months}개월`} />
          <Row label="파견비" value={`월 ${won(offer.monthlyFee)}`} tone="bad" />
          <div className="mt-1 text-xs text-ink-soft">정원과 상관없이 한 명 더 받을 수 있어요. 기간이 끝나면 돌아가요.</div>
        </>
      )
    }
    case 'swap': {
      const give = ingredientById[offer.give.ingredientId]
      const get = ingredientById[offer.receive.ingredientId]
      const have = Math.round(g.stock[give.id] ?? 0)
      return (
        <>
          <Row label="내가 주는 것" value={`${give.emoji} ${give.name} ${offer.give.qty}`} tone="bad" />
          <Row label="내가 받는 것" value={`${get.emoji} ${get.name} ${offer.receive.qty}`} tone="good" />
          <Row label={`지금 창고의 ${give.name}`} value={have} tone={have < offer.give.qty ? 'bad' : undefined} />
          <div className="mt-1 text-xs text-ink-soft">남는 재료를 모자란 재료로 바꾸면 폐기도 줄고 품절도 막아요.</div>
        </>
      )
    }
    case 'trade': {
      const menu = menuById[offer.menuId]
      const known = g.unlockedMenus.includes(offer.menuId)
      return (
        <>
          <Row label="납품할 것" value={`${menu.emoji} ${menu.name} 월 ${offer.qtyPerMonth}개`} />
          <Row label="기간" value={`${offer.months}개월`} />
          <Row label="받는 돈" value={`월 +${won(offer.payPerMonth)}`} tone="good" />
          <Row label="못 지키면" value={`위약금 ${won(offer.penalty)}`} tone="bad" />
          <div className="mt-1 text-xs text-ink-soft">
            {known
              ? '손님 장사와 별개로 매달 들어오는 돈이에요. 대신 그만큼 재료를 더 준비해야 해요.'
              : '아직 개발하지 않은 메뉴라 지금은 계약할 수 없어요.'}
          </div>
        </>
      )
    }
  }
}

export function VisitorModal({ vid }: { vid: string }) {
  const g = useGame((s) => s.g)!
  const act = useGame((s) => s.act)
  const v = g.visitors.find((x) => x.id === vid)
  useEffect(() => {
    if (!v) close()
  }, [v])
  if (!v) return null
  const done = (fn: (s: GameState) => ReturnType<typeof dismissVisitor>) => {
    if (act(fn).ok) close()
  }
  const emp = v.type === 'applicant' && v.employeeId ? employeeById[v.employeeId] : null
  const kind = v.offer ? OFFER_LABEL[v.offer.kind] : '면접'
  const hired = g.staff.filter((s) => !s.temp).length
  const lv = levelOf(g)

  if (!v.met) {
    return (
      <Sheet icon={emp ? '📝' : '💬'} title={v.name} sub={emp ? '일하고 싶어서 찾아왔어요' : `${josa(kind, '을', '를')} 들고 찾아왔어요`} onClose={close}>
        <Box>이야기를 들어 봐야 자세한 조건을 알 수 있어요. 이번 달에 만나지 않으면 다음 달에는 돌아가요.</Box>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Btn tone="primary" disabled={g.energy < ENERGY_COST.meet} onClick={() => act((s) => meetVisitor(s, vid), true)}>
            💬 말 걸기
          </Btn>
          <Chip tone="accent">행동력 {ENERGY_COST.meet}</Chip>
          {g.energy < ENERGY_COST.meet && <span className="text-xs text-rose">행동력이 모자라요.</span>}
          <Btn size="sm" tone="ghost" className="ml-auto" onClick={() => done((s) => dismissVisitor(s, vid))}>
            그냥 돌려보내기
          </Btn>
        </div>
      </Sheet>
    )
  }

  if (emp) {
    const full = hired >= lv.maxStaff
    const terms = PLAY.interview[v.interview ?? 'poor']
    const play = useGame.getState().play
    // 복사본에 미리 채용해 보고, 이번 달 예상 손님과 고정비가 어떻게 달라지는지 봅니다.
    const now = forecastMonth(g)
    const probe = structuredClone(g)
    const after = hireApplicant(probe, vid).ok ? forecastMonth(probe) : null
    const more = after ? after.served - now.served : 0
    const costUp = after ? fixedCosts(probe).total - fixedCosts(g).total : 0
    return (
      <Sheet icon="📝" title={`${emp.name} · 면접`} sub={`${emp.role} · ${emp.personality}`} onClose={close}>
        <Box className="mb-2 font-display">“{emp.lines.idle[0]}”</Box>
        <Skills def={emp} />
        <Box className="mt-2">
          <Row label="월급 (매달 고정비)" value={`월 ${won(emp.salary * terms.salaryMult)}`} tone="bad" />
          <Row label="첫 컨디션" value={terms.condition} tone={v.interview && v.interview !== 'poor' ? 'good' : undefined} />
          <Row label="직원 정원" value={`${hired}/${lv.maxStaff}명`} tone={full ? 'bad' : undefined} />
          <div className="mt-1 text-xs text-ink-soft">
            사람이 많을수록 따뜻한 가게가 되지만 <Term k="fixedCost">고정비</Term>가 늘어요. 감성이 높은 직원은 <Term k="trust" />를 올려
            줘요.
          </div>
        </Box>
        {after && (
          <Box className="mt-2">
            <div className={more > 0 ? 'font-display text-leaf-deep' : 'font-display text-rose'}>
              {more > 0 ? '📈 지금 일손이 필요해요' : '🤔 지금은 일손이 충분해요'}
            </div>
            <div className="text-xs text-ink-soft">
              {more > 0
                ? `채용하면 이번 달 예상 손님이 ${now.served.toLocaleString()}명 → ${after.served.toLocaleString()}명으로 늘어요.`
                : `채용해도 이번 달 예상 손님은 ${now.served.toLocaleString()}명 그대로예요. ${HIRE_HINT[now.tight]}`}{' '}
              매달 나가는 돈은 {won(costUp)} 늘어요.
            </div>
          </Box>
        )}
        {v.interview ? (
          <Box className="mt-2">
            <div className="font-display">
              🎤 면접 결과 · {GRADE_LABEL[v.interview].emoji} {GRADE_LABEL[v.interview].name}
            </div>
            <div className="text-xs text-ink-soft">{rewardText('interview', v.interview)} 조건으로 함께할 수 있어요.</div>
          </Box>
        ) : (
          <Box className="mt-2 text-xs text-ink-soft">
            🎤 면접을 보면 서로를 더 잘 알 수 있어요. 잘 보면 첫 컨디션이 높아지고 월급도 조금 아낄 수 있어요. 행동력은 들지 않아요.
          </Box>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!v.interview && (
            <Btn tone="primary" onClick={() => play('interview', vid)}>
              🎤 면접 보기
            </Btn>
          )}
          <Btn
            tone={v.interview ? 'primary' : 'soft'}
            size={v.interview ? 'md' : 'sm'}
            disabled={full}
            onClick={() => done((s) => hireApplicant(s, vid))}
          >
            {v.interview ? '🤝 함께 일해요' : '면접 없이 바로 채용'}
          </Btn>
          {full && <span className="text-xs text-rose">정원이 찼어요. 매장을 넓히면 더 뽑을 수 있어요.</span>}
          <Btn size="sm" tone="ghost" className="ml-auto" onClick={() => done((s) => dismissVisitor(s, vid))}>
            다음 기회에
          </Btn>
        </div>
      </Sheet>
    )
  }

  const offer = v.offer!
  return (
    <Sheet icon="💬" title={`${v.name} · ${kind}`} sub={describeOffer(offer)} onClose={close}>
      <Box className="mb-2 font-display">“{offer.message}”</Box>
      <Box>
        <OfferDetail g={g} offer={offer} />
      </Box>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Btn tone="primary" onClick={() => done((s) => acceptOffer(s, vid))}>
          ✔ 받아들이기
        </Btn>
        <Btn size="sm" tone="ghost" className="ml-auto" onClick={() => done((s) => dismissVisitor(s, vid))}>
          정중히 거절하기
        </Btn>
      </div>
    </Sheet>
  )
}
