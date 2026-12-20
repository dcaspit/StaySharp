# DevRealm

DevRealm is an old-school RPG developer game: a Steam desktop coding roguelite. Players write real TypeScript to clear dungeons, defeat bosses, level up, collect loot and gear, and (after 1.0) free-roam a larger overworld map. The target feel is classic 16-bit / old-school RPG charm — SNES, GBA, MapleStory, and classic dungeon-crawler warmth, with a crisp pixel / retro-modern UI and juicy level-ups and loot drops.

**Steam (planned):** Windows, macOS, and Linux. One-time purchase **$19.99**, with optional **$14.99** paid DLC expansions. The shared TypeScript / React / Vite codebase is meant to ship through **Tauri** or **Electron**, with storage and platform hooks kept portable so web and desktop share one codebase.

**Free browser demo:** [https://stay-sharp-one.vercel.app/](https://stay-sharp-one.vercel.app/) — Dungeons 1–3 (21 rooms). Play it in the browser, share it, and wishlist the Steam release. Dungeons 4–10 are visible on the campaign maps and unlock in DevRealm Full Edition. This demo also feeds organic traffic and Steam Next Fest.

This repository currently ships that web demo. Steam packaging is the product target; the playable slice in `main` is the dungeon campaign below.

## Current playable slice: TypeScript Dungeon

`/` is the landing page: a live demo of the first room, the seven-room list, and an optional local browser handle. **Play now** or **Enter the dungeon** opens the first uncleared room. Change the code in `escape.ts`, run it, and watch the hero follow the instructions. **Rooms** opens the 10 connected biome maps, lesson list, and replays. Dungeons 1–3 (21 rooms) are free. Dungeons 4–10 can be explored as maps and open an honest Full Edition panel instead of a fake checkout. The HUD logo returns to the landing page. Progress stays on this device; no game server is required.

The campaign has **70 rooms across 10 dungeons**. Dungeon 1, in order:

1. **The First Gate** — function calls
2. **Ember Crossing** — sequencing, `jump()`, `attack()`
3. **Twin Locks** — typed constants
4. **Endless Stairs** — counted `for` loops
5. **The Watch** — `if` and `enemyAhead()`
6. **Echo Vault** — typed functions
7. **The Last Warden** — `Direction[]` arrays and `for…of` (boss)

### How to play

- **Run code** (Ctrl/⌘ + Enter) executes from the start of the room. Pause, resume, switch to 2× speed, or **Step** through one tile or action. Rewind resets the board, not the draft. Editing a paused run also rewinds.
- The arrow shows the direction you face. Walking onto a key collects it. Collect all keys and defeat all enemies before opening the door from an adjacent tile.
- **Commands**, **Example** and **Hint** explain the available actions, the current syntax and the route. The editor highlights the active line or the first error. Later rooms show live variable values.
- **Character** shows equipment and badges. **Inventory** holds chests, double-XP potions, frost shields and hint scrolls. First clears award XP and equipment automatically. Replays extend a streak without duplicating loot.
- **The Last Warden** records your best grade. Each failed run or unprotected hint adds one penalty. S: none, A: 1–2, B: 3–4, C: 5+. One scroll automatically protects the first hint reveal while attempting the Warden. Earlier hints are free.

### Example: Ember Crossing

```ts
move("right", 4);
jump();
attack();
move("down", 4);
openDoor();
```

The first two rooms teach calls, string and number arguments, and ordering. Later rooms require a typed constant, a counted loop, an enemy check, a function with a typed parameter, and an array traversed with `for…of`.

## Tech stack

- React 19, TypeScript 7, Vite 8
- Tailwind CSS 4 plus custom CSS (`src/index.css`, `src/dungeon.css`, `src/landing.css`)
- CodeMirror 6 editor (`src/components/CodeEditorPanel.tsx`)
- Babel parser (`@babel/parser`) for a bounded TypeScript subset
- Vitest unit tests and Playwright end-to-end tests
- Node 22

## Project structure

| Path | Role |
| --- | --- |
| `src/App.tsx` | Routes, save hydration, lazy-loaded game views |
| `src/game.ts` | Game context, sound preference, Web Audio chimes |
| `src/data/tracks/index.ts` | Dungeon 1 rooms for the landing demo |
| `src/data/dungeons/` | Ten-dungeon campaign, lazy room modules, 70-level metadata |
| `src/data/equipment.ts` | Gear catalog and unlocks |
| `src/engine/codeRunner.ts` | Babel-parsed TypeScript interpreter |
| `src/engine/runner.worker.ts` | Disposable Web Worker entry for `runProgram` |
| `src/engine/dungeon.ts` | Board simulation and immutable playback frames |
| `src/engine/progression.ts` | XP, ranks, streaks, chests, boss grades |
| `src/engine/characterStats.ts` | HP / MP / attributes from level and gear |
| `src/engine/storage.ts` | Dungeon save (`devrealm.dungeon.ts.v1`) |
| `src/engine/entitlement.ts` | Free Dungeons 1–3 vs Full Edition Dungeons 4–10 |
| `src/engine/account.ts` | Optional local landing handle (`devrealm.account.v1`) |
| `src/engine/cloudAuth.ts` | Guest session, Google/GitHub upgrade, profile handles |
| `src/engine/cloudSave.ts` | Cloud save fetch, upsert, and local/cloud reconcile |
| `src/data/biomes.ts` | Ten connected biome maps |
| `src/components/LandingPage.tsx` | Landing, live demo host, local handle |
| `src/components/QuestArena.tsx` | Room play: worker run, playback, rewards |
| `src/components/DungeonBoard.tsx` | Pixel board, hero, feedback |
| `src/components/WorldMap.tsx` | Connected biome maps and list |
| `src/components/CharacterPage.tsx` | Character, inventory, settings |
| `e2e/` | Playwright specs and reference solutions |
| `scripts/check-bundle.mjs` | 150 kB gzip entry budget |

Agents working in this repo should read [`AGENTS.md`](AGENTS.md) first.

## Development

Use Node 22. Run `npm ci`, then `npm run dev`. Production hosts must rewrite browser routes to `index.html` (see `vercel.json`).

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | Oxlint |
| `npm test` | Interpreter, room, progression and storage tests |
| `npm run build` | TypeScript checks and production build |
| `npm run check` | Check entry JavaScript against a 150 kB gzip budget (excludes lazy chunks) |
| `npm run preview` | Serve the production build |
| Cloud env | Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to enable guest auth and save sync |
| `npm run e2e` | Chromium desktop and phone playthroughs; install with `npx playwright install chromium` |

## Implementation

- `src/data/tracks/index.ts` defines the rooms, objectives, layouts and starter programs. The reference routes in `e2e/solutions.ts` are test fixtures, not the grading strategy.
- `src/engine/codeRunner.ts` parses TypeScript with Babel and interprets a bounded subset in a disposable Web Worker (`src/engine/runner.worker.ts`). This is a safe interpreter, not a full compiler or static type checker, and not `eval` / `new Function`. Only the implemented expressions, statements, annotations and game commands are supported. Player code never runs as JavaScript. Runs are limited to 10,000 source characters, 2,000 interpreter steps, eight nested calls, 100 board actions and a five-second worker timeout.
- `src/engine/dungeon.ts` simulates movement, collisions and interactions. The UI plays back immutable board snapshots independent of simulation speed. A program must open the door and meet the room’s learning objective; it does not need to match a hard-coded answer.
- Saves and draft code stay on this device under `devrealm.dungeon.ts.v1`. The previous campaign’s `devrealm.save.v1` data is left untouched. Optional landing-page handles live under `devrealm.account.v1` and do not replace the dungeon save. Settings lets you rename your hero, toggle audio or reset the dungeon.
- When `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set, the app starts a guest Supabase session, can upgrade that guest to Google or GitHub, and syncs `PlayerSaveState` to `public.player_saves`. The local save remains the instant cache. See [`supabase/README.md`](supabase/README.md).
