# AGENTS.md

Authoritative guide for any coding or design agent working in `dcaspit/StaySharp`. If this file and another document disagree, follow **this file**, then [`README.md`](README.md). [`HANDOFF.md`](HANDOFF.md) is a superseded historical brief.

## Product vision

**DevRealm** is **the old-school RPG coding gym for real developers who vibe-code all day**, shipped **web-first**.

- Players write real TypeScript by hand (no AI autocomplete) to clear old-school roguelite dungeons, defeat bosses, level up, and collect loot and gear.
- After the web loop is proven, free-roam a larger overworld map.
- Target feel: classic 16-bit / old-school RPG charm (SNES, GBA, MapleStory, classic dungeon crawler warmth), crisp pixel / retro-modern UI, juicy level-ups and loot drops.
- Live web app: [https://stay-sharp-one.vercel.app/](https://stay-sharp-one.vercel.app/). Free play covers **Dungeons 1–3 (21 rooms, zero login wall)**.
- Planned membership: **Guild Pass, $79/yr**, unlocking **Dungeons 4–10 (49 more rooms)** plus ongoing dungeon drops, roguelite runs, Daily Dungeon archive, and future language realms. Goal: **$250K clean net profit**. Checkout is not wired; keep copy honest (planned status, no fake billing or waitlist).
- Steam desktop packaging is **paused as an optional Phase 2**. Keep the shared TypeScript / React / Vite codebase portable for a later Tauri or Electron shell.

The current `main` slice is the 70-room / 10-biome campaign. Dungeons 1–3 stay free in the browser; Dungeons 4–10 sit behind the Guild Pass gate (`FREE_DUNGEON_COUNT = 3`) until a real web membership check is plugged in. Keep the 70-room campaign, all 10 painted biome maps, and that free/paid boundary intact.

## Non-goals

- Mobile Dev / React Native / Expo course framing, including “Master of Mobile Development”.
- Steam-launch storefront framing, $19.99 one-time purchase copy, or treating the browser app as a demo whose only job is Steam wishlists.
- Boot.dev-style course catalog, 40-hour video lectures, or SaaS dashboard positioning.
- Dark-pattern fake billing, fake waitlists, or copy that implies a charge or server signup that does not exist.
- AI autocomplete or other assisted typing in the player editor. The gym is handwritten code.
- Arbitrary `eval` / `new Function` (or any other host-JS execution) of player code.
- Treating the landing page as a course catalog. It is the free campaign’s front door, with an honest planned Guild Pass card.

## Web portability

The live product is the browser app. A later desktop shell can share one codebase.

- Keep core game logic in `src/engine/` and `src/data/`, independent of storefront chrome.
- Keep persistence behind `src/engine/storage.ts` and `src/engine/account.ts`. Do not scatter new `localStorage` keys through UI components. Optional Supabase guest auth and cloud save sync live in `src/engine/cloud*.ts` and `src/engine/supabase*.ts`; the local save remains the instant cache.
- Keep platform-ish hooks (audio, preferences) in `src/game.ts`.
- Player programs run only through `src/engine/codeRunner.ts` inside `src/engine/runner.worker.ts`.
- Lazy-load heavy views so the web entry stays inside the bundle budget (see below). A desktop shell can reuse the same split.

## Architecture map

Verified on `main`. Prefer these paths when changing behavior.

| Path | Responsibility |
| --- | --- |
| `src/main.tsx` | Fonts, global CSS, React root |
| `src/App.tsx` | Client routes (`/`, `/rooms`, `/room/:id`, `/character`, `/inventory`, `/settings`), save load/persist, lazy `QuestArena` / `WorldMap` / `CharacterPage` / `BossVictoryCard` |
| `src/game.ts` | `GameContext`, `devrealm.sound` / `devrealm.mini` preferences, Web Audio chimes |
| `src/data/tracks/index.ts` | `DEFAULT_TRACK` — Dungeon 1 (seven rooms) for the landing demo |
| `src/data/dungeons/` | Ten-dungeon campaign manifest, lazy room modules, 70-level metadata |
| `src/data/equipment.ts` | Gear catalog, slots, starter loadout, per-room unlocks |
| `src/engine/codeRunner.ts` | Babel parse + bounded interpreter (`runProgram`) |
| `src/engine/runner.worker.ts` | Worker: looks up the room, posts `runProgram` frames |
| `src/engine/dungeon.ts` | `Dungeon` simulation, collisions, 100-action cap, immutable `Frame`s |
| `src/engine/progression.ts` | Ranks, unlocks, streaks, chests, potions, boss grades S/A/B/C |
| `src/engine/characterStats.ts` | Combat stats from level, streak, and equipped gear |
| `src/engine/storage.ts` | Dungeon save load / persist / clear |
| `src/engine/cloudAuth.ts` / `cloudSession.ts` / `cloudSave.ts` | Optional guest Supabase session, GitHub upgrade, save sync |
| `src/engine/supabaseConfig.ts` / `supabaseClient.ts` | Browser Supabase config; unset env keeps local-only play |
| `src/engine/entitlement.ts` | Free vs Guild Pass boundary (`FREE_DUNGEON_COUNT = 3`) |
| `src/engine/account.ts` | Optional local landing handle and plan preference |
| `src/components/CloudAccountPanel.tsx` | Guest / GitHub account panel on landing and settings |
| `src/data/biomes.ts` | Ten connected dungeon biome maps |
| `src/types/rpg.ts` | Shared save, room, gear, and rank types |
| `src/components/LandingPage.tsx` | `/` landing, section nav, local handle |
| `src/components/LandingDemo.tsx` | Live first-room demo (lazy from landing) |
| `src/components/HeroDiorama.tsx` | Landing hero playback showcase |
| `src/components/DungeonTrackPreview.tsx` | Landing seven-room / gear preview |
| `src/landing/motion.ts` | Reduced-motion helpers and landing scroll/reveal |
| `src/components/PlayerHud.tsx` | In-game HUD, nav, level / HP / XP |
| `src/components/QuestArena.tsx` | Room loop: worker run, 5s timeout, playback, rewards |
| `src/components/CodeEditorPanel.tsx` | CodeMirror editor, drafts, Run / Step (lazy from arena) |
| `src/components/DungeonBoard.tsx` | Tile board, `data-testid="hero"`, feedback line |
| `src/components/WorldMap.tsx` | `/rooms` connected biome maps and list |
| `src/components/FullEditionPaywall.tsx` | Honest Guild Pass gate for Dungeons 4–10 |
| `src/components/CharacterPage.tsx` | Character sheet, inventory, settings |
| `src/components/BossVictoryCard.tsx` | Boss grade card |
| `e2e/solutions.ts` | Reference clears for tests only — not the grader |
| `scripts/check-bundle.mjs` | Gzip size of entry JS listed in `dist/index.html` |
| `vercel.json` | SPA rewrite of browser routes to `index.html` |

Dungeon 1 room ids remain `first-gate`, `embers`, `twins`, `stairs`, `watch`, `echo`, `warden`. The full campaign is 10 dungeons × 7 rooms.

Dungeon commands the interpreter accepts: `move`, `jump`, `attack`, `enemyAhead`, `openDoor`.

## Interpreter limits and security invariants

All of the following are enforced in current `main`. Do not loosen them without an explicit product decision.

| Limit | Value | Where |
| --- | --- | --- |
| Source length | 10,000 characters in Dungeon 1; 12,000 thereafter | `src/engine/codeRunner.ts` |
| Interpreter steps | 8,000 | `STEP_BUDGET` in `runProgram` |
| Nested calls | 24 | `CALL_DEPTH` |
| Board actions | 100 | `src/engine/dungeon.ts` (`frames.length > 100`) |
| Worker timeout | 5,000 ms | `QuestArena.tsx` and `LandingDemo.tsx` (`setTimeout(..., 5000)`) |
| Parse | Babel `@babel/parser` with `plugins: ['typescript']`, `sourceType: 'script'` | `runProgram` |

Security rules:

- Interpret a **Babel AST subset**. Handled nodes include literals, identifiers, arrays, objects, unary `!` / `-` / `typeof`, numeric comparisons and arithmetic, `===` / `!==`, `const` / `let`, `if`, counted `for`, `for…of`, `switch`, assignment / `++` / `--` / `+=`, functions, arrows, classes, and `try` / `catch` / `throw`.
- Runtime type checks still apply to `number`, `string`, `boolean`, `Direction`, and arrays of those. Richer TypeScript-only syntax is erased at runtime and inspected by the room objective validator.
- Unsupported statements (for example `while`) fail with a lesson-safe error. They never fall through to host JavaScript.
- Player code never runs as JS. No `eval`, no `new Function`, no `import()` of player source.
- A room clear requires `openDoor()` **and** the room’s lesson check (`types`, `loop`, `condition`, `function`, `array`). Matching a fixture string is not enough; `e2e/solutions.ts` is not the grader.
- Each run uses a disposable module Worker. Terminate it on completion, failure, rewind, or timeout.

## Compatibility and test invariants

### `localStorage` keys — do not break

| Key | Owner | Rule |
| --- | --- | --- |
| `devrealm.dungeon.ts.v1` | `src/engine/storage.ts` (`SAVE_STORAGE_KEY`) | Current dungeon save, drafts, gear, XP. Schema version `1`. |
| `devrealm.account.v1` | `src/engine/account.ts` (`ACCOUNT_STORAGE_KEY`) | Optional local landing handle. Must not replace the dungeon save. |
| `devrealm.save.v1` | Retired campaign | Leave untouched. Landing and workspace e2e assert isolation. |

Also used: `devrealm.sound` and `devrealm.mini` via `preference` / `remember` in `src/game.ts`. Account UI listens for the `devrealm-account` window event.

### Playwright `data-testid` contracts

Preserve attributes relied on by [`e2e/landing.spec.ts`](e2e/landing.spec.ts), [`e2e/workspace.spec.ts`](e2e/workspace.spec.ts), and [`e2e/rpg-mvp.spec.ts`](e2e/rpg-mvp.spec.ts). Key ids:

**Landing** (`e2e/landing.spec.ts`): `landing-hero`, `landing-enter`, `demo-run-btn`, `hero`, `demo-victory`, `demo-step-counter`, `price-guild`, `pricing-annual`, `auth-tab-signin`, `auth-tab-signup`, `auth-handle`, `auth-password`, `auth-confirm`, `auth-submit`, `auth-signed-in`, `landing-handle`, `auth-sign-out`, `diorama-hero`, `track-hero`.

**Workspace / character** (`e2e/workspace.spec.ts`): `continue-quest-btn`, `hero`, `feedback`, `code-editor`, `quest-victory-banner`, `equip-slot-weapon`, `char-mp`, `nav-inventory-btn`, `run-code-btn`, `gear-bag-grid`, `bag-item-eq-head-crown`, `slot-tooltip-weapon`, `item-tooltip-eq-head-crown`, `selected-item-bar`.

**Full clear** (`e2e/rpg-mvp.spec.ts`): `run-code-btn`, `code-editor`, `quest-victory-banner`, `boss-grade`, `hud-level`, `hud-xp`, `equip-slot-head`, `nav-inventory-btn`, `open-chest-btn`, `chest-reward-toast`, `nav-track-btn`, `hud-quests`.

If you change a testid, update the spec in the same PR. Landing e2e currently expects the hero heading to contain `Stay sharp`, **Start as Guest** on `landing-enter`, **Sign in with GitHub** on `landing-github`, and Guild Pass price text `$79`. Those are live contracts until a dedicated UI PR changes both copy and tests.

### Accessibility and polish bar

`.unslop-anything/chart.md` records the dungeon brand (dark-only palette, pixel tileset, display / pixel / body / mono fonts) and marks business logic, the three storage keys above, and landing e2e testids as off limits for visual drive-bys.

Keep the bar already applied on the landing and app chrome:

- Keyboard Tab order follows reading order; **Skip to content** is the first stop; no Tab traps (including in the demo editor).
- Visible `:focus-visible` rings.
- Touch targets at least **44px** on touch viewports.
- Inputs and editors at least **16px** font size (avoids iOS focus zoom).
- Honor `prefers-reduced-motion: reduce` in CSS, landing showcases, map motion, and demo playback.
- Honest copy: local-only saves and handles; no fake billing or waitlists.

## Bundle budget

`npm run check` runs `scripts/check-bundle.mjs` after `npm run build`.

- Budget: **150 kB gzip** (`bytes > 150_000` fails).
- Counts entry scripts and Vite modulepreloads referenced from `dist/index.html`.
- Lazy quest / armory / landing-demo chunks are excluded from that entry total — keep `QuestArena`, `WorldMap`, `CharacterPage`, `BossVictoryCard`, `CodeEditorPanel`, and `LandingDemo` lazy-loaded.

## Verification commands

Run these before opening any PR:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run check
npm run e2e
```

`npm run e2e` needs Chromium: `npx playwright install chromium`. CI (`.github/workflows/ci.yml`) runs typecheck, lint, test, build, and check on Node 22, plus a separate Playwright job.

Local app: `npm ci` then `npm run dev`. Preview: `npm run preview`.

## Docs map

- [`README.md`](README.md) — player- and contributor-facing product description, stack, commands.
- [`AGENTS.md`](AGENTS.md) — this file. Source of truth for agents.
- [`HANDOFF.md`](HANDOFF.md) — retired mobile-campaign brief. Do not implement from it.
