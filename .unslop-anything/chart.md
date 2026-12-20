# Chart

Stack: React 19.3, Vite 8.4, TypeScript 7, Tailwind CSS 4.3 (custom CSS sheets)
Platforms: web (desktop and mobile viewports, dark-only theme)
Visits: on

## Top tasks
1. Understand the TypeScript dungeon offer and run the live demo on `/`.
2. Enter Room 1 (`/room/first-gate`) or save a local adventurer handle on `/`.

## Users and context
Learners and developers practicing TypeScript basics in a browser at a desk with a keyboard or previewing one-handed on a phone.

## Brand
- Color: `#0d101d` dungeon canvas, `#181d30` stone panel, `#ffcb60` torch gold (primary CTA), `#71e7bc` emerald (cleared/success), `#65dffa` frost cyan (rare/mana), `#b9a6ff` crystal violet (focus/epic/accent)
- Type: `Fredoka Variable` (display headings), `Silkscreen` (pixel badges/levels), `Figtree` (body UI), `JetBrains Mono` (code)
- Keep: Dark-only dungeon palette (`color-scheme: dark`), pixel-art tileset (`/crypt.png`), and custom pixel sprites (`HeroSprite`, `MonsterSprite`, `ItemSprite`).
- Style: none

## Accepted
- Dark-only theme (`color-scheme: dark`): deliberate dungeon RPG aesthetic across landing and app, 2026-12-19.
- `--violet` (`#b9a6ff`) rarity and interactive focus/tab accents: matches the dungeon crystal artwork, 2026-12-19.
- Dungeon board torchlight/crystal/sprite glows (`src/dungeon.css`) and active map pin glow (`src/map.css`): game-world visual effects over pixel-art tiles and painted biome maps, 2026-12-20.

## Off limits
- Business logic and storage schemas (`devrealm.dungeon.ts.v1`, `devrealm.account.v1`, `devrealm.save.v1`).
- Existing E2E `data-testid` contracts in `e2e/landing.spec.ts`, `e2e/workspace.spec.ts`, `e2e/campaign-map.spec.ts`, and `e2e/rpg-mvp.spec.ts`.
