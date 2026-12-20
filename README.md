# DevRealm

DevRealm is **the old-school RPG coding gym for real developers who vibe-code all day**. Players write real TypeScript by hand — no AI autocomplete — to clear old-school roguelite dungeons, defeat bosses, level up, and collect loot and gear. The target feel is classic 16-bit / old-school RPG charm: SNES, GBA, MapleStory, and classic dungeon-crawler warmth, with a crisp pixel / retro-modern UI and juicy level-ups and loot drops.

**Web-first:** play in the browser at [https://stay-sharp-one.vercel.app/](https://stay-sharp-one.vercel.app/). Steam desktop packaging is paused as an optional Phase 2 after the web loop proves retention and paid conversion. The shared TypeScript / React / Vite codebase keeps storage and platform hooks portable so a later Tauri or Electron shell can reuse the same game.

**Business goal:** **$250K clean net profit** via a planned **$79/yr web membership ("Guild Pass")**. Free play covers **Dungeons 1–3 (21 rooms, zero login wall)**. Guild Pass is planned to unlock **Dungeons 4–10 (49 more rooms)** plus ongoing dungeon drops, roguelite runs, the Daily Dungeon archive, and future language realms. Checkout is not live; the site does not take payment or run a waitlist.

This repository currently ships that web campaign. Keep the web app shippable.

## Current playable slice: TypeScript Dungeon

`/` is the landing page: a live demo of the first room, Dungeon 1’s seven-room gear preview, honest Free / Guild Pass cards, and guest or local account play. **Start as Guest** creates a browser guest identity and opens the campaign map. **Sign in with GitHub** saves progress across devices when cloud auth is configured. Change the code in `escape.ts`, run it, and watch the hero follow the instructions. **Rooms** opens the 10 connected biome maps, lesson list, and replays. Dungeons 1–3 (21 rooms) are free. Dungeons 4–10 open an honest Guild Pass conversion popup instead of a fake checkout. Returning to the landing page uses a labeled **Landing page** control; guests are warned that progress can be lost. Progress stays on this device as a local cache; when Supabase env vars are set, a guest session can sync that save and later upgrade to GitHub.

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
| `src/engine/entitlement.ts` | Free Dungeons 1–3 vs Guild Pass Dungeons 4–10 (`FREE_DUNGEON_COUNT = 3`) |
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
| `npm run mcp:build` | Build the self-contained StaySharp MCP App widget and stdio/HTTP MCP server |
| `npm run mcp:test` | Run MCP server protocol tests (stdio, Streamable HTTP, all 21 free rooms, bundle checks) |
| `npm run mcp:e2e` | Run Playwright tests for the single-file MCP widget (standalone + sandboxed host iframe) |

## MCP App (play in AI chat)

Developers can play StaySharp's 21 free rooms (Dungeons 1–3) directly inside MCP Apps–capable AI chat hosts (Cursor, Claude Desktop, ChatGPT, MCP Inspector) via `play_minigame` / `start_room`. See [`mcp/README.md`](mcp/README.md) for setup, copy-pasteable host configs, and testing commands.

## Implementation

- `src/data/tracks/index.ts` defines the rooms, objectives, layouts and starter programs. The reference routes in `e2e/solutions.ts` are test fixtures, not the grading strategy.
- `src/engine/codeRunner.ts` parses TypeScript with Babel and interprets a bounded subset in a disposable Web Worker (`src/engine/runner.worker.ts`). This is a safe interpreter, not a full compiler or static type checker, and not `eval` / `new Function`. Only the implemented expressions, statements, annotations and game commands are supported. Player code never runs as JavaScript. Runs are limited to 10,000 source characters in Dungeon 1 (12,000 thereafter), 8,000 interpreter steps, 24 nested calls, 100 board actions and a five-second worker timeout.
- `src/engine/dungeon.ts` simulates movement, collisions and interactions. The UI plays back immutable board snapshots independent of simulation speed. A program must open the door and meet the room’s learning objective; it does not need to match a hard-coded answer.
- Saves and draft code stay on this device under `devrealm.dungeon.ts.v1`. The previous campaign’s `devrealm.save.v1` data is left untouched. Optional landing-page handles live under `devrealm.account.v1` and do not replace the dungeon save. Settings lets you rename your hero, toggle audio or reset the dungeon.
- When `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set, the app starts a guest Supabase session, can upgrade that guest to GitHub, and syncs `PlayerSaveState` to `public.player_saves`. The local save remains the instant cache. See [`supabase/README.md`](supabase/README.md).
