import type { BadgeDefinition, Lesson } from '../../types/rpg'

export interface DungeonInfo {
  id: string
  index: number
  name: string
  topic: string
  boss: string
}

export interface RoomMeta {
  id: string
  order: number
  title: string
  kind: 'room' | 'boss'
  lesson: Lesson
  concept: string
  subtitle: string
  xpReward: number
  dungeonId: string
  dungeonIndex: number
  mapPosition: { x: number; y: number }
  badgeReward: BadgeDefinition
}

export const DUNGEONS: DungeonInfo[] = [
  { id: 'foundations', index: 1, name: 'Foundations of the Keep', topic: 'Calls, loops & arrays', boss: 'The Last Warden' },
  { id: 'schema', index: 2, name: 'Objects & Interfaces', topic: 'Objects & interfaces', boss: 'The Schema Keeper' },
  { id: 'unions', index: 3, name: 'Unions & Narrowing', topic: 'Unions, narrowing & tuples', boss: 'The Forking Sentinel' },
  { id: 'arrays', index: 4, name: 'Array Mastery', topic: 'Array & functional methods', boss: 'The Pipeline Hydra' },
  { id: 'functions', index: 5, name: 'Closures & Recursion', topic: 'Functions, closures & recursion', boss: 'The Echo Weaver' },
  { id: 'generics', index: 6, name: 'Generics Keep', topic: 'Generics & constraints', boss: 'The Polymorph Titan' },
  { id: 'classes', index: 7, name: 'Iron Foundry', topic: 'Classes & state machines', boss: 'The Iron Automaton' },
  { id: 'utilities', index: 8, name: 'Archive of Types', topic: 'Utility types & records', boss: 'The Archivist' },
  { id: 'safety', index: 9, name: 'Null Sanctum', topic: 'Guards, unknown & errors', boss: 'The Null Stalker' },
  { id: 'grandmaster', index: 10, name: 'Grandmaster Trials', topic: 'Mapped & conditional types', boss: 'The TypeScript Grandmaster' },
]

const positions = [
  [10, 71],
  [23, 51],
  [36, 70],
  [50, 46],
  [64, 68],
  [77, 52],
  [90, 43],
] as const
const icons: BadgeDefinition['icon'][] = ['compass', 'flame', 'layers', 'zap', 'map', 'list', 'crown']

function meta(
  dungeonIndex: number,
  local: number,
  id: string,
  title: string,
  concept: string,
  lesson: Lesson,
  xpReward: number,
  subtitle: string,
): RoomMeta {
  const dungeon = DUNGEONS[dungeonIndex - 1]
  const order = (dungeonIndex - 1) * 7 + local
  return {
    id,
    order,
    title,
    kind: local === 7 ? 'boss' : 'room',
    lesson,
    concept,
    subtitle,
    xpReward,
    dungeonId: dungeon.id,
    dungeonIndex,
    mapPosition: { x: positions[local - 1][0], y: positions[local - 1][1] },
    badgeReward: {
      id,
      name: concept,
      description: concept,
      icon: icons[local - 1],
      rarity: local === 7 ? 'legendary' : local > 4 ? 'epic' : local > 2 ? 'rare' : 'common',
    },
  }
}

