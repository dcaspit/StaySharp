import { describe, expect, it } from 'vitest'
import {
  clampWindowLayout,
  defaultWindowLayout,
  fitTileSize,
  layoutStage,
  rectsOverlap,
} from './heroWindow'

describe('fitTileSize', () => {
  it('scales desktop rooms into the 52–76px tile range', () => {
    const tile = fitTileSize(1440, 770, false)
    expect(tile).toBeGreaterThanOrEqual(52)
    expect(tile).toBeLessThanOrEqual(76)
  })

  it('fits a phone room into the upper stage', () => {
    expect(fitTileSize(390, 520, true, 280)).toBeLessThanOrEqual(44)
  })
})

describe('layoutStage', () => {
  it('centers the dungeon island and keeps the default desktop window beside it', () => {
    const tile = fitTileSize(1440, 770, false)
    const windowRect = defaultWindowLayout(1440, 770, false)
    const stage = layoutStage({
      viewW: 1440,
      viewH: 770,
      phone: false,
      tile,
    })
    expect(stage.originX).toBeGreaterThanOrEqual(windowRect.left + windowRect.width)
    expect(
      rectsOverlap(windowRect, {
        left: stage.originX,
        top: stage.originY,
        width: stage.roomW,
        height: stage.roomH,
      }),
    ).toBe(false)
  })
})

describe('clampWindowLayout', () => {
  it('keeps the title bar reachable inside the viewport', () => {
    const clamped = clampWindowLayout(
      { left: -40, top: 900, width: 200, height: 100, minimized: false, closed: false },
      1440,
      770,
    )
    expect(clamped.left).toBe(12)
    expect(clamped.top).toBeLessThanOrEqual(770 - 36)
    expect(clamped.width).toBeGreaterThanOrEqual(320)
    expect(clamped.height).toBeGreaterThanOrEqual(240)
  })
})
