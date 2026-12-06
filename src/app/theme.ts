import { partner } from '../config/flags'

const channels = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const mix = (a: string, b: string, t: number) => {
  const [x, y] = [channels(a), channels(b)]
  return x.map((v, i) => Math.round(v * t + y[i] * (1 - t)))
}

/** Dark-mode card colour; matches --c-surface in src/theme-colors.css. */
const DARK_SURFACE = '#171716'

/**
 * The embedded Pebl component inherits HRConnect's tokens: color, radius, font.
 * Written as a stylesheet (not inline styles) so the dark-mode rules can override it.
 *
 * Dark mode derives from the same partner teal: solid fills (500 to 900) stay as they are, so the
 * primary button is still HRConnect teal; pale tints (50 to 200) become dark tints of it. Teal text
 * is lightened separately in index.css.
 */
export function applyPartnerTheme() {
  const b = partner.theme.brand
  const light = Object.entries(b).map(([s, hex]) => `--brand-${s}: ${channels(hex).join(' ')};`)
  const darkTints: Record<string, number[]> = {
    50: mix(b[900], DARK_SURFACE, 0.35),
    100: mix(b[800], DARK_SURFACE, 0.5),
    200: mix(b[700], DARK_SURFACE, 0.7),
  }
  const dark = Object.entries(darkTints).map(([s, rgb]) => `--brand-${s}: ${rgb.join(' ')};`)

  let el = document.getElementById('partner-theme') as HTMLStyleElement | null
  if (!el) {
    el = document.createElement('style')
    el.id = 'partner-theme'
    document.head.appendChild(el)
  }
  el.textContent = `:root { ${light.join(' ')} --radius: ${partner.theme.radius}; --font-sans: ${partner.theme.fontStack}; }
.dark { ${dark.join(' ')} }`
}