export const ROOM_META: RoomMeta[] = [
  meta(1, 1, 'first-gate', 'The First Gate', 'Function calls', 'calls', 100, 'Walk right to collect the key. Open the door from the tile beside it.'),
  meta(1, 2, 'embers', 'Ember Crossing', 'Sequencing', 'sequence', 140, 'Jump over the lava, strike the guard, then walk down to the key and open the gate.'),
  meta(1, 3, 'twins', 'Twin Locks', 'Typed constants', 'types', 120, 'Use one numeric constant for both moves. Go up, then right, collecting both keys.'),
  meta(1, 4, 'stairs', 'Endless Stairs', 'Counted loops', 'loop', 140, 'Climb three identical steps using a for loop. Each step goes two tiles right and one up.'),
  meta(1, 5, 'watch', 'The Watch', 'Boolean conditions', 'condition', 160, 'Use if and enemyAhead() to strike only when a guard blocks the corridor.'),
  meta(1, 6, 'echo', 'Echo Vault', 'Typed functions', 'function', 180, 'Define a function with a number parameter. Call it twice to cross both lava channels.'),
  meta(1, 7, 'warden', 'The Last Warden', 'Arrays & for…of', 'array', 360, 'Build a Direction[] route. Travel two tiles per turn, defeat the sentries and Warden, then escape.'),
  meta(2, 1, 'schema-hall', 'Schema Hall', 'Object literals', 'object', 160, 'Describe the first march as an object, then read its fields to collect the key.'),
  meta(2, 2, 'iface-gate', 'Interface Gate', 'Interfaces', 'interface', 170, 'Declare an interface for a march, then follow a typed plan through the lava lip.'),
  meta(2, 3, 'alias-bridge', 'Alias Bridge', 'Type aliases', 'typealias', 170, 'Name the route type with type, then walk the bridge using that alias.'),
  meta(2, 4, 'optional-nook', 'Optional Nook', 'Optional & readonly', 'optional', 180, 'Mark unused notes optional and the route readonly, then clear the nook.'),
  meta(2, 5, 'nested-vault', 'Nested Vault', 'Nested objects', 'nested', 180, 'Store the vault route inside a nested object and read the inner fields.'),
  meta(2, 6, 'destruct-court', 'Destructuring Court', 'Object destructuring', 'destructure', 190, 'Pull dir and steps out of the plan with destructuring, then cross the court.'),
  meta(2, 7, 'schema-keeper', 'The Schema Keeper', 'Typed dungeon plans', 'plan', 420, 'Type the Keeper plan with an interface, follow each march, and defeat the schema guard.'),
  meta(3, 1, 'union-fork', 'Union Fork', 'Literal unions', 'union', 180, 'Name the four directions as a union, then take the safe branch of the fork.'),
  meta(3, 2, 'typeof-well', 'Typeof Well', 'typeof & in narrowing', 'typeof', 190, 'A step may be a number or a direction. Narrow it with typeof before moving.'),
  meta(3, 3, 'kind-gallery', 'Kind Gallery', 'Discriminated unions', 'discriminant', 190, 'Tag each command with kind, then run move or wait from the gallery script.'),
  meta(3, 4, 'switch-crypt', 'Switch Crypt', 'Exhaustive switch', 'switch', 200, 'Switch on each crypt command so every direction is handled.'),
  meta(3, 5, 'tuple-span', 'Tuple Span', 'Typed tuples', 'tuple', 200, 'Store each span as a [Direction, number] tuple and cross the bridge.'),
  meta(3, 6, 'narrow-pass', 'Narrow Pass', 'Union narrowing', 'narrow', 210, 'Narrow mixed pass tokens with typeof or in before the hero steps.'),
  meta(3, 7, 'fork-sentinel', 'The Forking Sentinel', 'Unions & exhaustive control', 'fork', 440, 'Use a command union and switch to outwit the Sentinel at the last fork.'),
  meta(4, 1, 'map-mill', 'Map Mill', 'Array map', 'map', 200, 'Map a list of distances into moves that grind through the mill.'),
  meta(4, 2, 'filter-flume', 'Filter Flume', 'Array filter', 'filter', 210, 'Filter out blocked headings and keep only the flume steps that work.'),
  meta(4, 3, 'reduce-well', 'Reduce Well', 'Array reduce', 'reduce', 210, 'Reduce a list of strides into one total distance across the well.'),
  meta(4, 4, 'find-nook', 'Find Nook', 'Array find', 'find', 220, 'Find the first safe heading in the scout list and take that nook.'),
  meta(4, 5, 'some-gate', 'Some Gate', 'Array some', 'some', 220, 'Use some to test whether the scout list includes the gate heading.'),
  meta(4, 6, 'every-ward', 'Every Ward', 'Array every', 'every', 230, 'Confirm every ward step is a real direction before marching.'),
  meta(4, 7, 'pipeline-hydra', 'The Pipeline Hydra', 'Method chaining', 'pipeline', 460, 'Chain filter and map, or another pair of methods, to starve the Hydra heads.'),
  meta(5, 1, 'higher-hall', 'Higher Hall', 'Higher-order functions', 'higher', 220, 'Pass a march function into a helper that repeats hall steps.'),
  meta(5, 2, 'callback-crypt', 'Callback Crypt', 'Callbacks', 'callback', 230, 'Give the crypt a callback that attacks when a guard appears.'),
  meta(5, 3, 'closure-cell', 'Closure Cell', 'Closures', 'closure', 230, 'Close over a counter so each cell call remembers how far you have walked.'),
  meta(5, 4, 'default-dock', 'Default Dock', 'Default parameters', 'defaults', 240, 'Give march a default distance so the dock call can omit the number.'),
  meta(5, 5, 'rest-ramp', 'Rest Ramp', 'Rest parameters', 'rest', 240, 'Collect every ramp distance with a rest parameter and walk them in order.'),
  meta(5, 6, 'recurse-ridge', 'Recurse Ridge', 'Recursion', 'recurse', 250, 'Walk the ridge by calling the same helper until no tiles remain.'),
  meta(5, 7, 'echo-weaver', 'The Echo Weaver', 'Helper composition', 'compose', 480, 'Compose scout and strike helpers to unravel the Weaver and open the last echo.'),
  meta(6, 1, 'generic-gate', 'Generic Gate', 'Generic functions', 'generic', 240, 'Write identity or first<T> and use it to read the gate heading.'),
  meta(6, 2, 'pair-bridge', 'Pair Bridge', 'Multiple type parameters', 'multiparam', 250, 'Write pair<T, U> to keep a heading and a distance together.'),
  meta(6, 3, 'wrapper-well', 'Wrapper Well', 'Generic interfaces', 'wrapper', 250, 'Wrap the well plan in Box<T> and read the stored value.'),
  meta(6, 4, 'constraint-crypt', 'Constraint Crypt', 'extends constraints', 'constraint', 260, 'Constrain a helper so it only accepts values with a dir field.'),
  meta(6, 5, 'keyof-keep', 'Keyof Keep', 'keyof & indexed access', 'keyof', 260, 'Use keyof or Plan["dir"] to read a keep field by name.'),
  meta(6, 6, 'queue-yard', 'Queue Yard', 'Generic path helpers', 'genericpath', 270, 'Reuse a generic queue helper to feed yard steps in order.'),
  meta(6, 7, 'polymorph-titan', 'The Polymorph Titan', 'Generics & constraints', 'polymorph', 500, 'Constrain a generic helper, read the Titan plan, and break the polymorph seal.'),
  meta(7, 1, 'class-hall', 'Class Hall', 'Classes', 'klass', 260, 'Declare a Navigator class and let it walk the hall.'),
  meta(7, 2, 'ctor-dock', 'Constructor Dock', 'Constructors', 'ctor', 270, 'Pass the dock heading into a constructor and store it on the instance.'),
  meta(7, 3, 'field-keep', 'Field Keep', 'Private & readonly fields', 'fields', 270, 'Hide the keep heading in a private or readonly field.'),
  meta(7, 4, 'method-moat', 'Method Moat', 'Class methods', 'methods', 280, 'Add a method that jumps the moat and another that strikes the guard.'),
  meta(7, 5, 'implements-yard', 'Implements Yard', 'implements', 'implements', 280, 'Make the yard scout implement a Mover interface.'),
  meta(7, 6, 'fsm-chamber', 'State Chamber', 'Finite state machines', 'fsm', 290, 'Drive a navigator whose state decides whether to march, strike, or wait.'),
  meta(7, 7, 'iron-automaton', 'The Iron Automaton', 'Stateful navigators', 'automaton', 520, 'Instantiate a navigator class and let it dismantle the Automaton.'),
  meta(8, 1, 'record-hall', 'Record Hall', 'Record tables', 'record', 280, 'Look up hall marches in a Record<string, number> table.'),
  meta(8, 2, 'partial-dock', 'Partial Dock', 'Partial updates', 'partial', 290, 'Patch the dock plan with Partial<Plan> so only some fields change.'),
  meta(8, 3, 'required-keep', 'Required Keep', 'Required fields', 'required', 290, 'Demand a complete keep plan with Required<Plan>.'),
  meta(8, 4, 'pick-moat', 'Pick Moat', 'Pick', 'pick', 300, 'Select only the moat fields you need with Pick<Plan, "dir" | "steps">.'),
  meta(8, 5, 'omit-yard', 'Omit Yard', 'Omit', 'omit', 300, 'Drop the yard notes with Omit<Plan, "note"> and keep the march.'),
  meta(8, 6, 'readonly-chamber', 'Readonly Chamber', 'Readonly plans', 'readonly', 310, 'Freeze the chamber plan with Readonly<Plan> before marching.'),
  meta(8, 7, 'archivist', 'The Archivist', 'Utility lookup tables', 'utility', 540, 'Use ReturnType, Parameters, or a Record table to decode the Archivist orders.'),
  meta(9, 1, 'unknown-hall', 'Unknown Hall', 'unknown narrowing', 'unknown', 300, 'Accept the hall token as unknown and narrow it before moving.'),
  meta(9, 2, 'predicate-dock', 'Predicate Dock', 'Type predicates', 'predicate', 310, 'Write value is Step so the dock only marches on real steps.'),
  meta(9, 3, 'try-keep', 'Try Keep', 'try / catch / throw', 'trycatch', 310, 'Throw if the keep token is bad, and catch the error before marching.'),
  meta(9, 4, 'result-moat', 'Result Moat', 'Result unions', 'result', 320, 'Return { ok: true, dir } or { ok: false } and branch on the Result.'),
  meta(9, 5, 'validate-yard', 'Validate Yard', 'Defensive validation', 'validate', 320, 'Validate the yard command before any move is executed.'),
  meta(9, 6, 'defend-chamber', 'Defend Chamber', 'Safe execution', 'defend', 330, 'Defend the chamber route with a check, predicate, or try/catch.'),
  meta(9, 7, 'null-stalker', 'The Null Stalker', 'Unknowns & safe errors', 'stalker', 560, 'Narrow the Stalker orders from unknown, handle failure, and seal the hunt.'),
  meta(10, 1, 'mapped-hall', 'Mapped Hall', 'Mapped types', 'mapped', 320, 'Build a mapped type for hall flags, then follow the marked route.'),
  meta(10, 2, 'conditional-dock', 'Conditional Dock', 'Conditional types', 'conditional', 330, 'Choose a dock type with T extends U ? X : Y, then march.'),
  meta(10, 3, 'template-keep', 'Template Keep', 'Template literal types', 'template', 330, 'Name keep events with a template literal type such as `go-${Direction}`.'),
  meta(10, 4, 'satisfies-moat', 'Satisfies Moat', 'satisfies', 'satisfies', 340, 'Check the moat plan with satisfies so the literal types stay precise.'),
  meta(10, 5, 'asconst-yard', 'As Const Yard', 'as const', 'asconst', 340, 'Lock the yard route with as const so the headings stay literal.'),
  meta(10, 6, 'combine-chamber', 'Combine Chamber', 'Generics, state & routing', 'combine', 350, 'Combine a generic helper or class with a typed routing plan.'),
  meta(10, 7, 'grandmaster', 'The TypeScript Grandmaster', 'Grandmaster trials', 'grandmaster', 800, 'Combine advanced types and a reusable helper to defeat the Grandmaster.'),
]

export const CAMPAIGN_TRACK = {
  id: 'typescript',
  nodes: ROOM_META,
}

export function getRoomMeta(id: string) {
  return ROOM_META.find((room) => room.id === id)
}

export function getDungeonMeta(index: number) {
  return DUNGEONS.find((dungeon) => dungeon.index === index)
}

export function roomsForDungeon(index: number) {
  return ROOM_META.filter((room) => room.dungeonIndex === index)
}

export function dungeonIndexForRoom(id: string) {
  return getRoomMeta(id)?.dungeonIndex ?? 1
}
