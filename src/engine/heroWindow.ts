export const TILE = 32
export const ROOM_COLS = 11
export const ROOM_ROWS = 8
export const WINDOW_WIDTH = 470
export const WINDOW_GAP = 10
export const VIEW_PAD = 8
export const TRACE_HEIGHT = 34

export type WindowPlacement = 'above' | 'below'

export type PlacedWindow = {
  left: number
  top: number
  placement: WindowPlacement
  notchX: number
}

export function roomPixelSize() {
  return { width: ROOM_COLS * TILE, height: ROOM_ROWS * TILE }
}

export function placeHeroWindow({
  heroX,
  heroTop,
  heroBottom,
  windowW,
  windowH,
  viewW,
  viewH,
}: {
  heroX: number
  heroTop: number
  heroBottom: number
  windowW: number
  windowH: number
  viewW: number
  viewH: number
}): PlacedWindow {
  const maxLeft = Math.max(VIEW_PAD, viewW - windowW - VIEW_PAD)
  const left = Math.min(maxLeft, Math.max(VIEW_PAD, heroX - windowW / 2))
  const aboveTop = heroTop - WINDOW_GAP - windowH
  let placement: WindowPlacement = 'above'
  let top = aboveTop
  if (aboveTop < VIEW_PAD) {
    placement = 'below'
    top = heroBottom + WINDOW_GAP
  }
  const maxTop = Math.max(VIEW_PAD, viewH - windowH - VIEW_PAD)
  top = Math.min(maxTop, Math.max(VIEW_PAD, top))
  const notchX = Math.min(windowW - 16, Math.max(16, heroX - left))
  return { left, top, placement, notchX }
}

export function desktopWindowWidth(viewW: number) {
  return Math.min(WINDOW_WIDTH, Math.max(280, viewW - VIEW_PAD * 2))
}

export function phoneWindowWidth(viewW: number) {
  return Math.max(280, viewW - 16)
}
