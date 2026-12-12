/**
 * Diff Horizon mark, from the official `logo-mark-light.svg`.
 * The artwork includes its own tile and hairline, so it is not wrapped in another background.
 * The tile, hairline, and horizon bar follow the theme; the sun and diff marks keep their colours.
 */
export function BrandMark({ className = 'h-7 w-7 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect
        x="0.375"
        y="0.375"
        width="63.25"
        height="63.25"
        rx="14"
        style={{ fill: 'var(--brand-tile)', stroke: 'var(--brand-tile-line)' }}
        strokeWidth="0.75"
      />
      <path d="M20 28 A12 12 0 0 1 44 28 Z" fill="#D9922E" />
      <rect x="12" y="28" width="40" height="4" rx="1" style={{ fill: 'var(--brand-tile-bar)' }} />
      <rect x="12" y="38.5" width="6" height="2" fill="#1F7A4D" />
      <rect x="14" y="36.5" width="2" height="6" fill="#1F7A4D" />
      <rect x="21" y="37" width="31" height="5" rx="2.5" fill="#1F7A4D" />
      <rect x="12" y="47.5" width="6" height="2" fill="#C2414A" />
      <rect x="21" y="46" width="20" height="5" rx="2.5" fill="#C2414A" />
    </svg>
  )
}
