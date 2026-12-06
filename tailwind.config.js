/** @type {import('tailwindcss').Config} */
// Every colour is a CSS variable holding "r g b" channels, with a light and a dark value:
// - slate, surface and the status hues come from src/theme-colors.css (scripts/gen-theme-colors.mjs);
// - brand comes from the partner config at runtime (src/app/theme.ts), so the Pebl component
//   inherits HRConnect's theme in both modes.
// Dark mode is the "dark" class on <html> (src/app/colorScheme.ts).

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
const scale = (name) => Object.fromEntries(SHADES.map((s) => [s, `rgb(var(--c-${name}-${s}) / <alpha-value>)`]))
const HUES = ['slate', 'amber', 'sky', 'emerald', 'red', 'rose', 'orange', 'teal', 'lime', 'cyan']

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ...Object.fromEntries(HUES.map((h) => [h, scale(h)])),
        brand: Object.fromEntries([50, 100, 200, 500, 600, 700, 800, 900].map((s) => [s, `rgb(var(--brand-${s}) / <alpha-value>)`])),
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
      },
      // Nothing under 13px: labels, badges and notes stay readable on a projector.
      fontSize: {
        xs: ['13px', '18px'],
      },
      borderRadius: {
        theme: 'var(--radius)',
      },
      fontFamily: {
        sans: 'var(--font-sans)',
      },
    },
  },
  plugins: [],
}
