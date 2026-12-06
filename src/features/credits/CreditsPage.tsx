import { Avatar, Card, PageHeader } from '../../components/ui'
import { portraitSources } from '../../data/portraits'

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
      <PageHeader title="Credits" subtitle="Everything in this demo that other people made, and the licence it's used under." />
      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-2 p-6">
          <h2 className="text-[17px] font-semibold text-slate-900">Portraits</h2>
          <p className="mt-2 text-sm text-slate-700">
            Stock photographs from Unsplash, used under the{' '}
            <a className="font-medium text-brand-700 hover:underline" href="https://unsplash.com/license" target="_blank" rel="noreferrer">
              Unsplash License
            </a>
            . The people pictured are not Northwind Labs staff: every name, role and salary in this demo is fictional.
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
            {people.map((slug) => (
              <li key={slug} className="flex items-center gap-3 text-sm">
                <Avatar name={nameOf(slug)} size="sm" />
                <span className="min-w-0">
                  <span className="block text-slate-900">Shown as {nameOf(slug)}</span>
                  <span className="block truncate font-mono text-xs text-slate-600">{portraitSources[slug]}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-[17px] font-semibold text-slate-900">Typeface</h2>
            <p className="mt-2 text-sm text-slate-700">Fustat by Kief Type Foundry, SIL Open Font License 1.1. Self-hosted.</p>
          </Card>
          <Card className="p-6">
            <h2 className="text-[17px] font-semibold text-slate-900">Icons</h2>
            <p className="mt-2 text-sm text-slate-700">Drawn after Lucide, ISC License.</p>
          </Card>
          <Card className="p-6">
            <h2 className="text-[17px] font-semibold text-slate-900">Figures</h2>
            <p className="mt-2 text-sm text-slate-700">Every cost, salary and legal rule is illustrative, for this demo. Not Pebl pricing or legal advice.</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
