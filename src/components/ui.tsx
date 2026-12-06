import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { portraitFor } from '../data/portraits'
import { Icon, type IconName } from './Icon'
import { t, tr } from '../i18n'

// ── Buttons ──────────────────────────────────────────────────

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const variants: Record<Variant, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 disabled:bg-slate-200 disabled:text-slate-600',
  secondary: 'bg-surface text-slate-900 border border-slate-300 hover:border-slate-900 disabled:text-slate-500 disabled:hover:border-slate-300',
  ghost: 'text-brand-700 hover:bg-brand-50 disabled:text-slate-500',
  danger: 'bg-surface text-red-700 border border-red-200 hover:bg-red-50',
}

const base =
  // Hover steps the colour; a press moves the button 1px down. No shadows, no gradients.
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-[color,background-color,border-color,transform] duration-150 cursor-pointer active:translate-y-px disabled:cursor-not-allowed disabled:active:translate-y-0 min-h-[40px]'

export function Button({
  variant = 'primary',
  icon,
  iconRight,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: IconName; iconRight?: IconName }) {
  return (
    <button type="button" className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {icon && <Icon name={icon} className="h-4 w-4" />}
      {children}
      {iconRight && <Icon name={iconRight} className="h-4 w-4" />}
    </button>
  )
}

export function ButtonLink({
  variant = 'primary',
  icon,
  iconRight,
  className = '',
  children,
  ...rest
}: LinkProps & { variant?: Variant; icon?: IconName; iconRight?: IconName }) {
  return (
    <Link className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {icon && <Icon name={icon} className="h-4 w-4" />}
      {children}
      {iconRight && <Icon name={iconRight} className="h-4 w-4" />}
    </Link>
  )
}

// ── Surfaces ─────────────────────────────────────────────────

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-theme border border-slate-200 bg-surface ${className}`}>{children}</div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        <h1 className="text-[34px] font-semibold leading-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-2 text-[15px] text-slate-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

// ── Badges and labels ────────────────────────────────────────

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info'

const tones: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
  brand: 'bg-brand-50 text-brand-800 ring-brand-200',
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  warning: 'bg-amber-50 text-amber-900 ring-amber-200',
  danger: 'bg-red-50 text-red-800 ring-red-200',
  info: 'bg-sky-50 text-sky-800 ring-sky-200',
}

export function Badge({ tone = 'neutral', icon, children }: { tone?: Tone; icon?: IconName; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}
    >
      {icon && <Icon name={icon} className="h-3.5 w-3.5" />}
      {children}
    </span>
  )
}

/** Every money figure carries this label (CLAUDE.md §8). */
export function EstimateTag({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600 ${className}`}>
      {t('common.estimate')}
    </span>
  )
}

const calloutEdge: Record<Tone, string> = {
  neutral: 'border-l-slate-400',
  brand: 'border-l-brand-600',
  success: 'border-l-emerald-600',
  warning: 'border-l-amber-500',
  danger: 'border-l-red-600',
  info: 'border-l-sky-600',
}
const calloutIcon: Record<Tone, string> = {
  neutral: 'text-slate-600',
  brand: 'text-brand-700',
  success: 'text-emerald-700',
  warning: 'text-amber-600',
  danger: 'text-red-700',
  info: 'text-sky-700',
}

