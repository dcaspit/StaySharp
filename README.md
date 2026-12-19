# DevRealm · TypeScript Dungeon

Program your way out of seven rooms. `/` is the landing page: a live demo, the room list, pricing, and an optional local account. **Play now** or **Enter the dungeon** opens the first uncleared room. Change the code in `escape.ts`, run it, and watch your hero follow the instructions. Open **Rooms** for a map, a list of lessons and replays. The HUD logo returns to the landing page. No server is required.

## How to play

- **Run code** (Ctrl/⌘ + Enter) executes from the start of the room. Pause, resume, switch to 2× speed, or **Step** through one tile or action. Rewind resets the board, not the draft. Editing a paused run also rewinds.
- The arrow shows the direction you face. Walking onto a key collects it. Collect all keys and defeat all enemies before opening the door from an adjacent tile.
- **Commands**, **Example** and **Hint** explain the available actions, the current syntax and the route. The editor highlights the active line or the first error. Later rooms show live variable values.
- **Character** shows equipment and badges. **Inventory** holds chests, double-XP potions, frost shields and hint scrolls. First clears award XP and equipment automatically. Replays extend a streak without duplicating loot.
- **The Last Warden** records your best grade. Each failed run or unprotected hint adds one penalty. S: none, A: 1–2, B: 3–4, C: 5+. One scroll automatically protects the first hint reveal while attempting the Warden. Earlier hints are free.

## Example: Ember Crossing

```ts
move("right", 4);
jump();
attack();
move("down", 4);
openDoor();
```

The first two rooms teach calls, string and number arguments, and ordering. Later rooms require a typed constant, a counted loop, an enemy check, a function with a typed parameter, and an array traversed with `for…of`.

## Development

Use Node 22. Run `npm ci`, then `npm run dev`. Production hosts must rewrite browser routes to index.html (see vercel.json).

| Command | Purpose |
| --- | --- |
| npm run lint | Oxlint |
| npm test | Interpreter, room, progression and storage tests |
| npm run build | TypeScript checks and production build |
| npm run check | Check entry JavaScript against a 150 kB gzip budget (excludes lazy chunks) |
| npm run preview | Serve the production build |
| npm run e2e | Chromium desktop and phone playthroughs; install with `npx playwright install chromium` |

## Implementation

- `src/data/tracks/index.ts` defines the rooms, objectives, layouts and starter programs. The reference routes in `e2e/solutions.ts` are test fixtures, not the grading strategy.
- `src/engine/codeRunner.ts` parses TypeScript with Babel and interprets a bounded subset in a disposable Web Worker. This is not a full compiler or static type checker. Only the implemented expressions, statements, annotations and game commands are supported. No arbitrary JavaScript is executed. Runs are limited to 10,000 source characters, 2,000 interpreter steps, eight nested calls, 100 board actions and a five-second worker timeout.
- `src/engine/dungeon.ts` simulates movement, collisions and interactions. The UI plays back immutable board snapshots independent of simulation speed. A program must open the door and meet the room’s learning objective, not match a hard-coded answer.
- Saves and draft code stay on this device under `devrealm.dungeon.ts.v1`. The previous campaign’s `devrealm.save.v1` data is left untouched. Optional landing-page accounts live under `devrealm.account.v1` and do not replace the dungeon save. Settings lets you rename your hero, toggle audio or reset the dungeon.
