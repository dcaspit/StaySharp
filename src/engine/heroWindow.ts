export const ROOM_COLS = 11
export const ROOM_ROWS = 8
export const MIN_TILE = 28
export const DESKTOP_MIN_TILE = 52
export const MAX_TILE = 76
export const VIEW_PAD = 12
export const TITLE_BAR = 36
export const MIN_WINDOW_W = 320
export const MIN_WINDOW_H = 240

export type WindowLayout = {
  left: number
  top: number
  width: number
  height: number
  minimized: boolean
  closed: boolean
}

export type StageLayout = {
  tile: number
  originX: number
  originY: number
  roomW: number
  roomH: number
}

let savedLayout: WindowLayout | null = null

export function readWindowLayout() {
  return savedLayout
}

export function writeWindowLayout(layout: WindowLayout) {
  savedLayout = layout
}

export function fitTileSize(viewW: number, viewH: number, phone: boolean, reservedBottom = 0) {
  const availW = Math.max(180, viewW - VIEW_PAD * 2)
  const availH = Math.max(160, viewH - reservedBottom - 64)
  const byBox = Math.min(Math.floor(availW / ROOM_COLS), Math.floor(availH / ROOM_ROWS))
  if (phone) return Math.max(MIN_TILE, Math.min(44, byBox))
  const besideWindow = Math.floor((viewW - 448) / ROOM_COLS)
  const target = Math.round(Math.min((viewW * 0.5) / ROOM_COLS, (viewH * 0.56) / ROOM_ROWS, besideWindow))
  return Math.max(DESKTOP_MIN_TILE, Math.min(MAX_TILE, byBox, Math.max(DESKTOP_MIN_TILE, target)))
}

export function layoutStage({
  viewW,
  viewH,
  phone,
  tile,
}: {
  viewW: number
  viewH: number
  phone: boolean
  tile: number
}): StageLayout {
  let size = tile
  let roomW = ROOM_COLS * size
  let roomH = ROOM_ROWS * size
  if (phone) {
    const originX = Math.round((viewW - roomW) / 2)
    const originY = Math.max(52, Math.round((viewH - roomH) * 0.28))
    return { tile: size, originX, originY, roomW, roomH }
  }
  return {
    tile: size,
    originX: Math.round((viewW - roomW) / 2),
    originY: Math.round((viewH - roomH) / 2),
    roomW,
    roomH,
  }
}

export function defaultWindowLayout(viewW: number, viewH: number, phone: boolean): WindowLayout {
  if (phone) {
    return {
      left: 8,
      top: Math.max(VIEW_PAD, viewH - 292),
      width: Math.max(280, viewW - 16),
      height: 280,
      minimized: false,
      closed: false,
    }
  }
  return {
    left: 16,
    top: 68,
    width: 400,
    height: Math.min(420, Math.max(MIN_WINDOW_H, viewH - 120)),
    minimized: false,
    closed: false,
  }
}

export function clampWindowLayout(layout: WindowLayout, viewW: number, viewH: number): WindowLayout {
  const width = Math.min(Math.max(MIN_WINDOW_W, layout.width), Math.max(MIN_WINDOW_W, viewW - VIEW_PAD * 2))
  const height = Math.min(Math.max(MIN_WINDOW_H, layout.height), Math.max(MIN_WINDOW_H, viewH - VIEW_PAD * 2))
  const left = Math.min(Math.max(VIEW_PAD, layout.left), Math.max(VIEW_PAD, viewW - 80))
  const top = Math.min(Math.max(VIEW_PAD, layout.top), Math.max(VIEW_PAD, viewH - TITLE_BAR))
  return { ...layout, left, top, width, height }
}

export function rectsOverlap(
  a: { left: number; top: number; width: number; height: number },
  b: { left: number; top: number; width: number; height: number },
) {
  return a.left < b.left + b.width && a.left + a.width > b.left && a.top < b.top + b.height && a.top + a.height > b.top
}
