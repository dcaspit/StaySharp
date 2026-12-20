export type BiomeId =
  | 'stone-keep'
  | 'scribe-vaults'
  | 'forked-caverns'
  | 'foundry-aqueducts'
  | 'mirror-spire'
  | 'prism-sanctum'
  | 'clockwork-citadel'
  | 'obsidian-library'
  | 'mistbound-mire'
  | 'crown-of-types'

export interface BiomePalette {
  sky: string
  ground: string
  path: string
  accent: string
  glow: string
  ink: string
  portal: string
}

export interface BiomeLandmark {
  x: number
  y: number
  kind: string
  label: string
}

export interface BiomePortal {
  name: string
  shortName: string
}

export interface DungeonBiome {
  dungeonIndex: number
  id: BiomeId
  name: string
  topic: string
  palette: BiomePalette
  positions: readonly (readonly [number, number])[]
  compact: readonly (readonly [number, number])[]
  west?: BiomePortal
  east?: BiomePortal
  landmarks: readonly BiomeLandmark[]
}

export const DUNGEON_BIOMES: readonly DungeonBiome[] = [
  {
    dungeonIndex: 1,
    id: 'stone-keep',
    name: 'Stone Keep Courtyard',
    topic: 'Calls, loops & arrays',
    palette: {
      sky: '#1b2438',
      ground: '#3a3f52',
      path: '#c9b48a',
      accent: '#ffcb60',
      glow: '#ff9a3c',
      ink: '#f4efe2',
      portal: '#8b7355',
    },
    positions: [
      [26, 70],
      [38, 54],
      [52, 70],
      [64, 52],
      [48, 38],
      [32, 30],
      [70, 28],
    ],
    compact: [
      [30, 72],
      [50, 62],
      [70, 70],
      [68, 48],
      [46, 42],
      [30, 32],
      [66, 24],
    ],
    east: { name: 'East Drawbridge', shortName: 'Drawbridge' },
    landmarks: [
      { x: 12, y: 18, kind: 'battlement', label: 'North battlements' },
      { x: 78, y: 16, kind: 'keep', label: 'Inner keep' },
      { x: 22, y: 50, kind: 'torch', label: 'Courtyard torch' },
      { x: 58, y: 64, kind: 'well', label: 'Keep well' },
    ],
  },
  {
    dungeonIndex: 2,
    id: 'scribe-vaults',
    name: "The Scribe's Vaults",
    topic: 'Objects & interfaces',
    palette: {
      sky: '#2a2118',
      ground: '#6a5134',
      path: '#e2c48a',
      accent: '#d4a24a',
      glow: '#f0d090',
      ink: '#fff4dc',
      portal: '#c9a227',
    },
    positions: [
      [26, 52],
      [36, 34],
      [46, 56],
      [56, 34],
      [66, 56],
      [74, 36],
      [76, 58],
    ],
    compact: [
      [30, 68],
      [50, 70],
      [70, 62],
      [68, 44],
      [46, 40],
      [30, 34],
      [58, 22],
    ],
    west: { name: 'West Drawbridge', shortName: 'Drawbridge' },
    east: { name: 'Crystal Archway', shortName: 'Crystal Arch' },
    landmarks: [
      { x: 24, y: 18, kind: 'shelf', label: 'Blueprint stacks' },
      { x: 50, y: 20, kind: 'pedestal', label: 'Brass pedestal' },
      { x: 74, y: 18, kind: 'scroll', label: 'Sealed writ' },
    ],
  },
  {
    dungeonIndex: 3,
    id: 'forked-caverns',
    name: 'The Forked Caverns',
    topic: 'Unions, narrowing & tuples',
    palette: {
      sky: '#1a1228',
      ground: '#2c2144',
      path: '#c9a6ff',
      accent: '#7ddea0',
      glow: '#b388ff',
      ink: '#f3e9ff',
      portal: '#6ee7b7',
    },
    positions: [
      [26, 50],
      [38, 30],
      [38, 70],
      [52, 50],
      [66, 30],
      [66, 70],
      [76, 50],
    ],
    compact: [
      [30, 50],
      [42, 28],
      [42, 70],
      [54, 50],
      [68, 28],
      [68, 70],
      [74, 50],
    ],
    west: { name: 'Crystal Archway', shortName: 'Crystal Arch' },
    east: { name: 'Sealed Frontier Gate', shortName: 'Frontier Gate' },
    landmarks: [
      { x: 32, y: 50, kind: 'amethyst', label: 'Amethyst fork' },
      { x: 68, y: 50, kind: 'jade', label: 'Jade fork' },
      { x: 50, y: 18, kind: 'crystal', label: 'Twin crystal seam' },
    ],
  },
  {
    dungeonIndex: 4,
    id: 'foundry-aqueducts',
    name: 'The Foundry Aqueducts',
    topic: 'Array & functional methods',
    palette: {
      sky: '#1c1410',
      ground: '#4a2c1c',
      path: '#d4843a',
      accent: '#ff7a2f',
      glow: '#ffb347',
      ink: '#ffe8d2',
      portal: '#c46a2b',
    },
    positions: [
      [26, 62],
      [38, 62],
      [48, 40],
      [58, 62],
      [68, 40],
      [74, 62],
      [76, 30],
    ],
    compact: [
      [30, 70],
      [50, 70],
      [70, 58],
      [50, 48],
      [30, 38],
      [50, 30],
      [70, 22],
    ],
    west: { name: 'Frontier Gate', shortName: 'Frontier Gate' },
    east: { name: 'Spire Causeway', shortName: 'Spire Causeway' },
    landmarks: [
      { x: 28, y: 22, kind: 'sluice', label: 'Molten sluice' },
      { x: 52, y: 78, kind: 'channel', label: 'Bronze channel' },
      { x: 74, y: 22, kind: 'pipe', label: 'Pipeline bridge' },
    ],
  },
  {
    dungeonIndex: 5,
    id: 'mirror-spire',
    name: 'The Mirror Spire',
    topic: 'Functions, closures & recursion',
    palette: {
      sky: '#12182c',
      ground: '#243056',
      path: '#9ad7ff',
      accent: '#7ec8ff',
      glow: '#d7f1ff',
      ink: '#eef7ff',
      portal: '#8eb6ff',
    },
    positions: [
      [28, 72],
      [50, 68],
      [70, 58],
      [52, 46],
      [32, 38],
      [50, 28],
      [68, 22],
    ],
    compact: [
      [32, 72],
      [58, 66],
      [70, 52],
      [44, 46],
      [30, 36],
      [52, 28],
      [70, 22],
    ],
    west: { name: 'Spire Causeway', shortName: 'Spire Causeway' },
    east: { name: 'Astral Rift Bridge', shortName: 'Rift Bridge' },
    landmarks: [
      { x: 50, y: 88, kind: 'stair', label: 'Spire stair' },
      { x: 18, y: 22, kind: 'portal', label: 'Echo portal' },
      { x: 82, y: 40, kind: 'mirror', label: 'Mirror ledge' },
    ],
  },
  {
    dungeonIndex: 6,
    id: 'prism-sanctum',
    name: 'The Prism Sanctum',
    topic: 'Generics & constraints',
    palette: {
      sky: '#10182a',
      ground: '#1c3358',
      path: '#8ef0ff',
      accent: '#ff7ad9',
      glow: '#7af0ff',
      ink: '#f4fbff',
      portal: '#c084fc',
    },
    positions: [
      [26, 42],
      [38, 26],
      [52, 40],
      [66, 26],
      [74, 48],
      [58, 66],
      [34, 68],
    ],
    compact: [
      [30, 30],
      [52, 22],
      [70, 34],
      [68, 52],
      [48, 58],
      [30, 66],
      [50, 74],
    ],
    west: { name: 'Astral Rift Bridge', shortName: 'Rift Bridge' },
    east: { name: 'Ironclad Ramparts', shortName: 'Ramparts' },
    landmarks: [
      { x: 50, y: 50, kind: 'prism', label: 'Heart prism' },
      { x: 20, y: 18, kind: 'rune', label: 'Facet rune' },
      { x: 82, y: 78, kind: 'crystal', label: 'Constraint crystal' },
    ],
  },
  {
    dungeonIndex: 7,
    id: 'clockwork-citadel',
    name: 'The Clockwork Citadel',
    topic: 'Classes & state machines',
    palette: {
      sky: '#1a1610',
      ground: '#3d3424',
      path: '#e0b15a',
      accent: '#f0c36a',
      glow: '#ffe09a',
      ink: '#fff4d8',
      portal: '#b8860b',
    },
    positions: [
      [50, 72],
      [32, 60],
      [26, 40],
      [40, 26],
      [64, 26],
      [74, 42],
      [68, 64],
    ],
    compact: [
      [50, 72],
      [32, 60],
      [30, 40],
      [42, 26],
      [66, 26],
      [72, 46],
      [64, 66],
    ],
    west: { name: 'Ironclad Ramparts', shortName: 'Ramparts' },
    east: { name: 'Archive Descent', shortName: 'Archive Descent' },
    landmarks: [
      { x: 50, y: 48, kind: 'gear', label: 'Master gear' },
      { x: 16, y: 78, kind: 'piston', label: 'Piston walk' },
      { x: 84, y: 18, kind: 'cog', label: 'Escapement' },
    ],
  },
  {
    dungeonIndex: 8,
    id: 'obsidian-library',
    name: 'The Obsidian Library',
    topic: 'Utility types & records',
    palette: {
      sky: '#0e1018',
      ground: '#1a1c28',
      path: '#8b7cff',
      accent: '#c4b5fd',
      glow: '#ddd6fe',
      ink: '#f5f3ff',
      portal: '#6d5bd0',
    },
    positions: [
      [26, 30],
      [26, 50],
      [26, 70],
      [46, 70],
      [64, 70],
      [64, 48],
      [76, 28],
    ],
    compact: [
      [30, 24],
      [30, 44],
      [30, 66],
      [50, 70],
      [70, 64],
      [70, 42],
      [70, 22],
    ],
    west: { name: 'Archive Descent', shortName: 'Archive Descent' },
    east: { name: 'Mire Causeway', shortName: 'Mire Causeway' },
    landmarks: [
      { x: 40, y: 22, kind: 'stack', label: 'Index stack' },
      { x: 50, y: 50, kind: 'ledger', label: 'Ledger alcove' },
      { x: 84, y: 70, kind: 'tome', label: 'Obsidian tome' },
    ],
  },
  {
    dungeonIndex: 9,
    id: 'mistbound-mire',
    name: 'The Mistbound Mire',
    topic: 'Guards, unknown & errors',
    palette: {
      sky: '#101816',
      ground: '#1d332c',
      path: '#7dba8a',
      accent: '#f0d27a',
      glow: '#9ae6b4',
      ink: '#e8fff2',
      portal: '#4d7c5a',
    },
    positions: [
      [26, 68],
      [38, 72],
      [50, 58],
      [40, 42],
      [56, 32],
      [70, 46],
      [76, 26],
    ],
    compact: [
      [30, 72],
      [50, 74],
      [70, 62],
      [52, 48],
      [32, 40],
      [52, 30],
      [70, 22],
    ],
    west: { name: 'Mire Causeway', shortName: 'Mire Causeway' },
    east: { name: 'Summit Steps', shortName: 'Summit Steps' },
    landmarks: [
      { x: 22, y: 22, kind: 'lantern', label: 'Bog lantern' },
      { x: 60, y: 70, kind: 'ward', label: 'Ward stone' },
      { x: 80, y: 72, kind: 'reed', label: 'Mist reeds' },
    ],
  },
  {
    dungeonIndex: 10,
    id: 'crown-of-types',
    name: 'The Crown of Types',
    topic: 'Mapped & conditional types',
    palette: {
      sky: '#070814',
      ground: '#161428',
      path: '#f5d76e',
      accent: '#ffe9a0',
      glow: '#fff4c4',
      ink: '#fffbea',
      portal: '#c9a227',
    },
    positions: [
      [26, 72],
      [38, 62],
      [50, 70],
      [42, 50],
      [58, 42],
      [68, 30],
      [76, 20],
    ],
    compact: [
      [30, 74],
      [50, 66],
      [70, 70],
      [40, 52],
      [60, 42],
      [42, 30],
      [68, 20],
    ],
    west: { name: 'Summit Steps', shortName: 'Summit Steps' },
    landmarks: [
      { x: 18, y: 18, kind: 'star', label: 'Summit star' },
      { x: 50, y: 20, kind: 'throne', label: 'Celestial throne' },
      { x: 78, y: 58, kind: 'obelisk', label: 'Obsidian marker' },
    ],
  },
]

export function getBiome(dungeonIndex: number): DungeonBiome {
  return DUNGEON_BIOMES[dungeonIndex - 1] ?? DUNGEON_BIOMES[0]
}

export function biomeForRoomDungeon(dungeonIndex: number) {
  return getBiome(dungeonIndex)
}
