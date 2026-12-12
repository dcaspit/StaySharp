import { useEffect, useRef } from 'react'
import { PRO, PRO_FEATURES, PRO_ON_SALE } from '../lib/offer.ts'
import { track } from '../lib/track.ts'

/**
 * What Pro adds, one price, one button. Shown where someone wants more:
 * after the daily set, on a locked Practice tab, and on the landing page.
 */
export function ProOffer({
  placement,
  heading,
  intro,
}: {
  placement: 'landing' | 'recap' | 'practice'
  heading: string
  intro?: string
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    let seen = false
    const observer = new IntersectionObserver(
      (entries) => {
        if (seen || !entries.some((entry) => entry.isIntersecting)) return
        seen = true
        track('offer_seen', { placement, onSale: PRO_ON_SALE })
        observer.disconnect()
      },
      { threshold: 0.5 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [placement])

  return (
    <section ref={ref} className="pro-offer" aria-labelledby={`pro-${placement}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`pro-${placement}`} className="font-serif text-2xl leading-snug font-medium tracking-tight text-ink">
          {heading}
        </h2>
        <p className="text-sm font-semibold text-ink">{PRO_ON_SALE ? PRO.price : 'Not on sale yet'}</p>
      </div>
      {intro ? <p className="mt-2 text-sm leading-relaxed text-muted">{intro}</p> : null}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {PRO_FEATURES.map((feature) => (
          <li key={feature.title} className="text-sm leading-relaxed">
            <span className="block font-medium text-ink">{feature.title}</span>
            <span className="text-muted">{feature.body}</span>
          </li>
        ))}
      </ul>
      {PRO_ON_SALE && PRO.checkoutUrl ? (
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <a
            className="btn btn-primary"
            href={PRO.checkoutUrl}
            onClick={() => track('offer_clicked', { placement })}
          >
            Get Pro · {PRO.price}
          </a>
          <p className="text-xs leading-relaxed text-faint">
            There are no accounts yet, so Pro unlocks in the browser you buy it on.
          </p>
        </div>
      ) : (
        <p className="mt-5 text-xs leading-relaxed text-faint">
          {PRO.gated
            ? 'Pro is not on sale yet.'
            : 'Pro is not on sale yet. Until it is, everything above is free to use.'}
        </p>
      )}
    </section>
  )
}
