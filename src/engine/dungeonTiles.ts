export function texture(index: number) {
  return { backgroundPosition: `${((index % 4) * 100) / 3}% ${Math.floor(index / 4) * 25}%` }
}

export function terrainIndex(tiles: string[], order: number, x: number, y: number) {
  const tile = tiles[y][x]
  const seed = (x * 31 + y * 47 + x * y * 11 + order * 13) % 37
  if (tile === '~') return 12 + (seed % 2)
  if (tile !== '#') return 8 + (seed % 4)
  const below = tiles[y + 1]?.[x]
  if (below && below !== '#') {
    if (x % 4 === 2) return 5
    if (seed % 5 === 1) return 7
    if (seed % 3 === 0) return 18
    return seed % 2 ? 6 : 4
  }
  return seed % 11 === 0 ? 2 : seed % 7 === 0 ? 1 : seed % 9 === 0 ? 3 : 0
}

export function tileClass(index: number, tiles: string[], x: number, y: number) {
  const classes: string[] = []
  if (index === 5) classes.push('torch')
  else if (index === 12 || index === 13) classes.push('lava')
  else if (index >= 8 && index <= 11) classes.push('floor')
  else if ((index >= 4 && index <= 7) || index === 18) classes.push('wall-face')
  else classes.push('wall-cap')
  if (tiles[y][x] !== '#' && tiles[y - 1]?.[x] === '#') classes.push('cast-shadow')
  if (tiles[y][x] === 'S') classes.push('entry')
  return classes.join(' ')
}
