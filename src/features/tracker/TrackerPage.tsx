import { useSearchParams } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Avatar, Badge, ButtonLink, Card, PageHeader } from '../../components/ui'
import { countries } from '../../data/countries'
import { nativeHires } from '../../data/hires'
import { formatShortDate } from '../../lib/dates'
import { HireSyncLine, useHrHire } from '../sync/SyncStatus'
import { HireDrawer, NativeHireDrawer } from './HireDrawer'
import { hasReached, hireName, startDateRisk, statusLabel, waitingOn, type Owner } from './status'
import { readiness } from '../employee/tasks'
import { t } from '../../i18n'


const ownerTone: Record<Owner, 'warning' | 'info' | 'neutral' | 'success'> = {
  you: 'warning',
  pebl: 'info',
  employee: 'neutral',
  none: 'success',
}

export function TrackerPage() {
  const { state } = useStore()
  const [params, setParams] = useSearchParams()
  const open = params.get('hire')
  // HRConnect shows the last status Pebl delivered, never one it hasn't confirmed.
  const confirmed = useHrHire()
  const hire = confirmed && confirmed.status !== 'draft' ? confirmed : null
  const close = () => setParams({})

  return (
    <>
      <PageHeader
        title={t('nav.hiring')}
        subtitle={t('tracker.subtitle')}
        actions={
          <ButtonLink to="/people/new" icon="plus">
            {t('tracker.newHire')}
          </ButtonLink>
        }
      />
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('tracker.caption')}</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-600">
              <th scope="col" className="px-4 py-3">{t('tracker.col.hire')}</th>
              <th scope="col" className="px-4 py-3">{t('tracker.col.location')}</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3">{t('tracker.col.start')}</th>
              <th scope="col" className="px-4 py-3">{t('tracker.col.status')}</th>
              <th scope="col" className="px-4 py-3">{t('tracker.col.whose')}</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3">{t('tracker.col.risk')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {hire && (
              <Row
                onOpen={() => setParams({ hire: 'current' })}
                name={hireName(hire)}
                title={hire.title}
                tag={<Badge tone="brand">{t('card.eor')}</Badge>}
                location={`${hire.city}, ${countries[hire.country].name}`}
                startDate={hire.startDate}
                status={statusLabel(hire.status, hire.firstName)}
                waiting={waitingOn(hire)}
                risk={startDateRisk(hire, state.now)}
                sync={<HireSyncLine />}
                note={
                  hasReached(hire, 'signed')
                    ? (() => {
                        const r = readiness({ ...hire, signed: true }).operational
                        return t('tracker.companyTasks', { done: r.done, total: r.total })
                      })()
                    : undefined
                }
              />
            )}
            {nativeHires.map((h) => (
              <Row
                key={h.id}
                onOpen={() => setParams({ hire: h.id })}
                name={h.name}
                title={h.title}
                tag={<Badge>{t('card.entityShort', { country: h.country })}</Badge>}
                location={`${h.city}, ${countries[h.country].name}`}
                startDate={h.startDate}
                status={h.status}
                waiting={{ owner: h.owner, text: h.waiting }}
                risk={{ atRisk: false, label: t('risk.onTrack') }}
              />
            ))}
          </tbody>
        </table>
      </Card>

      {open === 'current' && hire && <HireDrawer onClose={close} />}
      {nativeHires.some((h) => h.id === open) && <NativeHireDrawer hire={nativeHires.find((h) => h.id === open)!} onClose={close} />}
    </>
  )
}

function Row(props: {
  onOpen: () => void
  name: string
  title: string
  tag: React.ReactNode
  location: string
  startDate: string
  status: string
  waiting: { owner: Owner; text: string }
  risk: { atRisk: boolean; label: string }
  sync?: React.ReactNode
  /** Operational readiness, shown apart from the employment status. */
  note?: string
}) {
  return (
    <tr className="cursor-pointer hover:bg-slate-50" onClick={props.onOpen}>
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <Avatar name={props.name} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 whitespace-nowrap">
              <button
                type="button"
                className="cursor-pointer font-medium text-slate-900 hover:text-brand-800 hover:underline"
                onClick={(e) => {
                  e.stopPropagation()
                  props.onOpen()
                }}
              >
                {props.name}
              </button>
              {props.tag}
            </div>
            <div className="truncate text-xs text-slate-600">{props.title}</div>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-4 py-4 text-slate-700">
        {props.location.split(', ')[0]}
        <div className="text-xs text-slate-500">{props.location.split(', ')[1]}</div>
      </td>
      <td className="whitespace-nowrap px-4 py-4 text-slate-700">{formatShortDate(props.startDate)}</td>
      <td className="px-4 py-4">
        <Badge>{props.status}</Badge>
        {props.sync}
        {props.note && <div className="mt-1 whitespace-nowrap text-xs text-slate-500">{props.note}</div>}
      </td>
      <td className="px-4 py-4">
        <Badge tone={ownerTone[props.waiting.owner]}>{props.waiting.text}</Badge>
      </td>
      <td className="px-4 py-4">
        <Badge tone={props.risk.atRisk ? 'danger' : 'success'} icon={props.risk.atRisk ? 'alert' : 'check'}>
          {props.risk.label}
        </Badge>
      </td>
    </tr>
  )
}
