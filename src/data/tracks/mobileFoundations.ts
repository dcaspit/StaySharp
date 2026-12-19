import { deepEqual, formatValue } from '../../engine/codeRunner.ts'
import type { Track } from '../../types/rpg.ts'

export const mobileFoundationsTrack: Track = {
  id: 'mobile-rn-expo-foundations',
  domain: 'mobile',
  name: 'React Native & Expo Foundations',
  realmName: 'Emerald Mobile Plains',
  tagline: 'Master layout, hooks, FlatList performance, and Expo Router to vanquish Lord Jank.',
  classTitle: 'Mobile Developer',
  masterTitle: 'Master of Mobile Development',
  status: 'playable',
  themeGradient: 'from-emerald-500 via-teal-500 to-sky-500',
  accentHex: '#22c55e',
  estimatedMinutes: 8,
  previewTopics: ['Flexbox Axis', 'Platform Styles', 'useEffect Traps', 'FlatList Keys', 'Expo Router', '60 FPS Virtualization'],
  nodes: [
    // =========================================================================
    // NODE 1 — TRIVIA (Code Reading)
    // =========================================================================
    {
      id: 'rn-1-flex-axis',
      order: 1,
      kind: 'trivia',
      title: 'The Vertical Axis Trap',
      subtitle: 'Spot why the action bar refuses to sit side-by-side',
      zoneLabel: 'Henesys Layout Plains',
      xpReward: 100,
      mapPosition: { x: 12, y: 74 },
      badgeReward: {
        id: 'badge-flex-compass',
        name: 'Flexbox Compass',
        description: 'Mastered React Native’s default column flex axis.',
        icon: 'compass',
        rarity: 'common',
      },
      enemy: {
        name: 'Flex Slime',
        title: 'Lv.1 Layout Blob',
        sprite: 'flex-slime',
        maxHp: 100,
        flavorText: 'A bouncy green slime that squishes every web dev’s header buttons into a tall stack!',
        hitTaunt: 'Bloop! Remember — React Native is not CSS on the web!',
        defeatQuote: 'Splat... fine, flexDirection: "row" beats me every time...',
      },
      trivia: {
        prompt:
          'You built a React Native quest footer with two buttons, expecting them side-by-side. On iOS and Android they stack vertically instead. Why?',
        filename: 'components/QuestFooter.tsx',
        highlightLines: [12, 13, 14, 15],
        code: `import { View, Pressable, Text, StyleSheet } from 'react-native'

export function QuestFooter() {
  return (
    <View style={styles.bar}>
      <Pressable style={styles.btn}><Text>Hint</Text></Pressable>
      <Pressable style={styles.btn}><Text>Attack</Text></Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    justifyContent: 'space-between',
    gap: 12,
  },
  btn: { padding: 12 },
})`,
        choices: [
          {
            id: 'a',
            label: '`Pressable` always forces `width: "100%"` inside a `View`',
            detail: 'You have to replace `Pressable` with `TouchableOpacity`.',
          },
          {
            id: 'b',
            label: 'React Native defaults `flexDirection` to `"column"`, not `"row"`',
            detail: 'You must explicitly set `flexDirection: "row"` on `styles.bar`.',
          },
          {
            id: 'c',
            label: '`StyleSheet.create` ignores `justifyContent` unless `display: "flex"` is set',
            detail: 'Flexbox is opt-in per container in React Native.',
          },
          {
            id: 'd',
            label: '`gap` is unsupported in React Native and breaks horizontal alignment',
            detail: 'You must wrap each button in a `Spacer` component.',
          },
        ],
        correctChoiceId: 'b',
        explanation:
          'Unlike web CSS (where `display: flex` defaults to `flexDirection: "row"`), every `<View>` in React Native is already a flex container with `flexDirection: "column"`. Adding `flexDirection: "row"` places both buttons side-by-side.',
        proTip: 'Because the main axis defaults to vertical, `justifyContent` aligns vertically until you flip `flexDirection` to `"row"`.',
      },
    },

    // =========================================================================
    // NODE 2 — INTERACTIVE CODING
    // =========================================================================
    {
      id: 'rn-2-platform-card',
      order: 2,
      kind: 'coding',
      title: 'Forge Platform Card Styles',
      subtitle: 'Build a cross-platform iOS shadow & Android elevation helper',
      zoneLabel: 'Safe-Area Grove',
      xpReward: 140,
      mapPosition: { x: 26, y: 50 },
      badgeReward: {
        id: 'badge-platform-smith',
        name: 'Dual-OS Forge',
        description: 'Crafted clean Platform-aware React Native styles.',
        icon: 'layers',
        rarity: 'common',
      },
      enemy: {
        name: 'Padding Shroom',
        title: 'Lv.2 Shadow Spore',
        sprite: 'padding-shroom',
        maxHp: 120,
        flavorText: 'Drops ugly harsh shadows on Android whenever developers forget `elevation`!',
        hitTaunt: 'Heh! iOS shadows do nothing on Android, rookie!',
        defeatQuote: 'Poof! Crisp shadows on BOTH platforms?! Impossible!',
      },
      coding: {
        prompt:
          'Implement `buildCardStyle(os, compact)` to return a React Native style object with platform-appropriate shadow props and padding.',
        storyContext:
          'Return `{ borderRadius: 16, padding: compact ? 12 : 20 }` PLUS: when `os === "android"`, include `elevation: 4`; otherwise (for `"ios"`), include `shadowOpacity: 0.15` and `shadowRadius: 8`.',
        filename: 'styles/buildCardStyle.ts',
        functionName: 'buildCardStyle',
        starterCode: `/**
 * Returns a React Native card style object for iOS or Android.
 * - Always include: borderRadius: 16
 * - padding: 12 if compact is true, otherwise 20
 * - If os === 'android': include elevation: 4
 * - Otherwise ('ios'): include shadowOpacity: 0.15, shadowRadius: 8
 */
function buildCardStyle(os, compact) {
  // TODO: return the cross-platform style object
  return {
    borderRadius: 16,
  }
}`,
        solutionCode: `function buildCardStyle(os, compact) {
  const base = {
    borderRadius: 16,
    padding: compact ? 12 : 20,
  }

  if (os === 'android') {
    return {
      ...base,
      elevation: 4,
    }
  }

  return {
    ...base,
    shadowOpacity: 0.15,
    shadowRadius: 8,
  }
}`,
        hint: 'Start with `const base = { borderRadius: 16, padding: compact ? 12 : 20 }`, then spread `...base` with `elevation: 4` on Android or `shadowOpacity: 0.15, shadowRadius: 8` on iOS.',
        explanation:
          'React Native mirrors native rendering engines: Android uses Material `elevation` for drop shadows while iOS uses CoreAnimation `shadowOpacity` / `shadowRadius`. Abstracting this in a helper keeps components clean.',
        testCases: [
          {
            name: 'iOS standard card includes shadow props & 20px padding',
            inputDisplay: "buildCardStyle('ios', false)",
            expectedDisplay: '{ borderRadius: 16, padding: 20, shadowOpacity: 0.15, shadowRadius: 8 }',
            run: (fn) => {
              const actual = fn('ios', false)
              const expected = { borderRadius: 16, padding: 20, shadowOpacity: 0.15, shadowRadius: 8 }
              return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
            },
          },
          {
            name: 'Android compact card uses elevation & 12px padding',
            inputDisplay: "buildCardStyle('android', true)",
            expectedDisplay: '{ borderRadius: 16, padding: 12, elevation: 4 }',
            run: (fn) => {
              const actual = fn('android', true)
              const expected = { borderRadius: 16, padding: 12, elevation: 4 }
              return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
            },
          },
          {
            name: 'iOS compact card omits Android elevation',
            inputDisplay: "buildCardStyle('ios', true)",
            expectedDisplay: '{ borderRadius: 16, padding: 12, shadowOpacity: 0.15, shadowRadius: 8 }',
            run: (fn) => {
              const actual = fn('ios', true)
              const expected = { borderRadius: 16, padding: 12, shadowOpacity: 0.15, shadowRadius: 8 }
              return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
            },
          },
        ],
      },
    },

    // =========================================================================
    // NODE 3 — TRIVIA (Code Reading)
    // =========================================================================
    {
      id: 'rn-3-effect-loop',
      order: 3,
      kind: 'trivia',
      title: 'The Infinite Render Curse',
      subtitle: 'Break a useEffect dependency loop draining the device battery',
      zoneLabel: 'State Slime Cavern',
      xpReward: 120,
      mapPosition: { x: 40, y: 74 },
      badgeReward: {
        id: 'badge-effect-ward',
        name: 'Effect Ward',
        description: 'Banished an infinite useEffect re-render loop.',
        icon: 'zap',
        rarity: 'rare',
      },
      enemy: {
        name: 'Effect Wraith',
        title: 'Lv.3 Loop Phantom',
        sprite: 'effect-wraith',
        maxHp: 130,
        flavorText: 'Spawns thousands of network calls per second until your Expo dev server melts!',
        hitTaunt: 'Hehehe... every render gives me a brand new object reference!',
        defeatQuote: 'Nooo! Stable primitive dependencies dissolve my curse!',
      },
      trivia: {
        prompt:
          'When this Expo screen mounts, `fetchQuests` fires in an infinite loop and freezes the app. What is causing the loop?',
        filename: 'screens/GuildBoard.tsx',
        highlightLines: [6, 8, 12],
        code: `import { useEffect, useState } from 'react'

export function GuildBoard({ realm }: { realm: string }) {
  const [quests, setQuests] = useState([])
  const query = { realm, limit: 10 }

  useEffect(() => {
    fetchQuests(query).then((data) => {
      setQuests(data)
    })
  }, [query])

  return <QuestList items={quests} />
}`,
        choices: [
          {
            id: 'a',
            label: '`useState([])` cannot hold arrays returned from Promises',
            detail: 'You must store fetched arrays inside `useRef`.',
          },
          {
            id: 'b',
            label: '`useEffect` always runs twice forever in React Native',
            detail: 'React StrictMode causes infinite loops on mobile.',
          },
          {
            id: 'c',
            label: '`query` is a new object reference on every render, so `[query]` always re-triggers `useEffect`',
            detail: 'Depend on the primitive `[realm]` and construct `{ realm, limit: 10 }` inside the effect.',
          },
          {
            id: 'd',
            label: '`fetchQuests` must be marked `async` directly on the `useEffect` callback',
            detail: 'Using `.then()` skips React’s effect cleanup.',
          },
        ],
        correctChoiceId: 'c',
        explanation:
          'React compares `useEffect` dependencies with `Object.is`. Because `const query = { realm, limit: 10 }` creates a brand-new object on every render, calling `setQuests(data)` triggers a re-render, which creates a new `query`, which re-runs the effect forever. Depend on `[realm]` instead!',
        proTip: 'Keep `useEffect` dependency arrays primitive (`realm`, `userId`) or memoized so object identity never loops.',
      },
    },

    // =========================================================================
    // NODE 4 — INTERACTIVE CODING
    // =========================================================================
    {
      id: 'rn-4-flatlist-feed',
      order: 4,
      kind: 'coding',
      title: 'Tame the FlatList Feed',
      subtitle: 'Deduplicate, sort pinned posts first, and guarantee string keys',
      zoneLabel: 'FlatList Woods',
      xpReward: 160,
      mapPosition: { x: 54, y: 42 },
      badgeReward: {
        id: 'badge-list-tamer',
        name: 'FlatList Scroll',
        description: 'Sanitized list data with stable string keys and zero mutation.',
        icon: 'list',
        rarity: 'rare',
      },
      enemy: {
        name: 'Keyless Stump',
        title: 'Lv.4 Warning Treant',
        sprite: 'keyless-stump',
        maxHp: 150,
        flavorText: 'Spams yellow-box warnings: "Encountered two children with the same key!"',
        hitTaunt: 'Duplicate keys and mutated props — my favorite snack!',
        defeatQuote: 'Timberrr! Clean string keys and pure sorting felled me!',
      },
      coding: {
        prompt:
          'Write `prepareFeed(posts)` for a React Native `<FlatList>` so it deduplicates by `id`, converts every `id` to a `string` key, puts `pinned: true` items first (preserving relative order), and never mutates the input array.',
        storyContext:
          'Each input post looks like `{ id: 101, title: "Expo 52", pinned: false }`. Return a new array of `{ ...post, key: String(post.id) }`, keeping only the first occurrence of each `String(post.id)`, with pinned items ordered before unpinned items.',
        filename: 'utils/prepareFeed.ts',
        functionName: 'prepareFeed',
        starterCode: `/**
 * Prepare posts for a React Native FlatList:
 * 1. Do NOT mutate the input array or objects.
 * 2. Deduplicate by String(post.id) (keep first occurrence).
 * 3. Add a string \`key\` property equal to String(post.id).
 * 4. Place pinned posts (pinned === true) before unpinned posts,
 *    preserving original relative order within each group.
 */
function prepareFeed(posts) {
  // TODO: implement pure FlatList preparation
  return []
}`,
        solutionCode: `function prepareFeed(posts) {
  const seen = new Set()
  const pinned = []
  const regular = []

  for (const post of posts) {
    const key = String(post.id)
    if (seen.has(key)) continue
    seen.add(key)

    const item = { ...post, key }
    if (post.pinned) {
      pinned.push(item)
    } else {
      regular.push(item)
    }
  }

  return [...pinned, ...regular]
}`,
        hint: 'Use a `Set` to track seen `String(post.id)` values, push `{ ...post, key }` into separate `pinned` and `regular` arrays, then return `[...pinned, ...regular]`.',
        explanation:
          'React Native `<FlatList>` requires unique string keys to recycle native cells cleanly. Deduplicating by string ID and returning a fresh array avoids yellow-box key collisions and subtle state-mutation bugs.',
        testCases: [
          {
            name: 'Places pinned posts first and attaches string `key`',
            inputDisplay: "[{ id: 1, title: 'A', pinned: false }, { id: 2, title: 'B', pinned: true }]",
            expectedDisplay: "[{ id: 2, title: 'B', pinned: true, key: '2' }, { id: 1, title: 'A', pinned: false, key: '1' }]",
            run: (fn) => {
              const input = [
                { id: 1, title: 'A', pinned: false },
                { id: 2, title: 'B', pinned: true },
              ]
              const actual = fn(input)
              const expected = [
                { id: 2, title: 'B', pinned: true, key: '2' },
                { id: 1, title: 'A', pinned: false, key: '1' },
              ]
              return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
            },
          },
          {
            name: 'Deduplicates numeric and string duplicate IDs (keeps first)',
            inputDisplay: "[{ id: 7, title: 'First', pinned: false }, { id: '7', title: 'Dup', pinned: true }, { id: 9, title: 'Nine', pinned: false }]",
            expectedDisplay: "[{ id: 7, title: 'First', pinned: false, key: '7' }, { id: 9, title: 'Nine', pinned: false, key: '9' }]",
            run: (fn) => {
              const input = [
                { id: 7, title: 'First', pinned: false },
                { id: '7', title: 'Dup', pinned: true },
                { id: 9, title: 'Nine', pinned: false },
              ]
              const actual = fn(input)
              const expected = [
                { id: 7, title: 'First', pinned: false, key: '7' },
                { id: 9, title: 'Nine', pinned: false, key: '9' },
              ]
              return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
            },
          },
          {
            name: 'Does not mutate original array or post objects',
            inputDisplay: 'original input remains untouched after call',
            expectedDisplay: 'no mutation & preserves order within groups',
            run: (fn) => {
              const input = [
                { id: 3, title: 'Reg 1', pinned: false },
                { id: 4, title: 'Pin 1', pinned: true },
                { id: 5, title: 'Pin 2', pinned: true },
              ]
              const snapshot = JSON.stringify(input)
              const actual = fn(input)
              const expected = [
                { id: 4, title: 'Pin 1', pinned: true, key: '4' },
                { id: 5, title: 'Pin 2', pinned: true, key: '5' },
                { id: 3, title: 'Reg 1', pinned: false, key: '3' },
              ]
              const mutated = JSON.stringify(input) !== snapshot
              if (mutated) {
                return { passed: false, error: 'Input array or post objects were mutated!' }
              }
              return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
            },
          },
        ],
      },
    },

    // =========================================================================
    // NODE 5 — TRIVIA (Code Reading — Expo Router)
    // =========================================================================
    {
      id: 'rn-5-expo-router',
      order: 5,
      kind: 'trivia',
      title: 'The Broken Expo Route',
      subtitle: 'Track down why a dynamic detail screen always shows "Quest not found"',
      zoneLabel: 'Router Skybridge',
      xpReward: 140,
      mapPosition: { x: 67, y: 68 },
      badgeReward: {
        id: 'badge-route-atlas',
        name: 'Expo Wayfinder',
        description: 'Mastered dynamic params in Expo Router.',
        icon: 'map',
        rarity: 'rare',
      },
      enemy: {
        name: 'Route Drake',
        title: 'Lv.5 Param Wyvern',
        sprite: 'route-drake',
        maxHp: 140,
        flavorText: 'Swallows URL params and spits out "Not Found" screens to unwary travelers!',
        hitTaunt: 'Screech! Check the runtime type of URL params, adventurer!',
        defeatQuote: 'Ack! Number(id) saw right through my illusion!',
      },
      trivia: {
        prompt:
          'You navigate to `/quests/42` in Expo Router. Even though `QUESTS` contains `{ id: 42, title: "Boss Raid" }`, the screen always renders `"Quest not found"`. Why?',
        filename: 'app/quests/[id].tsx',
        highlightLines: [7, 8],
        code: `import { useLocalSearchParams } from 'expo-router'
import { Text } from 'react-native'
import { QUESTS } from '@/data/quests' // [{ id: 42, title: 'Boss Raid' }]

export default function QuestDetailScreen() {
  const { id } = useLocalSearchParams()
  const quest = QUESTS.find((q) => q.id === id)

  if (!quest) return <Text>Quest not found</Text>
  return <Text>{quest.title}</Text>
}`,
        choices: [
          {
            id: 'a',
            label: 'Dynamic route files in Expo Router must be named `{id}.tsx`, not `[id].tsx`',
            detail: 'Square brackets are ignored by Metro.',
          },
          {
            id: 'b',
            label: '`useLocalSearchParams()` returns URL params as strings (`"42"`), so `42 === "42"` is `false`',
            detail: 'Coerce with `Number(id)` or compare `String(q.id) === String(id)`.',
          },
          {
            id: 'c',
            label: '`useLocalSearchParams()` only works inside `_layout.tsx` files',
            detail: 'Screens must read `props.route.params` instead.',
          },
          {
            id: 'd',
            label: '`Array.prototype.find` is not supported in the Hermes JS engine',
            detail: 'You must use a `for` loop in React Native.',
          },
        ],
        correctChoiceId: 'b',
        explanation:
          'URL search and path parameters in Expo Router always arrive as `string` (or `string[]`) at runtime — even if you add a TypeScript generic. Comparing numeric `q.id === id` checks `42 === "42"`, which is always `false`. Convert with `Number(id)` or compare as strings.',
        proTip: 'Always normalize `Array.isArray(id) ? id[0] : id` too if a deep link might repeat a query param!',
      },
    },

    // =========================================================================
    // NODE 6 — INTERACTIVE CODING (Optimistic State Helper)
    // =========================================================================
    {
      id: 'rn-6-optimistic-toggle',
      order: 6,
      kind: 'coding',
      title: 'Optimistic Loot Toggle',
      subtitle: 'Write an immutable optimistic bookmark updater with rollback support',
      zoneLabel: 'Hermes Spire',
      xpReward: 180,
      mapPosition: { x: 78, y: 38 },
      badgeReward: {
        id: 'badge-optimistic-flame',
        name: 'Zero-Lag Spark',
        description: 'Built instant optimistic state updates for mobile taps.',
        icon: 'flame',
        rarity: 'epic',
      },
      enemy: {
        name: 'Async Imp',
        title: 'Lv.6 Latency Gremlin',
        sprite: 'async-imp',
        maxHp: 160,
        flavorText: 'Makes mobile tap buttons feel sluggish for 800ms while waiting on flaky 3G!',
        hitTaunt: 'Heehee! Mutate state in place and React won’t even re-render!',
        defeatQuote: 'Zapped! Instant UI feedback AND clean rollback?! Unfair!',
      },
      coding: {
        prompt:
          'Implement `toggleSavedItem(savedIds, itemId)` so tapping a bookmark button immediately toggles `itemId` in or out of the array without mutating `savedIds`, and returns `{ nextIds, added }`.',
        storyContext:
          'If `itemId` is already in `savedIds`, remove all copies of it and return `{ nextIds, added: false }`. Otherwise append `itemId` to a new array and return `{ nextIds, added: true }`.',
        filename: 'hooks/toggleSavedItem.ts',
        functionName: 'toggleSavedItem',
        starterCode: `/**
 * Pure optimistic state helper for a mobile Save/Bookmark toggle:
 * - Never mutate \`savedIds\`.
 * - If \`itemId\` is already in \`savedIds\`:
 *     return { nextIds: array without itemId, added: false }
 * - Otherwise:
 *     return { nextIds: [...savedIds, itemId], added: true }
 */
function toggleSavedItem(savedIds, itemId) {
  // TODO: return { nextIds, added }
  return { nextIds: savedIds, added: false }
}`,
        solutionCode: `function toggleSavedItem(savedIds, itemId) {
  const exists = savedIds.includes(itemId)
  if (exists) {
    return {
      nextIds: savedIds.filter((id) => id !== itemId),
      added: false,
    }
  }
  return {
    nextIds: [...savedIds, itemId],
    added: true,
  }
}`,
        hint: 'Check `savedIds.includes(itemId)`. If true, return `{ nextIds: savedIds.filter((id) => id !== itemId), added: false }`. Otherwise return `{ nextIds: [...savedIds, itemId], added: true }`.',
        explanation:
          'Mobile users expect 0ms tap feedback. Pure immutable helpers like `toggleSavedItem` let you update React state instantly on tap while keeping the previous `savedIds` reference intact for instant rollback if the network request fails.',
        testCases: [
          {
            name: 'Adds item when not currently saved',
            inputDisplay: "toggleSavedItem(['q1', 'q2'], 'q3')",
            expectedDisplay: "{ nextIds: ['q1', 'q2', 'q3'], added: true }",
            run: (fn) => {
              const input = ['q1', 'q2']
              const actual = fn(input, 'q3')
              const expected = { nextIds: ['q1', 'q2', 'q3'], added: true }
              if (input.length !== 2) {
                return { passed: false, error: 'Mutated the original savedIds array!' }
              }
              return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
            },
          },
          {
            name: 'Removes item when already saved',
            inputDisplay: "toggleSavedItem(['q1', 'q2', 'q3'], 'q2')",
            expectedDisplay: "{ nextIds: ['q1', 'q3'], added: false }",
            run: (fn) => {
              const input = ['q1', 'q2', 'q3']
              const actual = fn(input, 'q2')
              const expected = { nextIds: ['q1', 'q3'], added: false }
              if (input.length !== 3) {
                return { passed: false, error: 'Mutated the original savedIds array!' }
              }
              return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
            },
          },
          {
            name: 'Works cleanly on an empty array',
            inputDisplay: "toggleSavedItem([], 'boss-1')",
            expectedDisplay: "{ nextIds: ['boss-1'], added: true }",
            run: (fn) => {
              const actual = fn([], 'boss-1')
              const expected = { nextIds: ['boss-1'], added: true }
              return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
            },
          },
        ],
      },
    },

    // =========================================================================
    // NODE 7 — ZONE BOSS ENCOUNTER (4-Phase Multi-Step Battle!)
    // =========================================================================
    {
      id: 'rn-7-boss-lord-jank',
      order: 7,
      kind: 'boss',
      title: 'Boss: Lord Jank',
      subtitle: '4-phase finale against the Frame-Drop Golem',
      zoneLabel: 'Citadel of 18 FPS',
      xpReward: 360,
      mapPosition: { x: 90, y: 60 },
      badgeReward: {
        id: 'badge-60fps-crown',
        name: 'Crown of 60 FPS',
        description: 'Vanquished Lord Jank and mastered React Native Foundations.',
        icon: 'crown',
        rarity: 'legendary',
      },
      enemy: {
        name: 'Lord Jank',
        title: 'ZONE BOSS · Frame-Drop Golem',
        sprite: 'lord-jank',
        maxHp: 100,
        flavorText: 'A colossal stone titan forged from unvirtualized lists, raw text crashes, and broken deep links!',
        hitTaunt: 'HAHAHAHA! Feel the sting of 14 FPS scrolling!',
        defeatQuote: 'IMPOSSIBLE! Smooth 60 FPS... clean deep links... I crumble!',
      },
      phase2RepoPreview: {
        repoName: 'devrealm/expo-boss-quest-tracker',
        summary:
          'Coming in Phase 2: Clone a real Expo starter repo, fix production bugs & build an offline-first feature, then push for automated AI Code Review grading (Rank S / A / B / C).',
        gradingCriteria: [
          '60 FPS FlatList profiling & memoization',
          'Expo Router typed deep links + graceful 404',
          'Offline state persistence + optimistic rollback',
          'Zero TypeScript errors & passing Jest tests',
        ],
      },
      phases: [
        // Phase 1 — Trivia Strike (25 DMG)
        {
          id: 'boss-p1-text-crash',
          kind: 'trivia',
          title: 'Phase 1 · Shield Break: The Fatal Crash',
          bossDialogue: '"My first curse crashes iOS and Android on mount! Spot the bug before your app red-screens!"',
          damage: 25,
          trivia: {
            prompt:
              'When `unreadCount` is `0`, this React Native component throws a fatal runtime crash: `Text strings must be rendered within a <Text> component`. Why?',
            filename: 'components/InboxHeader.tsx',
            highlightLines: [6],
            code: `import { View, Text } from 'react-native'

export function InboxHeader({ unreadCount }: { unreadCount: number }) {
  return (
    <View>
      {unreadCount && <Text>{unreadCount} new quests</Text>}
    </View>
  )
}`,
            choices: [
              {
                id: 'a',
                label: '`<Text>` cannot interpolate numbers directly without `.toString()`',
                detail: 'Numbers inside `<Text>` always throw an invariant violation.',
              },
              {
                id: 'b',
                label: '`<View>` requires at least two child elements in React Native',
                detail: 'Single children must be wrapped in a `Fragment`.',
              },
              {
                id: 'c',
                label: '`0 && <Text>...</Text>` evaluates to `0`, and React Native crashes if a raw number/string renders directly inside `<View>`',
                detail: 'Use `unreadCount > 0 && <Text>...</Text>` or a ternary returning `null`.',
              },
              {
                id: 'd',
                label: '`unreadCount` is not a valid prop name on native components',
                detail: 'Props must be prefixed with `rn`.',
              },
            ],
            correctChoiceId: 'c',
            explanation:
              'Classic React Native production crash! In JS, `0 && <Text />` short-circuits to `0`. On the web, React renders a harmless `"0"`, but on React Native a bare `0` inside `<View>` crashes the app immediately. Always coerce to boolean: `unreadCount > 0 && ...`.',
          },
        },

        // Phase 2 — Coding Strike (25 DMG)
        {
          id: 'boss-p2-deeplink',
          kind: 'coding',
          title: 'Phase 2 · Deep-Link Counterspell',
          bossDialogue: '"Hmph! Now parse my custom Expo deep links without choking on missing params!"',
          damage: 25,
          coding: {
            prompt:
              'Write `parseDeepLink(url)` to parse URLs like `"devrealm://quests/42?tab=code"` into `{ route: "/quests/42", tab: "code" }`. If `tab` is missing, default to `"overview"`. If the URL does not start with `"devrealm://"`, return `null`.',
            storyContext:
              'Strip the `"devrealm://"` scheme, split path vs query string (`?`), ensure `route` starts with `"/"`, and extract the `tab` query param (defaulting to `"overview"`).',
            filename: 'navigation/parseDeepLink.ts',
            functionName: 'parseDeepLink',
            starterCode: `/**
 * Parse a custom Expo deep link:
 * - Must start with 'devrealm://', otherwise return null.
 * - Extract path as \`route\` starting with '/' (e.g. '/quests/42').
 * - Extract \`tab\` query param if present, otherwise default to 'overview'.
 *
 * Example:
 *   parseDeepLink('devrealm://quests/42?tab=code')
 *   => { route: '/quests/42', tab: 'code' }
 */
function parseDeepLink(url) {
  // TODO: parse the deep link safely
  return null
}`,
            solutionCode: `function parseDeepLink(url) {
  const prefix = 'devrealm://'
  if (typeof url !== 'string' || !url.startsWith(prefix)) {
    return null
  }

  const rest = url.slice(prefix.length)
  const [rawPath, rawQuery = ''] = rest.split('?')
  const route = '/' + rawPath.replace(/^\\/+/, '')

  let tab = 'overview'
  if (rawQuery) {
    const pairs = rawQuery.split('&')
    for (const pair of pairs) {
      const [k, v] = pair.split('=')
      if (k === 'tab' && v) {
        tab = v
      }
    }
  }

  return { route, tab }
}`,
            hint: 'Check `url.startsWith("devrealm://")`, slice off the prefix, split on `"?"` into `[rawPath, rawQuery]`, prepend `"/"` to `rawPath`, and find `tab=...` in `rawQuery` (defaulting to `"overview"`).',
            explanation:
              'Deep link validation is vital in Expo apps: untrusted URLs from push notifications or external browsers must be validated against your scheme and normalized with safe defaults before calling `router.push()`.',
            testCases: [
              {
                name: 'Parses route and explicit tab param',
                inputDisplay: "parseDeepLink('devrealm://quests/42?tab=code')",
                expectedDisplay: "{ route: '/quests/42', tab: 'code' }",
                run: (fn) => {
                  const actual = fn('devrealm://quests/42?tab=code')
                  const expected = { route: '/quests/42', tab: 'code' }
                  return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
                },
              },
              {
                name: 'Defaults tab to "overview" when query string is absent',
                inputDisplay: "parseDeepLink('devrealm://boss/lord-jank')",
                expectedDisplay: "{ route: '/boss/lord-jank', tab: 'overview' }",
                run: (fn) => {
                  const actual = fn('devrealm://boss/lord-jank')
                  const expected = { route: '/boss/lord-jank', tab: 'overview' }
                  return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
                },
              },
              {
                name: 'Rejects unknown URL schemes with null',
                inputDisplay: "parseDeepLink('https://evil.example/quests/1')",
                expectedDisplay: 'null',
                run: (fn) => {
                  const actual = fn('https://evil.example/quests/1')
                  return { passed: actual === null, actualDisplay: formatValue(actual) }
                },
              },
            ],
          },
        },

        // Phase 3 — Trivia Strike (25 DMG — ENRAGE!)
        {
          id: 'boss-p3-scrollview-jank',
          kind: 'trivia',
          title: 'Phase 3 · ENRAGE! Banish the 18 FPS Scroll',
          bossDialogue: '"GRAAAH! Half HP?! Witness my 1,000-item ScrollView slam — your phone will boil!"',
          damage: 25,
          trivia: {
            prompt:
              'This leaderboard screen lags badly on mid-range Android phones and spikes memory usage with 1,200 rows. What is the highest-impact architectural fix?',
            filename: 'screens/Leaderboard.tsx',
            highlightLines: [5, 6, 7, 8, 9],
            code: `import { ScrollView } from 'react-native'

export function Leaderboard({ players }: { players: Player[] }) {
  return (
    <ScrollView>
      {players.map((p) => (
        <PlayerRow key={p.id} player={p} />
      ))}
    </ScrollView>
  )
}`,
            choices: [
              {
                id: 'a',
                label: 'Wrap `ScrollView` inside another `View` with `flex: 1`',
                detail: 'Flex containers automatically virtualize child arrays.',
              },
              {
                id: 'b',
                label: 'Replace `ScrollView` + `.map()` with a virtualized `FlatList` (or FlashList) so off-screen rows aren’t mounted at once',
                detail: 'Virtualization renders only the visible viewport + small buffer.',
              },
              {
                id: 'c',
                label: 'Switch `key={p.id}` to `key={index}` so React skips reconciliation',
                detail: 'Index keys eliminate memory allocations on scroll.',
              },
              {
                id: 'd',
                label: 'Use `setTimeout` to stagger `.map()` over 10 seconds',
                detail: 'Delaying mount prevents ScrollView memory growth.',
              },
            ],
            correctChoiceId: 'b',
            explanation:
              '`<ScrollView>` mounts all 1,200 native views immediately, blowing up memory and dropping frames. `<FlatList>` (or Shopify’s `FlashList`) virtualizes the list so only rows near the viewport are mounted at any instant.',
          },
        },

        // Phase 4 — Final Coding Finisher (25 DMG)
        {
          id: 'boss-p4-virtual-window',
          kind: 'coding',
          title: 'Phase 4 · Final Strike: Virtualize the Viewport!',
          bossDialogue: '"NO! Not a real virtualization window calculator! One clean slice and I’m finished!"',
          damage: 25,
          coding: {
            prompt:
              'Deal the finishing blow by implementing `getVisibleSlice(items, scrollY, rowHeight, viewportHeight)` — compute which rows are visible in the viewport and return `{ startIndex, endIndex, visibleItems }`.',
            storyContext:
              '`startIndex` is `Math.max(0, Math.floor(scrollY / rowHeight))`. `endIndex` is `Math.min(items.length, Math.ceil((scrollY + viewportHeight) / rowHeight))` (exclusive). `visibleItems` is `items.slice(startIndex, endIndex)`.',
            filename: 'engine/getVisibleSlice.ts',
            functionName: 'getVisibleSlice',
            starterCode: `/**
 * Compute the virtualized render window for a mobile list:
 * - startIndex = Math.max(0, Math.floor(scrollY / rowHeight))
 * - endIndex   = Math.min(items.length, Math.ceil((scrollY + viewportHeight) / rowHeight))
 * - Clamp startIndex <= endIndex when scrolled past the end.
 * - Return { startIndex, endIndex, visibleItems: items.slice(startIndex, endIndex) }
 */
function getVisibleSlice(items, scrollY, rowHeight, viewportHeight) {
  // TODO: calculate the visible slice to defeat Lord Jank!
  return { startIndex: 0, endIndex: 0, visibleItems: [] }
}`,
            solutionCode: `function getVisibleSlice(items, scrollY, rowHeight, viewportHeight) {
  const rawStart = Math.max(0, Math.floor(scrollY / rowHeight))
  const endIndex = Math.min(items.length, Math.ceil((scrollY + viewportHeight) / rowHeight))
  const startIndex = Math.min(rawStart, endIndex)
  return {
    startIndex,
    endIndex,
    visibleItems: items.slice(startIndex, endIndex),
  }
}`,
            hint: 'Compute `endIndex = Math.min(items.length, Math.ceil((scrollY + viewportHeight) / rowHeight))`, then `startIndex = Math.min(Math.max(0, Math.floor(scrollY / rowHeight)), endIndex)`, and slice `items.slice(startIndex, endIndex)`.',
            explanation:
              'You just wrote the core math behind every mobile virtualized list (`FlatList` / `FlashList`): mapping `scrollY` and `viewportHeight` into a tight `[startIndex, endIndex)` slice keeps frames locked at 60 FPS even with 10,000 items!',
            testCases: [
              {
                name: 'Slices top viewport at scrollY = 0',
                inputDisplay: "getVisibleSlice(['a','b','c','d','e','f'], 0, 50, 120)",
                expectedDisplay: "{ startIndex: 0, endIndex: 3, visibleItems: ['a', 'b', 'c'] }",
                run: (fn) => {
                  const actual = fn(['a', 'b', 'c', 'd', 'e', 'f'], 0, 50, 120)
                  const expected = { startIndex: 0, endIndex: 3, visibleItems: ['a', 'b', 'c'] }
                  return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
                },
              },
              {
                name: 'Slices mid-list items after scrolling down',
                inputDisplay: "getVisibleSlice(['a','b','c','d','e','f'], 110, 50, 100)",
                expectedDisplay: "{ startIndex: 2, endIndex: 5, visibleItems: ['c', 'd', 'e'] }",
                run: (fn) => {
                  const actual = fn(['a', 'b', 'c', 'd', 'e', 'f'], 110, 50, 100)
                  const expected = { startIndex: 2, endIndex: 5, visibleItems: ['c', 'd', 'e'] }
                  return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
                },
              },
              {
                name: 'Clamps cleanly at bottom of list without out-of-bounds indices',
                inputDisplay: "getVisibleSlice(['a','b','c','d'], 150, 50, 200)",
                expectedDisplay: "{ startIndex: 3, endIndex: 4, visibleItems: ['d'] }",
                run: (fn) => {
                  const actual = fn(['a', 'b', 'c', 'd'], 150, 50, 200)
                  const expected = { startIndex: 3, endIndex: 4, visibleItems: ['d'] }
                  return { passed: deepEqual(actual, expected), actualDisplay: formatValue(actual) }
                },
              },
            ],
          },
        },
      ],
    },
  ],
}
