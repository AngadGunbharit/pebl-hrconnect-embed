import { useState } from 'react'
import { useStore } from '../../app/store'
import { useToast } from '../../components/Toast'
import { Avatar, Button, EstimateTag, Modal } from '../../components/ui'
import type { CountryCode } from '../../config/flags'
import { company } from '../../data/company'
import { countries } from '../../data/countries'
import { candidate, findPerson } from '../../data/people'
import { formatMoney } from '../../lib/money'
import { estimateCost } from './estimateCost'
import { t } from '../../i18n'

export function ShareEstimateModal({
  country,
  salary,
  includePopularBenefit,
  onClose,
}: {
  country: CountryCode
  salary: number
  includePopularBenefit: boolean
  onClose: () => void
}) {
  const { dispatch } = useStore()
  const toast = useToast()
  const finance = findPerson(company.billingContactId)!
  const e = estimateCost(country, salary, { includePopularBenefit })
  const [note, setNote] = useState(
    () => t('share.note', { name: finance.name.split(' ')[0], role: candidate.title.toLowerCase(), city: candidate.city }),
  )

  return (
    <Modal
      title={t('share.title')}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            icon="share"
            onClick={() => {
              dispatch({ type: 'shareEstimate', personId: finance.id, country, salary, includePopularBenefit })
              toast(t('share.sent', { name: finance.name, first: finance.name.split(' ')[0] }))
              onClose()
            }}
          >
            {t('share.send')}
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-3 rounded-theme border border-slate-200 p-3">
        <Avatar name={finance.name} size="sm" />
        <div className="text-sm">
          <div className="font-medium text-slate-900">{finance.name}</div>
          <div className="text-slate-600">{t('share.billing', { title: finance.title })}</div>
        </div>
      </div>
      <div className="mt-4 rounded-theme bg-slate-50 p-4 text-sm">
        <div className="flex items-center justify-between">
          <span className="font-medium text-slate-900">
            {candidate.title}, {countries[country].name}
          </span>
          <EstimateTag />
        </div>
        <div className="mt-2 text-slate-700">
          {t('share.totals', {
            monthly: formatMoney(e.monthlyTotal, e.currency),
            annual: formatMoney(e.annualTotal, e.currency),
            usd: formatMoney(e.usd.annualTotal, 'USD'),
          })}
        </div>
      </div>
      <label htmlFor="share-note" className="mt-4 block text-sm font-medium text-slate-800">
        {t('share.noteLabel')}
      </label>
      <textarea
        id="share-note"
        value={note}
        onChange={(ev) => setNote(ev.target.value)}
        rows={3}
        className="mt-1.5 block w-full rounded-theme border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
    </Modal>
  )
}
