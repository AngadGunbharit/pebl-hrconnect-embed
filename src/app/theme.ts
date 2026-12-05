import { partner } from '../config/flags'

/** The embedded Pebl component inherits HRConnect's tokens: color, radius, font. */
export function applyPartnerTheme() {
  const root = document.documentElement.style
  for (const [shade, hex] of Object.entries(partner.theme.brand)) {
    root.setProperty(`--brand-${shade}`, hex)
  }
  root.setProperty('--radius', partner.theme.radius)
  root.setProperty('--font-sans', partner.theme.fontStack)
}
