import { track } from './track.ts'

/**
 * The paid offer. Everything that is still the owner's call is configuration:
 * the price, where the button goes, and whether anything is locked.
 * With nothing set, Pro reads "not on sale yet" and every feature stays free.
 */
const env = import.meta.env

export const PRO = {
  price: env.VITE_PRO_PRICE?.trim() || null,
  checkoutUrl: env.VITE_PRO_CHECKOUT_URL?.trim() || null,
  gated: env.VITE_PRO_GATING?.trim().toLowerCase() === 'true',
} as const

/** On sale only with both a price and a destination. */
export const PRO_ON_SALE = PRO.price !== null && PRO.checkoutUrl !== null

/** Proposed split, not yet confirmed. Every line here exists in the app today. */
export const PRO_FEATURES: readonly { title: string; body: string }[] = [
  { title: 'Practice any time', body: 'Extra sessions beyond the daily five, of 5 or 10 questions.' },
  { title: 'Filters', body: 'Narrow a session to your languages, a kind of question, or one format.' },
  { title: 'Your misses come back', body: 'Questions you got wrong return in Practice after 1, 3, and 7 days.' },
  { title: 'Drill a weak spot', body: 'Open any cell of the mastery map as a focused session.' },
]

export const FREE_FEATURES: readonly string[] = [
  "Today's five questions, every day",
  'Your streak, with one missed day a week forgiven',
  'The recap and a share line',
  'The mastery map',
]

const PRO_KEY = 'staysharp.pro'

/** Browser-local entitlement. There are no accounts, so it is not synced and not tamper-proof. */
export function hasPro(): boolean {
  try {
    return localStorage.getItem(PRO_KEY) === '1'
  } catch {
    return false
  }
}

/** True when a paid feature should be locked for this visitor. */
export function isLocked(): boolean {
  return PRO.gated && !hasPro()
}

/**
 * The single place a purchase unlocks Pro and is counted.
 * NOT WIRED: how a buyer gets here (Stripe redirect, a code, a pre-order) is an open decision.
 */
export function recordPurchase(source: string): void {
  try {
    localStorage.setItem(PRO_KEY, '1')
  } catch {
    // Storage blocked; the purchase is still tracked.
  }
  track('paid', { source })
}
