import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { Icon } from './Icon'

const inputBase =
  'block w-full rounded-theme border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-50'

interface FieldProps {
  id: string
  label: string
  hint?: ReactNode
  error?: string
  /** Shown as a small "From HRConnect" chip: fields that carried over from her setup. */
  source?: string
  children?: ReactNode
}

export function FieldShell({ id, label, hint, error, source, children }: FieldProps) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-800">
          {label}
        </label>
        {source && <span className="text-[11px] font-medium text-brand-700">{source}</span>}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-sm text-red-700" role="alert">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-600">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export function TextField({
  id,
  label,
  hint,
  error,
  source,
  suffix,
  prefix,
  ...rest
}: FieldProps & InputHTMLAttributes<HTMLInputElement> & { suffix?: string; prefix?: string }) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} source={source}>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-500">{prefix}</span>}
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`${inputBase} ${error ? 'border-red-400' : 'border-slate-300'} ${prefix ? 'pl-8' : ''} ${suffix ? 'pr-28' : ''}`}
          {...rest}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-500">{suffix}</span>
        )}
      </div>
    </FieldShell>
  )
}

export function SelectField({
  id,
  label,
  hint,
  error,
  source,
  children,
  ...rest
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} source={source}>
      <select
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`${inputBase} cursor-pointer ${error ? 'border-red-400' : 'border-slate-300'}`}
        {...rest}
      >
        {children}
      </select>
    </FieldShell>
  )
}
