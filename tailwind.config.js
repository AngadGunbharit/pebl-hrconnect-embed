/** @type {import('tailwindcss').Config} */
// Brand colors and radius come from CSS variables set from the partner config
// (src/config/flags.ts → partner.theme), so the Pebl component inherits HRConnect's theme.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // One warm near-black ink and a paper ground, instead of Tailwind's default cool slate.
      // Same luminance steps as slate, so every AA pair still holds (500 on white is 5.1:1).
      colors: {
        slate: {
          50: '#f7f6f2',
          100: '#efeee9',
          200: '#e3e1db',
          300: '#cfccc4',
          400: '#a29e96',
          500: '#6e6a63',
          600: '#55514b',
          700: '#3f3c37',
          800: '#2a2824',
          900: '#1b1a17',
          950: '#0f0e0c',
        },
        brand: {
          50: 'var(--brand-50)',
          100: 'var(--brand-100)',
          200: 'var(--brand-200)',
          500: 'var(--brand-500)',
          600: 'var(--brand-600)',
          700: 'var(--brand-700)',
          800: 'var(--brand-800)',
          900: 'var(--brand-900)',
        },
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
