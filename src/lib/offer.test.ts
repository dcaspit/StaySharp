import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hasPro, isLocked, PRO, PRO_FEATURES, PRO_ON_SALE, recordPurchase } from './offer.ts'
import { setTracker } from './track.ts'

describe('offer', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => setTracker(null))

  it('is off sale and ungated with no configuration', () => {
    expect(PRO.price).toBeNull()
    expect(PRO.checkoutUrl).toBeNull()
    expect(PRO_ON_SALE).toBe(false)
    expect(isLocked()).toBe(false)
    expect(PRO_FEATURES.length).toBeGreaterThan(0)
  })

  it('records a purchase in this browser and tracks it once', () => {
    const sink = vi.fn()
    setTracker(sink)
    expect(hasPro()).toBe(false)
    recordPurchase('test')
    expect(hasPro()).toBe(true)
    expect(sink).toHaveBeenCalledWith('paid', { source: 'test' })
  })

  it('never lets an analytics failure escape', () => {
    setTracker(() => {
      throw new Error('provider down')
    })
    expect(() => recordPurchase('test')).not.toThrow()
  })
})
