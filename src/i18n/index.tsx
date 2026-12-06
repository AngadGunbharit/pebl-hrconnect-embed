/**
 * Translation layer. No library: a flat dictionary per language, typed against English,
 * so a missing translation fails the build.
 *
 * t() works anywhere (components, status labels, validation), reading the current language.
 * Changing language re-renders the whole app from <App> (it consumes useLocale), without remounting,
 * so forms and demo state survive the switch.
 *
 * What is not translated: people's own data (names, job titles, departments), the company name,
 * and the Pebl and HRConnect names. Country names come from Intl.DisplayNames.
 */
import { createContext, Fragment, createElement, useContext, useEffect, useState, type ReactNode } from 'react'
import type { CountryCode } from '../config/flags'
import { en, type MessageKey } from './en'
import { es } from './es'
import { hi } from './hi'
import { pt } from './pt'

export type Locale = 'en' | 'es' | 'pt' | 'hi'

export const LOCALES: { id: Locale; label: string; intl: string }[] = [
  { id: 'en', label: 'English', intl: 'en-US' },
  { id: 'es', label: 'Español', intl: 'es-ES' },
  { id: 'pt', label: 'Português', intl: 'pt-PT' },
  { id: 'hi', label: 'हिन्दी', intl: 'hi-IN' },
]

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, es, pt, hi }
const KEY = 'hrconnect.locale'

let current: Locale = savedLocale()

function savedLocale(): Locale {
  try {
    const v = localStorage.getItem(KEY)
    return LOCALES.some((l) => l.id === v) ? (v as Locale) : 'en'
  } catch {
    return 'en'
  }
}

export const getLocale = () => current
/** BCP 47 tag for Intl formatters: "pt-PT". */
export const intlLocale = () => LOCALES.find((l) => l.id === current)!.intl

export type Vars = Record<string, string | number>

/**
 * Values every sentence can use without passing them: {company} is the active customer's name,
 * so switching customers renames the company everywhere. Registered by src/data/customers.
 */
const globals: Record<string, () => string> = {}
export function registerGlobalVar(name: string, read: () => string) {
  globals[name] = read
}

/** t('home.greeting', { name: 'Priya' }) → "Good morning, Priya". Falls back to English, then the key. */
export function t(key: MessageKey, vars?: Vars): string {
  const s = dictionaries[current][key] ?? en[key] ?? key
  if (!vars && !s.includes('{')) return s
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (vars && k in vars ? String(vars[k]) : k in globals ? globals[k]() : m))
}

/**
 * A sentence with React parts in it, each language keeping its own word order:
 * tr('common.poweredBy', { pebl: <b>Pebl</b> }).
 */
export function tr(key: MessageKey, parts: Record<string, ReactNode>): ReactNode {
  const pieces = t(key).split(/(\{\w+\})/g)
  return createElement(
    Fragment,
    null,
    ...pieces.map((p, i) => {
      const m = p.match(/^\{(\w+)\}$/)
      return m && m[1] in parts ? createElement(Fragment, { key: i }, parts[m[1]]) : p
    }),
  )
}

/** Plurals: picks "<key>.one" or "<key>.other" with Intl.PluralRules, and passes {count}. */
export function tp(key: string, count: number, vars?: Vars): string {
  const form = new Intl.PluralRules(intlLocale()).select(count) === 'one' ? 'one' : 'other'
  return t(`${key}.${form}` as MessageKey, { count, ...vars })
}

/** Country name in the current language, from the browser's own data: "Portugal", "पुर्तगाल". */
export function countryName(code: CountryCode | string): string {
  try {
    return new Intl.DisplayNames([intlLocale()], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

const LocaleContext = createContext<{ locale: Locale; setLocale: (l: Locale) => void }>({ locale: 'en', setLocale: () => {} })

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setState] = useState<Locale>(current)
  useEffect(() => {
    document.documentElement.lang = intlLocale()
  }, [locale])
  const setLocale = (l: Locale) => {
    current = l
    try {
      localStorage.setItem(KEY, l)
    } catch {
      // Storage off: the choice lasts until reload.
    }
    setState(l)
  }
  return <LocaleContext.Provider value={{ locale, setLocale }}>{children}</LocaleContext.Provider>
}

export const useLocale = () => useContext(LocaleContext)
