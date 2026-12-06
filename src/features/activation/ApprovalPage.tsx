import { Link, Navigate, useNavigate } from 'react-router-dom'
import { configExtras, useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { PeblFrame } from '../../components/pebl'
import { useToast } from '../../components/Toast'
import { Avatar, Badge, Button, ButtonLink, EstimateTag } from '../../components/ui'
import { findPerson } from '../../data/people'
import { formatMoney } from '../../lib/money'
import { approvalChain, hireName, nextApprover } from '../tracker/status'
import { t } from '../../i18n'

/** The customer's own approval chain applies automatically. Nothing new to set up. */
export function ApprovalPage() {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const hire = state.hire

  if (!hire) return <Navigate to="/people/new" replace />
  if (!state.activated) return <Navigate to="/hire/activate" replace />

  // The chain was set when the draft was saved; the rule text explains why.
  const approvers = hire.approvers
  const { rule, amountUsd } = approvalChain(hire, configExtras(state).steps)
  const next = hire.status === 'draft' ? nextApprover(hire) : undefined
  const done = hire.status !== 'draft'
  const first = approvers[0] && findPerson(approvers[0].personId)

  const approve = (personId: string) => {
    dispatch({ type: 'approve', personId })
    const isLast = approvers.length === 0 || approvers[approvers.length - 1].personId === personId
    if (isLast) {
      toast(t('appr.approvedToast', { name: hireName(hire) }))
      navigate('/hiring?hire=current')
    } else {
      toast(t('appr.personApproved', { name: findPerson(personId)?.name ?? '' }))
    }
  }

  return (
    <PeblFrame title={t('appr.title', { name: hireName(hire) })} subtitle={`${hire.title} · ${hire.city}`}>
      {first && (
        <div className="mb-6 flex items-center gap-3 rounded-theme bg-brand-50 px-4 py-3 text-brand-900" role="status">
          <Icon name="check" className="h-5 w-5" />
          <span className="font-medium">
            {t('appr.routed', { name: first.name, role: approvers[0].role })}
          </span>
        </div>
      )}

      <div className="grid grid-cols-5 gap-8">
        <div className="col-span-3">
          <h2 className="text-sm font-semibold text-slate-900">{t('appr.chain')}</h2>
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
                      {person.name} {isPriya && <span className="text-slate-500">{t('appr.you')}</span>}
                    </div>
                    <div className="text-sm text-slate-600">{person.title}</div>
                  </div>
                  {approved ? (
                    <Badge tone="success" icon="check">
                      {t('to.approved')}
                    </Badge>
                  ) : isNext ? (
                    isPriya ? (
                      <Button onClick={() => approve(a.personId)}>{t('appr.sendToPebl')}</Button>
                    ) : (
                      <div className="flex items-center gap-3">
                        <Badge tone="warning" icon="clock">
                          {t('to.waitingOn', { name: person.name.split(' ')[0] })}
                        </Badge>
                        <Button variant="secondary" onClick={() => approve(a.personId)}>
                          {t('timeoff.approveAs', { name: person.name.split(' ')[0] })}
                        </Button>
                      </div>
                    )
                  ) : (
                    <Badge>{t('appr.next')}</Badge>
                  )}
                </li>
              )
            })}
          </ol>
          {approvers.length === 0 && !done && (
            <Button className="mt-2" onClick={() => approve('priya-shah')}>
              {t('appr.submit')}
            </Button>
          )}
          {done && (
            <div className="mt-6">
              <ButtonLink to="/hiring?hire=current" iconRight="arrowRight">
                {t('appr.track')}
              </ButtonLink>
            </div>
          )}
        </div>

        <aside className="col-span-2 space-y-4">
          <div className="rounded-theme border border-slate-200 p-4 text-sm">
            <div className="font-semibold text-slate-900">{t('appr.rule')}</div>
            <p className="mt-1 text-slate-700">{rule?.description ?? t('appr.noRule')}</p>
            <p className="mt-2 flex items-center gap-2 text-slate-700">
              {t(rule?.basis === 'base_salary' ? 'appr.thisHireBase' : 'appr.thisHire', { amount: formatMoney(amountUsd, 'USD') })} <EstimateTag />
            </p>
            <Link to="/settings/configuration" className="mt-3 inline-block font-medium text-brand-700 hover:underline">
              {t('appr.viewRules')}
            </Link>
          </div>
          <p className="text-xs text-slate-500">
            {t('appr.foot')}
          </p>
        </aside>
      </div>
    </PeblFrame>
  )
}
