# DevRealm · Mobile development RPG

Learn React Native and Expo through three code-reading quests, three interactive labs and a four-phase boss. No account or server required.

## Play

- **Quest path** — pick an island for its objective, difficulty and loot preview, or start directly. Switch to List for a linear view. Quest URLs support refresh, back and forward. The other realms are previews.
- **Coding** — edit in CodeMirror, then Run & attack (Ctrl/⌘ + Enter). Tab leaves the editor. Escape exits fullscreen. Use the arrow keys on the desktop separator to resize. Phones have Objective, Code and Tests views plus a punctuation row. Expand a test to compare input, expected and received output.
- **Character** — select any gear slot for item previews, power comparisons and equip controls. Stronger drops auto-equip. HP and mana contribute to power, not attempt limits. Each 400 power adds one gem to a first clear.
- **Inventory** — open chests, activate double XP for the next first clear and buy frost shields. Clear any quest, including a replay, to extend a streak. A shield covers one missed day when you return. Replays never duplicate rewards.
- **Boss** — phases, mistakes and hint use persist. One scroll automatically protects the grade on the first hint reveal per coding phase. Without scrolls hints still work. The victory card records your best grade.
- **Settings** — rename your character, enable optional sound effects (off by default), or reset the save. Motion respects system preferences.

## Development

Use Node 22. Install once with `npm ci`, then run `npm run dev`. Production hosts must rewrite browser routes to index.html (see vercel.json).

| Command | Purpose |
| --- | --- |
| npm run lint | Oxlint |
| npm test | Progression, storage and code-runner unit tests |
| npm run build | TypeScript checks and production build |
| npm run check | Check the built entry scripts against a 150 kB gzip budget |
| npm run preview | Serve the production build |
| npm run e2e | Chromium desktop and phone playthroughs; install with npx playwright install chromium |

## Architecture

The React app uses the History API and keeps existing v1 progress in localStorage under devrealm.save.v1. Changes of device, browser or origin do not transfer saves. Code drafts are debounced with a flush on run, navigation and page hide. Rewards save on success, before navigating away.

The course data and browser-side test functions live in src/data/tracks. CodeMirror and the character sheet load separately from the map. Each coding run executes in a disposable Web Worker with a three-second timeout so slow code does not block the UI. This is a responsiveness boundary, **not a security sandbox** for third-party code. The runner supports JavaScript and a limited subset of TypeScript annotations, not a native emulator.
