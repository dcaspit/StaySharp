import type { BadgeDefinition, QuestNode, Track } from '../../types/rpg'

// # stone, . floor, S spawn, K key, D door, ~ lava, M guard, W warden.
const chambers: Omit<QuestNode, 'order' | 'mapPosition' | 'kind' | 'badgeReward'>[] = [
  {
    id: 'first-gate',
    title: 'The First Gate',
    concept: 'Function calls',
    lesson: 'calls',
    xpReward: 100,
    subtitle: 'Walk right to collect the key. Open the door from the tile beside it.',
    tip: 'Each line calls a function. The quoted direction is a string. The second argument is the number of tiles to move.',
    hint: 'Count the tiles between you and the key, including the key itself. Change 2 to 4, then run again.',
    explanation:
      'You changed the distance argument without changing the function. Calls run in order, so the key was in your pack before openDoor().',
    starter: '// Change the distance.\nmove("right", 2);\nopenDoor();',
    tiles: [
      '###########',
      '###....####',
      '##..##...##',
      '##.....####',
      '#.S...KD###',
      '##.....####',
      '###..######',
      '###########',
    ],
  },
  {
    id: 'embers',
    title: 'Ember Crossing',
    concept: 'Sequencing',
    lesson: 'sequence',
    xpReward: 140,
    subtitle: 'Jump over the lava, strike the guard, then walk down to the key and open the gate.',
    tip: 'Moving sets your facing direction. jump() crosses one lava tile and lands beyond it. attack() strikes a guard one tile ahead.',
    hint: 'After jump(), call attack(); then move("down", 4); before you open the door.',
    explanation:
      'Even calls with no arguments need parentheses. Moving down before attacking would turn you away from the guard.',
    starter: 'move("right", 4);\njump();\n// Attack, then move down.\n\nopenDoor();',
    tiles: [
      '###########',
      '#S....~.M.#',
      '##..##~..##',
      '#######.###',
      '#######.###',
      '######.K.##',
      '#######D###',
      '###########',
    ],
  },
  {
    id: 'twins',
    title: 'Twin Locks',
    concept: 'Typed constants',
    lesson: 'types',
    xpReward: 120,
    subtitle: 'Use one numeric constant for both moves. Go up, then right, collecting both keys.',
    tip: 'const steps: number = 2; declares a number. Quotes turn a number into text. Pass the name steps to reuse the value.',
    hint: 'Set const steps: number = 3; then use steps as the second argument of both move calls.',
    explanation:
      'The annotation : number tells TypeScript which values are valid. Reusing steps keeps the two distances in sync.',
    starter:
      'const steps: number = "3";\nmove("up", steps);\n// Use steps again to turn right.\n\nopenDoor();',
    tiles: [
      '###########',
      '###.##..###',
      '##.K..KD###',
      '###.##..###',
      '###.#######',
      '##.S..#####',
      '###..######',
      '###########',
    ],
  },
  {
    id: 'stairs',
    title: 'Endless Stairs',
    concept: 'Counted loops',
    lesson: 'loop',
    xpReward: 140,
    subtitle: 'Climb three identical steps using a for loop. Each step goes two tiles right and one up.',
    tip: 'let i = 0 starts a counter. i < 2 tests it before each pass. i++ adds one after the body runs.',
    hint: 'Use i < 3 and add move("up", 1); inside the braces. Open the door after the loop.',
    explanation: 'The counter took values 0, 1 and 2. The loop ended before 3, and you opened the exit once.',
    starter: 'for (let i = 0; i < 2; i++) {\n  move("right", 2);\n  // Climb one tile.\n}\nopenDoor();',
    tiles: [
      '###########',
      '#######D###',
      '#######K..#',
      '#####K..###',
      '###K..#####',
      '#S..#######',
      '#..########',
      '###########',
    ],
  },
  {
    id: 'watch',
    title: 'The Watch',
    concept: 'Boolean conditions',
    lesson: 'condition',
    xpReward: 160,
    subtitle: 'Use if and enemyAhead() to strike only when a guard blocks the corridor.',
    tip: 'enemyAhead() returns a boolean. An if block runs only when its condition is true. Swinging at empty air stops your run.',
    hint: 'Inside the loop, put attack(); inside if (enemyAhead()) { ... } before moving one tile.',
    explanation:
      'The same loop checked a different tile on every pass. A boolean let the program react to the board instead of memorizing positions.',
    starter:
      'for (let i = 0; i < 7; i++) {\n  if (enemyAhead()) {\n    // What should happen here?\n  }\n  move("right", 1);\n}\nopenDoor();',
    tiles: [
      '###########',
      '###..##..##',
      '##..####.##',
      '#SM..M.MKD#',
      '###..##..##',
      '##..####.##',
      '###########',
      '###########',
    ],
  },
  {
    id: 'echo',
    title: 'Echo Vault',
    concept: 'Typed functions',
    lesson: 'function',
    xpReward: 180,
    subtitle: 'Define a function with a number parameter. Call it twice to cross both lava channels.',
    tip: 'In function cross(steps: number): void, steps is a parameter and void means this function returns no value.',
    hint: 'Move right by steps, then jump(). Call cross(1); and cross(2); before openDoor().',
    explanation:
      'Each call provided its own argument. You reused one block of code with different distances.',
    starter:
      'function cross(steps: number): void {\n  move("right", steps);\n  // Jump the gap.\n}\n\ncross(1);\n// Call cross again.\nopenDoor();',
    tiles: [
      '###########',
      '##.#..#.###',
      '#..~..#~..#',
      '#S.~K..~KD#',
      '##.~..#~.##',
      '###~###~###',
      '###########',
      '###########',
    ],
  },
  {
    id: 'warden',
    title: 'The Last Warden',
    concept: 'Arrays & for…of',
    lesson: 'array',
    xpReward: 360,
    subtitle:
      'Build a Direction[] route. Travel two tiles per turn, defeat the sentries and Warden, then escape.',
    tip: 'Direction is our type for the four direction strings. for (const dir of route) visits each array element in order. Check for enemies after each move.',
    hint: 'Use ["right", "right", "down", "left", "down"]. After each move, use if (enemyAhead()) { attack(); }.',
    explanation:
      'You used a typed array as a route, a loop to read it and a condition to fight only when needed. You escaped the TypeScript dungeon!',
    starter:
      'const route: Direction[] = ["right", "right"];\n\nfor (const dir of route) {\n  move(dir, 2);\n  // Check for a guard here.\n}\nopenDoor();',
    tiles: [
      '###########',
      '#S.KMKM####',
      '#####.#####',
      '###K..#####',
      '###.#W#####',
      '###K..#####',
      '###D#######',
      '###########',
    ],
  },
]
const positions = [
  [10, 71],
  [23, 51],
  [36, 70],
  [50, 46],
  [64, 68],
  [77, 52],
  [90, 43],
]
const icons: BadgeDefinition['icon'][] = ['compass', 'flame', 'layers', 'zap', 'map', 'list', 'crown']
export const DEFAULT_TRACK: Track = {
  id: 'typescript',
  nodes: chambers.map((room, i) => ({
    ...room,
    order: i + 1,
    kind: i === chambers.length - 1 ? 'boss' : 'room',
    mapPosition: { x: positions[i][0], y: positions[i][1] },
    badgeReward: {
      id: room.id,
      name: room.concept,
      description: room.explanation,
      icon: icons[i],
      rarity: i === 6 ? 'legendary' : i > 3 ? 'epic' : i > 1 ? 'rare' : 'common',
    },
  })),
}
export function getAllBadges() {
  return DEFAULT_TRACK.nodes.map((room) => room.badgeReward)
}
