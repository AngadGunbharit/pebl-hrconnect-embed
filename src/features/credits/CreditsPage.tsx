import { Avatar, Card, PageHeader } from '../../components/ui'
import { portraitSources } from '../../data/portraits'
import { t, tr } from '../../i18n'

const people = Object.keys(portraitSources)
const nameOf = (slug: string) =>
  slug
    .split('-')
    .map((w) => (w === 'ines' ? 'Inês' : w[0].toUpperCase() + w.slice(1)))
    .join(' ')

/** What this demo uses that others made, and on what terms. */
export function CreditsPage() {
  return (
    <div>
      <PageHeader title={t('nav.credits')} subtitle={t('credits.subtitle')} />
      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-2 p-6">
          <h2 className="text-[17px] font-semibold text-slate-900">{t('credits.portraits')}</h2>
          <p className="mt-2 text-sm text-slate-700">
            {tr('credits.portraitsBody', {
              license: (
                <a className="font-medium text-brand-700 hover:underline" href="https://unsplash.com/license" target="_blank" rel="noreferrer">
                  {t('credits.license')}
                </a>
              ),
            })}
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
            {people.map((slug) => (
              <li key={slug} className="flex items-center gap-3 text-sm">
                <Avatar name={nameOf(slug)} size="sm" />
                <span className="min-w-0">
                  <span className="block text-slate-900">{t('credits.shownAs', { name: nameOf(slug) })}</span>
                  <span className="block truncate font-mono text-xs text-slate-600">{portraitSources[slug]}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-[17px] font-semibold text-slate-900">{t('credits.typeface')}</h2>
            <p className="mt-2 text-sm text-slate-700">{t('credits.typefaceBody')}</p>
          </Card>
          <Card className="p-6">
            <h2 className="text-[17px] font-semibold text-slate-900">{t('credits.icons')}</h2>
            <p className="mt-2 text-sm text-slate-700">{t('credits.iconsBody')}</p>
          </Card>
          <Card className="p-6">
            <h2 className="text-[17px] font-semibold text-slate-900">{t('credits.figures')}</h2>
            <p className="mt-2 text-sm text-slate-700">{t('credits.figuresBody')}</p>
          </Card>
          <Card className="p-6">
            <h2 className="text-[17px] font-semibold text-slate-900">{t('credits.translations')}</h2>
            <p className="mt-2 text-sm text-slate-700">{t('credits.translationsBody')}</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
