import { describe, expect, it } from 'vitest'
import { desktopWindowWidth, phoneWindowWidth, placeHeroWindow } from './heroWindow'

describe('placeHeroWindow', () => {
  it('anchors the window above the hero and centers it horizontally', () => {
    const placed = placeHeroWindow({
      heroX: 400,
      heroTop: 300,
      heroBottom: 332,
      windowW: 470,
      windowH: 280,
      viewW: 1440,
      viewH: 800,
    })
    expect(placed.placement).toBe('above')
    expect(placed.top).toBe(300 - 10 - 280)
    expect(placed.left).toBe(400 - 235)
    expect(placed.notchX).toBe(235)
  })

  it('flips below the hero when the window would clip the top edge', () => {
    const placed = placeHeroWindow({
      heroX: 200,
      heroTop: 40,
      heroBottom: 72,
      windowW: 470,
      windowH: 280,
      viewW: 1440,
      viewH: 800,
    })
    expect(placed.placement).toBe('below')
    expect(placed.top).toBe(72 + 10)
  })

  it('clamps the window inside the viewport and slides the notch toward the hero', () => {
    const placed = placeHeroWindow({
      heroX: 30,
      heroTop: 400,
      heroBottom: 432,
      windowW: 470,
      windowH: 280,
      viewW: 500,
      viewH: 800,
    })
    expect(placed.left).toBe(8)
    expect(placed.left + 470).toBeLessThanOrEqual(500 - 8)
    expect(placed.notchX).toBeGreaterThanOrEqual(16)
    expect(placed.notchX).toBeLessThanOrEqual(470 - 16)
  })
})

describe('window widths', () => {
  it('keeps the desktop window near 470px and the phone window nearly full width', () => {
    expect(desktopWindowWidth(1440)).toBe(470)
    expect(phoneWindowWidth(390)).toBe(374)
  })
})