export function Callout({
  tone = 'info',
  icon,
  title,
  children,
  action,
}: {
  tone?: Tone
  icon?: IconName
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
}) {
  const defaultIcon: Record<Tone, IconName> = {
    neutral: 'info',
    brand: 'lightbulb',
    success: 'check',
    warning: 'alert',
    danger: 'alert',
    info: 'info',
  }
  return (
    // A white panel with a coloured edge and icon; the words stay in ink. Tone shows in two ways (edge + icon), never colour alone.
    <div
      className={`flex gap-3 rounded-theme border border-slate-200 border-l-[3px] bg-surface p-4 ${calloutEdge[tone]}`}
      role={tone === 'danger' ? 'alert' : undefined}
    >
      <Icon name={icon ?? defaultIcon[tone]} className={`mt-0.5 h-5 w-5 shrink-0 ${calloutIcon[tone]}`} />
      <div className="min-w-0 flex-1 text-slate-900">
        <div className="text-sm font-semibold">{title}</div>
        {children && <div className="mt-1 text-sm text-slate-700">{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  )
}

// tone="person": each person keeps one color everywhere. All pairs pass WCAG AA.
const avatarTones = [
  'bg-sky-100 text-sky-800',
  'bg-lime-100 text-lime-900',
  'bg-amber-100 text-amber-900',
  'bg-rose-100 text-rose-800',
  'bg-emerald-100 text-emerald-800',
  'bg-cyan-100 text-cyan-900',
  'bg-orange-100 text-orange-900',
  'bg-teal-100 text-teal-800',
]
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

export function Avatar({ name, size = 'md', tone = 'person' }: { name: string; size?: 'sm' | 'md' | 'lg'; tone?: 'person' | 'brand' }) {
  const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-16 w-16 text-xl' }
  const photo = portraitFor(name)
  // Decorative: the name is always written beside the avatar.
  if (photo)
    return (
      <img
        src={photo}
        alt=""
        aria-hidden
        loading="lazy"
        decoding="async"
        className={`shrink-0 rounded-full bg-slate-100 object-cover ring-1 ring-slate-900/10 ${sizes[size]}`}
      />
    )
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
  const colors = tone === 'brand' ? 'bg-brand-100 text-brand-800' : avatarTones[hash(name) % avatarTones.length]
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${sizes[size]} ${colors}`}>
      {initials}
    </span>
  )
}

/** Plain-text co-brand mark. No Pebl logo assets. */
/** Marks a future concept (M4 to M6): shown to explain direction, not part of the MVP. */
export function FutureTag({ release, className = '' }: { release?: string; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md bg-sky-50 px-1.5 py-0.5 align-middle text-xs font-medium text-sky-800 ring-1 ring-inset ring-sky-200 ${className}`}>
      {release ? t('release.futureIn', { release }) : t('release.future')}
    </span>
  )
}

export function PoweredByPebl({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap text-xs text-slate-600 ${className}`}>
      {tr('common.poweredBy', { pebl: <span className="font-semibold text-slate-900">Pebl</span> })}
    </span>
  )
}

// ── Toggle ───────────────────────────────────────────────────

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? 'bg-brand-700' : 'bg-slate-300'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-surface shadow transition-transform duration-150 ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
      <span className="sr-only">{checked ? t('common.on') : t('common.off')}</span>
    </button>
  )
}

// ── Overlays ─────────────────────────────────────────────────

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}

export function Drawer({
  title,
  onClose,
  children,
  width = 'w-[520px]',
  footer,
}: {
  title: ReactNode
  onClose: () => void
  children: ReactNode
  width?: string
  footer?: ReactNode
}) {
  useEscape(onClose)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="fade-enter absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        className={`drawer-enter relative flex h-full max-w-full flex-col bg-surface shadow-2xl outline-none ${width}`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="text-base font-semibold text-slate-900">{title}</div>
          <button type="button" onClick={onClose} className="cursor-pointer rounded-md p-1.5 text-slate-500 hover:bg-slate-100" aria-label={t('common.close')}>
            <Icon name="x" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="border-t border-slate-200 px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}

export function Modal({
  title,
  onClose,
  children,
  footer,
  width = 'max-w-lg',
}: {
  title: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  width?: string
}) {
  useEscape(onClose)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div className="fade-enter absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        className={`modal-enter relative flex max-h-full w-full flex-col rounded-theme bg-surface shadow-2xl outline-none ${width}`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="text-base font-semibold text-slate-900">{title}</div>
          <button type="button" onClick={onClose} className="cursor-pointer rounded-md p-1.5 text-slate-500 hover:bg-slate-100" aria-label={t('common.close')}>
            <Icon name="x" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}

/** Marks what Pebl owns and every customer shares: country rules, contracts, legal readiness, payroll. */
export function SharedTag({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-slate-100 px-1.5 py-0.5 align-middle text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200 ${className}`}
    >
      <Icon name="lock" className="h-3 w-3" />
      {t('shared.same')}
    </span>
  )
}

/** Underlined tabs, the same style as the profile page. */
export function Tabs<T extends string>({ tabs, active, onChange, label }: { tabs: { id: T; label: string }[]; active: T; onChange: (id: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-slate-200">
      {tabs.map((tb) => (
        <button
          key={tb.id}
          role="tab"
          type="button"
          aria-selected={active === tb.id}
          onClick={() => onChange(tb.id)}
          className={`-mb-px shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors duration-150 ${
            active === tb.id ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          {tb.label}
        </button>
      ))}
    </div>
  )
}
