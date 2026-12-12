import { useId, type ReactNode } from 'react'
import type { SessionStateResponse } from '../api/types.ts'
import { dailyStatus } from '../lib/daily.ts'
import { useNow } from '../lib/useNow.ts'
import { Banner } from './Banner.tsx'

const RAYS = Array.from({ length: 12 }, (_, index) => {
  const long = index % 2 === 0
  return {
    rotate: index * 30,
    y1: long ? 178 : 176,
    y2: long ? 158 : 164,
    delay: `${(index * 0.23).toFixed(2)}s`,
  }
})

export function SunHero({
  daily,
  busy,
  error,
  onStart,
  className = '',
  children,
}: {
  daily: SessionStateResponse | null
  busy: boolean
  error: string | null
  onStart: () => void
  className?: string
  /** Returning visitors: their streak and week sit under Start, and the overview cue goes away. */
  children?: ReactNode
}) {
  const now = useNow()
  const status = dailyStatus(daily, now)
  const label =
    status.state === 'in-progress' ? 'Resume' : status.state === 'done' ? 'See your recap' : 'Start'
  const note =
    status.state === 'ready'
      ? `MorningDiff #${status.number} · ${status.total} questions`
      : status.state === 'in-progress'
        ? `MorningDiff #${status.number} · ${status.answered} of ${status.total} answered`
        : status.state === 'done'
          ? `#${status.number} done · ${status.correct}/${status.total} · next set in ${status.nextIn}`
          : null
  const rawId = useId().replace(/:/g, '')
  const sun = `${rawId}-sun`
  const halo = `${rawId}-halo`
  const fade = `${rawId}-fade`
  const mask = `${rawId}-mask`
  const clip = `${rawId}-clip`

  return (
    <section className={`sun-stage ${className}`} aria-label="Today">
      <div className="sun-glow" aria-hidden="true" />
      <div className="sun-art">
        <svg viewBox="0 0 640 520" role="img" aria-label="A friendly sun rising over three diff lines">
          <defs>
            <radialGradient id={sun} cx="42%" cy="34%" r="78%">
              <stop offset="0" stopColor="#F9D58C" />
              <stop offset="0.45" stopColor="#F6C574" />
              <stop offset="1" stopColor="#EEA95C" />
            </radialGradient>
            <radialGradient id={halo} cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#F6C574" stopOpacity="0.5" />
              <stop offset="0.5" stopColor="#F6C574" stopOpacity="0.2" />
              <stop offset="1" stopColor="#F6C574" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1="0" y1="282" x2="0" y2="338">
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#000" />
            </linearGradient>
            <mask id={mask} maskUnits="userSpaceOnUse" x="-200" y="-200" width="1040" height="700">
              <rect x="-200" y="-200" width="1040" height="700" fill={`url(#${fade})`} />
            </mask>
            <clipPath id={clip}>
              <rect x="-200" y="-200" width="1040" height="560" />
            </clipPath>
          </defs>
          <g className="sun-halo-in">
            <g className="sun-halo-pulse">
              <circle cx="320" cy="330" r="250" fill={`url(#${halo})`} />
            </g>
          </g>
          <g mask={`url(#${mask})`}>
            <g className="sun-rise">
              <g className="sun-bob">
                <g className="sun-rays-fade">
                  <g className="sun-rays">
                    {RAYS.map((ray) => (
                      <line
                        key={ray.rotate}
                        className="sun-ray"
                        style={{ animationDelay: ray.delay }}
                        x1="320"
                        y1={ray.y1}
                        x2="320"
                        y2={ray.y2}
                        transform={`rotate(${ray.rotate} 320 330)`}
                      />
                    ))}
                  </g>
                </g>
              </g>
            </g>
          </g>
          <g clipPath={`url(#${clip})`}>
            <g className="sun-rise">
              <g className="sun-bob">
                <circle cx="320" cy="330" r="130" fill={`url(#${sun})`} />
                <ellipse className="sun-eye" cx="284" cy="306" rx="6" ry="7.5" fill="#6B4A33" />
                <ellipse className="sun-eye" cx="356" cy="306" rx="6" ry="7.5" fill="#6B4A33" />
                <path
                  d="M303 328q17 15 34 0"
                  stroke="#6B4A33"
                  strokeWidth="4.5"
                  fill="none"
                  strokeLinecap="round"
                />
                <circle cx="262" cy="325" r="9" fill="#E8907E" opacity="0.38" />
                <circle cx="378" cy="325" r="9" fill="#E8907E" opacity="0.38" />
              </g>
            </g>
          </g>
          <rect className="sun-ln sun-l1" x="120" y="360" width="400" height="7" rx="3.5" style={{ fill: 'var(--brand-sun-line)' }} />
          <rect className="sun-ln sun-l2" x="120" y="380" width="236" height="7" rx="3.5" fill="#D69AA0" />
          <rect className="sun-ln sun-l3" x="120" y="400" width="312" height="7" rx="3.5" fill="#8FB8A0" />
          <g className="sun-mk" strokeLinecap="round" strokeWidth="2.6">
            <path d="M96 383.5h10" stroke="#D69AA0" />
            <path d="M96 403.5h10M101 398.5v10" stroke="#8FB8A0" />
          </g>
        </svg>
        <div className="sun-cta">
          <button type="button" className="sun-start" data-state={status.state} disabled={busy} onClick={onStart}>
            {busy ? 'Preparing…' : label}
          </button>
          <p className="sun-note" aria-live="polite">
            {note ?? '\u00a0'}
          </p>
        </div>
      </div>
      {error ? (
        <div className="relative z-10 mt-3 w-[min(100%,22rem)] px-4">
          <Banner message={error} />
        </div>
      ) : null}
      {children ? (
        <div className="today-panel">{children}</div>
      ) : (
        <a className="sun-cue" href="#overview">
          <span>Overview</span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 6.2 8 11l5-4.8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      )}
    </section>
  )
}
