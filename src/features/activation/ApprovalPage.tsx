import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { PeblFrame } from '../../components/pebl'
import { useToast } from '../../components/Toast'
import { Avatar, Badge, Button, ButtonLink, EstimateTag } from '../../components/ui'
import { findPerson } from '../../data/people'
import { formatMoney } from '../../lib/money'
import { estimateCost } from '../quote/estimateCost'
import { approvalChain, hireName, nextApprover } from '../tracker/status'

/** The customer's own approval chain applies automatically. Nothing new to set up. */
export function ApprovalPage() {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const hire = state.hire

  if (!hire) return <Navigate to="/people/new" replace />
  if (!state.activated) return <Navigate to="/hire/activate" replace />

  const { rule, approvers } = approvalChain(hire)
  const next = hire.status === 'draft' ? nextApprover(hire) : undefined
  const done = hire.status !== 'draft'
  const first = approvers[0] && findPerson(approvers[0].personId)
  const e = estimateCost(hire.country, hire.salary, { includePopularBenefit: hire.includePopularBenefit })

  const approve = (personId: string) => {
    dispatch({ type: 'approve', personId })
    const isLast = approvers.length === 0 || approvers[approvers.length - 1].personId === personId
    if (isLast) {
      toast(`Approved. ${hireName(hire)}'s hire is with Pebl for review.`)
      navigate('/hiring?hire=current')
    } else {
      toast(`${findPerson(personId)?.name} approved.`)
    }
  }

  return (
    <PeblFrame title={`Approval for ${hireName(hire)}`} subtitle={`${hire.title} · ${hire.city}`}>
      {first && (
        <div className="mb-6 flex items-center gap-3 rounded-theme bg-brand-50 px-4 py-3 text-brand-900" role="status">
          <Icon name="check" className="h-5 w-5" />
          <span className="font-medium">
            Routed to {first.name} ({approvers[0].role}) per your approval rules.
          </span>
        </div>
      )}

      <div className="grid grid-cols-5 gap-8">
        <div className="col-span-3">
          <h2 className="text-sm font-semibold text-slate-900">Approval chain</h2>
          <ol className="mt-3 space-y-3">
            {approvers.map((a, i) => {
              const person = findPerson(a.personId)!
              const approved = hire.approvedBy.includes(a.personId) || done
              const isNext = next?.personId === a.personId
              const isPriya = a.personId === 'priya-shah'
              return (
                <li key={a.personId} className={`flex items-center gap-4 rounded-theme border p-4 ${isNext ? 'border-brand-500' : 'border-slate-200'}`}>
                  <span className="w-5 text-sm font-semibold text-slate-500">{i + 1}</span>
                  <Avatar name={person.name} size="sm" tone={isPriya ? 'brand' : 'person'} />
                  <div className="flex-1">
                    <div className="font-medium text-slate-900">
                      {person.name} {isPriya && <span className="text-slate-500">(you)</span>}
                    </div>
                    <div className="text-sm text-slate-600">{person.title}</div>
                  </div>
                  {approved ? (
                    <Badge tone="success" icon="check">
                      Approved
                    </Badge>
                  ) : isNext ? (
                    isPriya ? (
                      <Button onClick={() => approve(a.personId)}>Approve and send to Pebl</Button>
                    ) : (
                      <div className="flex items-center gap-3">
                        <Badge tone="warning" icon="clock">
                          Waiting on {person.name.split(' ')[0]}
                        </Badge>
                        <Button variant="secondary" onClick={() => approve(a.personId)}>
                          Approve as {person.name.split(' ')[0]} (demo)
                        </Button>
                      </div>
                    )
                  ) : (
                    <Badge>Next</Badge>
                  )}
                </li>
              )
            })}
          </ol>
          {approvers.length === 0 && !done && (
            <Button className="mt-2" onClick={() => approve('priya-shah')}>
              Submit to Pebl
            </Button>
          )}
          {done && (
            <div className="mt-6">
              <ButtonLink to="/hiring?hire=current" iconRight="arrowRight">
                Track this hire
              </ButtonLink>
            </div>
          )}
        </div>

        <aside className="col-span-2 space-y-4">
          <div className="rounded-theme border border-slate-200 p-4 text-sm">
            <div className="font-semibold text-slate-900">Your rule</div>
            <p className="mt-1 text-slate-700">{rule?.description ?? 'No rule applies to this hire.'}</p>
            <p className="mt-2 flex items-center gap-2 text-slate-700">
              This hire: {formatMoney(e.usd.annualTotal, 'USD')} a year <EstimateTag />
            </p>
            <Link to="/settings" className="mt-3 inline-block font-medium text-brand-700 hover:underline">
              View approval rules in Settings
            </Link>
          </div>
          <p className="text-xs text-slate-500">
            Approvers see the full estimate and terms in HRConnect, with their usual notifications. Nobody needs a Pebl account.
          </p>
        </aside>
      </div>
    </PeblFrame>
  )
}
