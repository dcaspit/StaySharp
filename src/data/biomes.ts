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

export interface BiomePortal {
  name: string
  shortName: string
}

export interface BiomeArt {
  wide: string
  compact: string
}

export interface DungeonBiome {
  dungeonIndex: number
  id: BiomeId
  name: string
  topic: string
  palette: BiomePalette
  art: BiomeArt
  positions: readonly (readonly [number, number])[]
  compact: readonly (readonly [number, number])[]
  west?: BiomePortal
  east?: BiomePortal
}

function art(id: BiomeId): BiomeArt {
  return {
    wide: `/maps/${id}-wide.webp`,
    compact: `/maps/${id}-mobile.webp`,
  }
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
      path: '#ffedb5',
      accent: '#ffcb60',
      glow: '#ff9a3c',
      ink: '#f4efe2',
      portal: '#8b7355',
    },
    art: art('stone-keep'),
    positions: [
      [12, 58],
      [24, 51],
      [36, 51],
      [50, 61],
      [63, 51],
      [76, 49],
      [87, 51],
    ],
    compact: [
      [16, 82],
      [32, 70],
      [56, 74],
      [50, 60],
      [34, 44],
      [70, 42],
      [86, 30],
    ],
    east: { name: 'East Drawbridge', shortName: 'Drawbridge' },
  },
  {
    dungeonIndex: 2,
    id: 'scribe-vaults',
    name: "The Scribe's Vaults",
    topic: 'Objects & interfaces',
    palette: {
      sky: '#2a2118',
      ground: '#6a5134',
      path: '#ffedb5',
      accent: '#d4a24a',
      glow: '#f0d090',
      ink: '#fff4dc',
      portal: '#c9a227',
    },
    art: art('scribe-vaults'),
    positions: [
      [13, 48],
      [29, 42],
      [42, 40],
      [54, 38],
      [66, 38],
      [77, 40],
      [87, 42],
    ],
    compact: [
      [14, 84],
      [30, 72],
      [40, 60],
      [52, 50],
      [64, 40],
      [76, 28],
      [88, 16],
    ],
    west: { name: 'West Drawbridge', shortName: 'Drawbridge' },
    east: { name: 'Crystal Archway', shortName: 'Crystal Arch' },
  },
  {
    dungeonIndex: 3,
    id: 'forked-caverns',
    name: 'The Forked Caverns',
    topic: 'Unions, narrowing & tuples',
    palette: {
      sky: '#1a1228',
      ground: '#2c2144',
      path: '#ffedb5',
      accent: '#7ddea0',
      glow: '#b388ff',
      ink: '#f3e9ff',
      portal: '#6ee7b7',
    },
    art: art('forked-caverns'),
    positions: [
      [12, 52],
      [28, 46],
      [38, 64],
      [50, 42],
      [62, 64],
      [74, 46],
      [86, 40],
    ],
    compact: [
      [12, 54],
      [30, 48],
      [26, 70],
      [50, 36],
      [74, 70],
      [72, 42],
      [88, 26],
    ],
    west: { name: 'Crystal Archway', shortName: 'Crystal Arch' },
    east: { name: 'Sealed Frontier Gate', shortName: 'Frontier Gate' },
  },
  {
    dungeonIndex: 4,
    id: 'foundry-aqueducts',
    name: 'The Foundry Aqueducts',
    topic: 'Array & functional methods',
    palette: {
      sky: '#1c1410',
      ground: '#4a2c1c',
      path: '#ffedb5',
      accent: '#ff7a2f',
      glow: '#ffb347',
      ink: '#ffe8d2',
      portal: '#c46a2b',
    },
    art: art('foundry-aqueducts'),
    positions: [
      [14, 48],
      [28, 58],
      [42, 62],
      [50, 62],
      [76, 52],
      [86, 42],
      [90, 26],
    ],
    compact: [
      [12, 56],
      [28, 64],
      [42, 58],
      [50, 62],
      [68, 50],
      [84, 36],
      [90, 20],
    ],
    west: { name: 'Frontier Gate', shortName: 'Frontier Gate' },
    east: { name: 'Spire Causeway', shortName: 'Spire Causeway' },
  },
  {
    dungeonIndex: 5,
    id: 'mirror-spire',
    name: 'The Mirror Spire',
    topic: 'Functions, closures & recursion',
    palette: {
      sky: '#12182c',
      ground: '#243056',
      path: '#ffedb5',
      accent: '#7ec8ff',
      glow: '#d7f1ff',
      ink: '#eef7ff',
      portal: '#8eb6ff',
    },
    art: art('mirror-spire'),
    positions: [
      [16, 74],
      [32, 64],
      [50, 62],
      [58, 52],
      [62, 40],
      [66, 30],
      [65, 16],
    ],
    compact: [
      [14, 82],
      [32, 72],
      [40, 58],
      [56, 54],
      [46, 42],
      [60, 32],
      [50, 14],
    ],
    west: { name: 'Spire Causeway', shortName: 'Spire Causeway' },
    east: { name: 'Astral Rift Bridge', shortName: 'Rift Bridge' },
  },
  {
    dungeonIndex: 6,
    id: 'prism-sanctum',
    name: 'The Prism Sanctum',
    topic: 'Generics & constraints',
    palette: {
      sky: '#10182a',
      ground: '#1c3358',
      path: '#ffedb5',
      accent: '#ff7ad9',
      glow: '#7af0ff',
      ink: '#f4fbff',
      portal: '#c084fc',
    },
    art: art('prism-sanctum'),
    positions: [
      [14, 58],
      [28, 54],
      [42, 52],
      [52, 46],
      [66, 52],
      [78, 50],
      [88, 46],
    ],
    compact: [
      [12, 84],
      [26, 72],
      [40, 62],
      [52, 52],
      [64, 40],
      [76, 28],
      [88, 16],
    ],
    west: { name: 'Astral Rift Bridge', shortName: 'Rift Bridge' },
    east: { name: 'Ironclad Ramparts', shortName: 'Ramparts' },
  },
  {
    dungeonIndex: 7,
    id: 'clockwork-citadel',
    name: 'The Clockwork Citadel',
    topic: 'Classes & state machines',
    palette: {
      sky: '#1a1610',
      ground: '#3d3424',
      path: '#ffedb5',
      accent: '#f0c36a',
      glow: '#ffe09a',
      ink: '#fff4d8',
      portal: '#b8860b',
    },
    art: art('clockwork-citadel'),
    positions: [
      [16, 62],
      [32, 62],
      [46, 60],
      [54, 62],
      [66, 60],
      [78, 56],
      [89, 54],
    ],
    compact: [
      [12, 78],
      [28, 70],
      [42, 64],
      [50, 62],
      [68, 60],
      [78, 52],
      [86, 46],
    ],
    west: { name: 'Ironclad Ramparts', shortName: 'Ramparts' },
    east: { name: 'Archive Descent', shortName: 'Archive Descent' },
  },
  {
    dungeonIndex: 8,
    id: 'obsidian-library',
    name: 'The Obsidian Library',
    topic: 'Utility types & records',
    palette: {
      sky: '#0e1018',
      ground: '#1a1c28',
      path: '#ffedb5',
      accent: '#c4b5fd',
      glow: '#ddd6fe',
      ink: '#f5f3ff',
      portal: '#6d5bd0',
    },
    art: art('obsidian-library'),
    positions: [
      [16, 52],
      [26, 58],
      [40, 54],
      [52, 54],
      [64, 54],
      [76, 56],
      [86, 50],
    ],
    compact: [
      [12, 84],
      [26, 72],
      [38, 62],
      [50, 52],
      [62, 42],
      [74, 32],
      [86, 20],
    ],
    west: { name: 'Archive Descent', shortName: 'Archive Descent' },
    east: { name: 'Mire Causeway', shortName: 'Mire Causeway' },
  },
  {
    dungeonIndex: 9,
    id: 'mistbound-mire',
    name: 'The Mistbound Mire',
    topic: 'Guards, unknown & errors',
    palette: {
      sky: '#101816',
      ground: '#1d332c',
      path: '#ffedb5',
      accent: '#f0d27a',
      glow: '#9ae6b4',
      ink: '#e8fff2',
      portal: '#4d7c5a',
    },
    art: art('mistbound-mire'),
    positions: [
      [14, 52],
      [24, 70],
      [42, 72],
      [38, 56],
      [62, 56],
      [78, 68],
      [86, 34],
    ],
    compact: [
      [14, 70],
      [30, 82],
      [46, 70],
      [50, 52],
      [66, 44],
      [76, 32],
      [88, 20],
    ],
    west: { name: 'Mire Causeway', shortName: 'Mire Causeway' },
    east: { name: 'Summit Steps', shortName: 'Summit Steps' },
  },
  {
    dungeonIndex: 10,
    id: 'crown-of-types',
    name: 'The Crown of Types',
    topic: 'Mapped & conditional types',
    palette: {
      sky: '#070814',
      ground: '#161428',
      path: '#ffedb5',
      accent: '#ffe9a0',
      glow: '#fff4c4',
      ink: '#fffbea',
      portal: '#c9a227',
    },
    art: art('crown-of-types'),
    positions: [
      [14, 74],
      [32, 62],
      [42, 54],
      [52, 46],
      [62, 38],
      [72, 30],
      [80, 24],
    ],
    compact: [
      [12, 84],
      [26, 74],
      [38, 64],
      [50, 54],
      [62, 42],
      [74, 30],
      [86, 18],
    ],
    west: { name: 'Summit Steps', shortName: 'Summit Steps' },
  },
]

export function getBiome(dungeonIndex: number): DungeonBiome {
  return DUNGEON_BIOMES[dungeonIndex - 1] ?? DUNGEON_BIOMES[0]
}

export function biomeForRoomDungeon(dungeonIndex: number) {
  return getBiome(dungeonIndex)
}
