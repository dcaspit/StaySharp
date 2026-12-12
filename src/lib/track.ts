/**
 * Funnel events. One wrapper so the analytics provider can be chosen later
 * (owner decision pending; Vercel Analytics is the recommendation).
 * Does nothing by default. In development it logs to the console.
 */
export type FunnelEvent =
  | 'visit'
  | 'daily_started'
  | 'daily_finished'
  | 'offer_seen'
  | 'offer_clicked'
  | 'paid'

export type EventProps = Record<string, string | number | boolean>

type Sink = (event: FunnelEvent, props: EventProps) => void

let sink: Sink | null = null

/** Plug in a provider, e.g. `setTracker((event, props) => va.track(event, props))`. */
export function setTracker(next: Sink | null): void {
  sink = next
}

export function track(event: FunnelEvent, props: EventProps = {}): void {
  try {
    if (sink) sink(event, props)
    else if (import.meta.env.DEV) console.debug('[track]', event, props)
  } catch {
    // Analytics must never break the app.
  }
}
