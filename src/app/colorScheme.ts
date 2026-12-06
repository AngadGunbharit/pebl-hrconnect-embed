import { useEffect, useState } from 'react'

export type ColorScheme = 'light' | 'dark'
const KEY = 'hrconnect.colorScheme'

/** Saved choice, else light: the demo opens the same way every time. */
export function savedColorScheme(): ColorScheme {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function applyColorScheme(scheme: ColorScheme) {
  document.documentElement.classList.toggle('dark', scheme === 'dark')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', scheme === 'dark' ? '#0f0f0e' : '#f7f6f2')
}

export function useColorScheme() {
  const [scheme, setScheme] = useState<ColorScheme>(savedColorScheme)
  useEffect(() => {
    applyColorScheme(scheme)
    try {
      localStorage.setItem(KEY, scheme)
    } catch {
      // Private mode or storage off: the choice lasts until reload.
    }
  }, [scheme])
  return { scheme, toggle: () => setScheme((s) => (s === 'dark' ? 'light' : 'dark')) }
}
