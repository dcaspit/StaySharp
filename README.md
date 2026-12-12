# MorningDiff

MorningDiff is a short daily practice for software engineers: read a multi-language snippet, answer a multiple-choice question, and see why the right line matters. A session is 5 questions (about 5 minutes) or 10 questions (about 10 minutes). Version 1 has no login.

## Run it locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). The app starts in **mock mode**: questions come from the in-browser bank in `src/api/bank.ts`, and your streak, answers, and session history are stored in `localStorage`.

## Mock mode and a real API

HTTP is used only when `VITE_API_BASE_URL` is set and mock mode is not forced on.

| `VITE_USE_MOCK` | `VITE_API_BASE_URL` | Result |
| --- | --- | --- |
| `true` | unset or set | Mock bank |
| `false` or unset | unset | Mock bank |
| `false` or unset | `http://localhost:8080` | That API |

Copy the example file and restart the dev server after edits. Vite reads these at startup.

```bash
cp .env.example .env.local
```

```bash
# .env.local — talk to a backend that implements API_CONTRACT.md
VITE_USE_MOCK=false
VITE_API_BASE_URL=http://localhost:8080
```

`VITE_API_BASE_URL` is an absolute `http` or `https` URL with no trailing path required. The client calls `/api/...` on that origin (a prefix such as `http://localhost:8080/v1` is kept). In HTTP mode every request sends:

- `X-StaySharp-Client` — a UUID stored in this browser under `staysharp.clientId`
- `X-StaySharp-Timezone` — the browser IANA timezone, used to bucket the streak

Mock stats live under `staysharp.mock.v1` and do not move to the server when you switch modes. Those header and storage names stay as they are so an existing streak and the backend contract keep working after the MorningDiff rename.

The request and response shapes are in [`API_CONTRACT.md`](API_CONTRACT.md). `src/api/` is a typed client: `createMockApi` implements the contract locally, and `createHttpApi` performs the same calls over `fetch`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Typecheck and production build |
| `npm run lint` | oxlint |
| `npm run check` | Bank invariants, the daily set, and mock-contract behavior |
| `npm test` | Vitest unit tests for `src/lib` and `src/api` |
| `npm run e2e` | Playwright smoke tests at 1440×900 and 390×844 (run `npx playwright install chromium` once) |
| `npm run preview` | Serve the production build |

## Using the app

Today opens on the sun. Start begins **today's set**: 5 questions, the same for everyone on the same date, numbered from the launch date ("MorningDiff #12"). It changes at local midnight and no question repeats until the bank has been used up (6 days with the current 30 questions). There is one attempt per day: after finishing, Today shows the score, the time until the next set, and a link back to the recap.

Practice is the launcher for extra sessions: pick 5 or 10 questions and, if you want, limit languages, categories, and formats (A–D choice, Tap the line, Review the diff). Leaving a group unselected means all of it. Filters that match fewer questions than the session length return a clear error beside the Start button instead of a short session. The filters are remembered in this browser. Progress is the record kept in this browser: the streak and grace day, a four-week calendar, a language × category mastery map for the last 30 days (a cell needs 3 answers before it is rated; tap one to practice it), and finished sessions.

Every screen has its own URL (`/`, `/practice`, `/progress`, `/session/:id`, `/recap/:id`; `/streak` still redirects), so Back works and a reload returns to the same question. Leaving today's set midway keeps the answers; Today offers Resume.

During a session:

- On a phone the prompt, the code, and the options stack in one column. After an answer, the lines that explain it scroll into view and a slim bar at the bottom shows the verdict and Next.
- On desktop the code stays pinned on the left and the options sit on the right. `1`–`4` choose an option (A–D, or approve and the three flags) and `Enter` moves on. Those hints stay off touch screens.
- Tap the line: tap a line, then Submit. With a keyboard, the arrow keys step into and through the lines, `Enter` picks one, and `Enter` again submits it.
- Wrap on the code card soft-wraps long lines with a hanging indent. It starts on under 1024px.
- After an answer, Original / Show fix can reveal a one-line diff when the question has one.
- Practice: End asks first, then shows a recap if at least one question was answered. Today's set: Leave saves your place.

The theme follows the system setting until the sun/moon button in the top bar picks one; the choice is kept in this browser (`staysharp.theme`) and applied before first paint.

Feedback names the correct choice or line, explains it, and highlights the relevant lines. In practice sessions, a miss in this browser is queued for tomorrow, then 3 days, then 7 days. The recap shows score, accuracy, time, a copyable result line with the day number, and every answered question.

A streak counts local days that include a **finished** session (every question answered), daily or practice. Today still counts if the last finished session was yesterday. One missed calendar day per ISO week is forgiven and does not add to the count. A second miss in that same week ends the streak.

## The paid offer and funnel events

Pro is configured, not hard-coded, because the price, where the button goes, and what is locked are still the owner's decisions. Set these in `.env.local` (see `.env.example`):

| Variable | Effect when unset | Effect when set |
| --- | --- | --- |
| `VITE_PRO_PRICE` | Pro reads "Not on sale yet" | Shown as the one price, verbatim |
| `VITE_PRO_CHECKOUT_URL` | No buy button | The button links here (needs a price too) |
| `VITE_PRO_GATING` | Everything is free | `true` locks Practice (and so drills and filters) unless this browser has Pro |

Pro is stored in this browser only (`staysharp.pro`); there are no accounts. `recordPurchase()` in `src/lib/offer.ts` is the one place a purchase unlocks and is counted, and it is not wired to anything yet: how a buyer reaches it depends on the payment decision. Do not turn gating on before it is.

Funnel events go through `track(event, props)` in `src/lib/track.ts`: `visit`, `daily_started`, `daily_finished`, `offer_seen`, `offer_clicked`, and `paid`. It does nothing until a provider is plugged in with `setTracker`; in development it logs to the console.

CI (`.github/workflows/ci.yml`) runs typecheck, lint, check, unit tests, build, and the end-to-end tests on every pull request.

## Layout

```
src/api/        typed client, mock bank, local stats
src/screens/    landing, practice, progress, session (split under session/), recap
e2e/            Playwright smoke tests, one per question format at both widths
src/components/ code view and small chrome
API_CONTRACT.md contract for the backend service
```
