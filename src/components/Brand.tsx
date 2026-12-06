/**
 * Brand marks. HRConnect is fictional, so its logo is ours to draw.
 * Pebl appears only as a plain-text co-brand: no Pebl logo or brand assets (CLAUDE.md §9).
 */

/** HRConnect mark: an "H" whose crossbar is a link between two people, the connection. */
export function HRConnectMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="hrc-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1fa396" />
          <stop offset="1" stopColor="#0a4d4b" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#hrc-g)" />
      <path d="M10 8.5v15M22 8.5v15" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M10 16h12" stroke="#fff" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="16" r="3" fill="#fff" />
    </svg>
  )
}

export function HRConnectLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <HRConnectMark />
      <span className={`text-[17px] font-semibold tracking-tight ${inverted ? 'text-white' : 'text-slate-900'}`}>
        HR<span className={inverted ? 'text-brand-200' : 'text-brand-700'}>Connect</span>
      </span>
    </span>
  )
}

/** Plain-text co-brand mark. Text only, by design. */
export function PeblWordmark({ className = '' }: { className?: string }) {
  return <span className={`font-semibold tracking-tight text-slate-800 ${className}`}>Pebl</span>
}
