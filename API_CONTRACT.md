# MorningDiff API contract (v1)

This is the HTTP contract for the MorningDiff backend. The browser app in this repo is the client. It does not authenticate users. A backend that implements this document can replace the in-browser mock by setting `VITE_API_BASE_URL`.

The product was renamed from StaySharp to MorningDiff. Request headers and localStorage keys are unchanged, so existing backends and browser streaks stay compatible: `X-StaySharp-Client`, `X-StaySharp-Timezone`, `staysharp.clientId`, and `staysharp.mock.v1`.

The sample questions in `src/api/bank.ts` are the mock bank only. The server owns its own bank and must not assume those ids. Questions must use the same field shapes.

Paths below are relative to the deployment origin, or to whatever prefix the client is configured with. The client requests `/api/daily`, `/api/sessions`, `/api/sessions/:sessionId`, `/api/sessions/:sessionId/answers`, and `/api/stats`.

## Identity

There is no login and no cookie session.

Every request must include:

| Header | Required | Value |
| --- | --- | --- |
| `Accept` | no | `application/json` when the client sends it |
| `Content-Type` | for bodies | `application/json` |
| `X-StaySharp-Client` | yes | Canonical UUID (RFC 4122 / RFC 9562), for example `550e8400-e29b-41d4-a716-446655440000` |
| `X-StaySharp-Timezone` | no | IANA timezone such as `America/Los_Angeles`. Missing or blank means `UTC`. |

`X-StaySharp-Client` is an unguessable partition key the browser generates once and stores locally. It is not a secret credential. Scope every session and all stats to that id. A session created by client A is invisible to client B (`404 SESSION_NOT_FOUND`, not `403`).

Reject a missing client header with `400 CLIENT_ID_REQUIRED`. Reject a present but non-UUID value with `400 INVALID_CLIENT_ID`. Reject a present but unknown timezone with `400 INVALID_TIMEZONE`. Header names are case-insensitive; the client sends the canonical names above.

## Conventions

- JSON objects use UTF-8. Unknown request fields are `400 VALIDATION_ERROR`.
- Success bodies are JSON objects. Do not wrap them in a `data` envelope.
- `sessionId` matches `^ses_[a-z0-9]{8,64}$`. The mock uses `ses_` plus 16 hex characters. Treat ids as opaque.
- Question `id` is a non-empty string chosen by the server.
- For `mcq` (the default) and `review-diff`, `options` has exactly four strings, in order. Index `0` is choice A, or the approve decision, and index `3` is choice D, or the third flag. Do not shuffle them after the session is created. `tap-line` questions omit `options`.
- `highlightLines` is a non-empty array of 1-based line numbers in `code` (split on `\n`). Values are unique and ascending, and each one is within the snippet.
- `accuracy` values are fractions in `[0, 1]`, rounded to 4 decimal places (`1/3` → `0.3333`). When `answered` is `0`, `accuracy` is `0`. Clients should show that case as “no data”, not as a measured zero.
- Timestamps are ISO-8601 UTC (`2026-12-11T18:00:00.000Z`).
- `POST /api/sessions` does not include `correctOptionIndex`, `explanation`, `highlightLines`, `optionExplanations`, or `fix`. Those appear only from the answer endpoint, and the last two are optional there.
- A session does not exclude questions the client has seen before. The HTTP API is not a spaced-repetition scheduler.
- An HTTP service picks matching questions uniformly at random, without replacement, and returns exactly `count` of them. If fewer than `count` match, it does not return a short session. The in-browser mock uses the same filters, then places due review-queue questions first, then questions from weak language × category cells, then the rest at random. See Reference behavior.

## Shared types

```ts
type Language = "typescript" | "python" | "swift" | "kotlin" | "go" | "rust"

type Category =
  | "bug" // Spot the bug or edge case
  | "output" // Predict the output or behavior
  | "systems" // Concurrency, memory, or performance
  | "architecture" // Architecture and best practices

type Difficulty = "easy" | "medium" | "hard"

type QuestionKind = "mcq" | "tap-line" | "review-diff"

interface DiffLine {
  op: "context" | "add" | "del"
  text: string
}

interface QuestionPublic {
  id: string
  language: Language
  category: Category
  difficulty: Difficulty
  prompt: string
  code: string
  /** Omitted means `mcq`. */
  kind?: QuestionKind
  /** Required unless `kind` is `tap-line`. */
  options?: [string, string, string, string]
  /** `review-diff` only. */
  diffHeader?: string
  diffLines?: DiffLine[]
}

interface CreateSessionRequest {
  count: 5 | 10
  languages?: Language[]
  categories?: Category[]
  difficulty?: Difficulty
  /** Omitted means every format. `mcq` matches questions that omit `kind`. */
  formats?: QuestionKind[]
}

interface CreateSessionResponse {
  sessionId: string
  questions: QuestionPublic[]
}

interface SubmitAnswerRequest {
  questionId: string
  /** Required for `mcq` and `review-diff`. Absent for `tap-line`. */
  selectedOptionIndex?: number
  /** Required for `tap-line`. 1-based line in `code`. Absent otherwise. */
  selectedLine?: number
  timeSpentMs: number
}

interface SubmitAnswerResponse {
  isCorrect: boolean
  correctOptionIndex: number
  explanation: string
  highlightLines: number[]
  /** `tap-line` only. For that kind, `correctOptionIndex` is `0` and is not a choice. */
  correctLines?: number[]
}

interface DailyInfo {
  /** Day #1 is the launch date (`DAILY_EPOCH`). */
  number: number
  /** The client's civil day, `YYYY-MM-DD`. */
  date: string
}

interface RecordedAnswer extends SubmitAnswerResponse {
  questionId: string
  selectedOptionIndex?: number
  selectedLine?: number
  timeSpentMs: number
}

interface SessionStateResponse extends CreateSessionResponse {
  createdAt: string
  /** Accepted answers so far, in the order they were accepted, each with its grade. */
  answers: RecordedAnswer[]
  /** Present only on a daily session. */
  daily?: DailyInfo
}

interface CategoryAccuracy {
  category: Category
  answered: number
  correct: number
  accuracy: number
}

interface LanguageAccuracy {
  language: Language
  answered: number
  correct: number
  accuracy: number
}

interface RecentSession {
  sessionId: string
  completedAt: string
  questionCount: number
  correctCount: number
  accuracy: number
  elapsedMs: number
  languages: Language[]
  categories: Category[]
}

interface StatsResponse {
  streak: number
  totalAnswered: number
  accuracyByCategory: CategoryAccuracy[]
  accuracyByLanguage: LanguageAccuracy[]
  recentSessions: RecentSession[]
  /** Optional. 24 cells over the last 30 days. Old servers omit it. */
  mastery?: MasteryCell[]
}

interface MasteryCell {
  language: Language
  category: Category
  answered: number
  correct: number
  /** `null` when `answered` is 0. */
  accuracy: number | null
}

interface ErrorBody {
  error: {
    code: string
    message: string
    details?: Record<string, unknown>
  }
}
```

Canonical category order: `bug`, `output`, `systems`, `architecture`.

Canonical language order: `typescript`, `python`, `swift`, `kotlin`, `go`, `rust`.

## Question kinds

`kind` is optional. Omitted, or `"mcq"`, is the v1 multiple-choice question: four `options`, answered with `selectedOptionIndex` `0`–`3`. Existing clients and banks keep working without sending `kind`.

`tap-line` omits `options`. `code` is the snippet, one statement per line. The client submits `selectedLine` (1-based) and must not send `selectedOptionIndex`. The grade adds `correctLines`, the accepted lines, and may add `fix`. `correctOptionIndex` is `0` and is not a choice. `highlightLines` still names the lines the explanation hangs on.

`review-diff` is a pull-request hunk. `diffHeader` names the file and symbol (`@@ store/store.go · Get`). `diffLines` is the hunk in order; `text` does not include the `+` or `-` marker. `code` is those texts joined with newlines, so `highlightLines` still indexes `code`. `options[0]` is the approve decision (the label starts with `Approve`). `options[1]` through `options[3]` are the three flags. The client submits `selectedOptionIndex`. Per-choice notes come back in optional `optionExplanations` (`"A"` is approve), same as multiple choice. The answer key is not on the session payload.

`formats` on `POST /api/sessions` limits the bank to those kinds. Omit it to mix every format. A present array is non-empty and unique. `"mcq"` matches questions that omit `kind`.

## Errors

Non-success responses use `ErrorBody` and one of these codes.

| HTTP | `error.code` | When |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Body is not a JSON object, has an unknown field, or a field fails the rules below |
| 400 | `CLIENT_ID_REQUIRED` | `X-StaySharp-Client` is missing |
| 400 | `INVALID_CLIENT_ID` | The header is not a UUID |
| 400 | `INVALID_TIMEZONE` | `X-StaySharp-Timezone` is present and not a valid IANA name |
| 404 | `SESSION_NOT_FOUND` | Unknown id, or the session belongs to another client |
| 404 | `QUESTION_NOT_FOUND` | `questionId` is not in that session |
| 409 | `ALREADY_ANSWERED` | This question already has a different choice recorded |
| 422 | `NOT_ENOUGH_QUESTIONS` | The filters match fewer than `count` questions |
| 500 | `INTERNAL` | Unexpected failure |

`NOT_ENOUGH_QUESTIONS` must include:

```json
{ "available": 3, "requested": 5 }
```

`available` is an integer ≥ 0. `requested` is the `count` from the request. The message must be readable on its own. The mock uses `No questions match these filters; 5 were requested.` when `available` is 0, and `Only 3 questions match these filters; 5 were requested.` otherwise (`1 question matches` when `available` is 1).

`ALREADY_ANSWERED` should include the stored grade in `details` so a client that lost the first response can recover:

```json
{
  "selectedOptionIndex": 1,
  "isCorrect": false,
  "correctOptionIndex": 0,
  "explanation": "…",
  "highlightLines": [6, 7]
}
```

Example:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "count must be 5 or 10."
  }
}
```

## `POST /api/sessions`

Creates a session for the calling client and returns its questions **without answers**.

**Status:** `201 Created`

### Request

Omitted `languages`, `categories`, `difficulty`, or `formats` means “do not filter on that dimension”. A present `languages`, `categories`, or `formats` array must be non-empty and contain no duplicates. Filters combine with AND.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://staysharp.app/schemas/create-session-request.json",
  "type": "object",
  "additionalProperties": false,
  "required": ["count"],
  "properties": {
    "count": { "enum": [5, 10] },
    "languages": {
      "type": "array",
      "minItems": 1,
      "uniqueItems": true,
      "items": {
        "enum": ["typescript", "python", "swift", "kotlin", "go", "rust"]
      }
    },
    "categories": {
      "type": "array",
      "minItems": 1,
      "uniqueItems": true,
      "items": {
        "enum": ["bug", "output", "systems", "architecture"]
      }
    },
    "difficulty": { "enum": ["easy", "medium", "hard"] },
    "formats": {
      "type": "array",
      "minItems": 1,
      "uniqueItems": true,
      "items": { "enum": ["mcq", "tap-line", "review-diff"] }
    }
  }
}
```

Example:

```json
{
  "count": 5,
  "languages": ["typescript", "rust"],
  "categories": ["bug", "systems"]
}
```

### Response

`questions.length` is exactly `count`. Order is the order the client must show.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://staysharp.app/schemas/create-session-response.json",
  "type": "object",
  "additionalProperties": false,
  "required": ["sessionId", "questions"],
  "properties": {
    "sessionId": { "type": "string", "pattern": "^ses_[a-z0-9]{8,64}$" },
    "questions": {
      "type": "array",
      "items": { "$ref": "#/$defs/question" }
    }
  },
  "$defs": {
    "question": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "language", "category", "difficulty", "prompt", "code"],
      "properties": {
        "id": { "type": "string", "minLength": 1 },
        "kind": { "enum": ["mcq", "tap-line", "review-diff"] },
        "language": {
          "enum": ["typescript", "python", "swift", "kotlin", "go", "rust"]
        },
        "category": {
          "enum": ["bug", "output", "systems", "architecture"]
        },
        "difficulty": { "enum": ["easy", "medium", "hard"] },
        "prompt": { "type": "string", "minLength": 1 },
        "code": { "type": "string", "minLength": 1 },
        "options": {
          "type": "array",
          "minItems": 4,
          "maxItems": 4,
          "items": { "type": "string", "minLength": 1 }
        },
        "diffHeader": { "type": "string", "minLength": 1 },
        "diffLines": {
          "type": "array",
          "minItems": 1,
          "items": {
            "type": "object",
            "additionalProperties": false,
            "required": ["op", "text"],
            "properties": {
              "op": { "enum": ["context", "add", "del"] },
              "text": { "type": "string" }
            }
          }
        }
      },
      "allOf": [
        {
          "if": {
            "not": {
              "properties": { "kind": { "const": "tap-line" } },
              "required": ["kind"]
            }
          },
          "then": { "required": ["options"] }
        },
        {
          "if": {
            "properties": { "kind": { "const": "review-diff" } },
            "required": ["kind"]
          },
          "then": { "required": ["options", "diffHeader", "diffLines"] }
        }
      ]
    }
  }
}
```

Example:

```json
{
  "sessionId": "ses_4f1c9a2b7e10d388",
  "questions": [
    {
      "id": "q_go_slice_append",
      "language": "go",
      "category": "bug",
      "difficulty": "hard",
      "prompt": "What does this print?",
      "code": "package main\n\nimport \"fmt\"\n\nfunc suffix(nums []int) []int {\n    head := nums[:2]\n    head = append(head, 99)\n    return head\n}\n",
      "options": [
        "[1 2 99 4] [1 2 99]",
        "[1 2 3 4] [1 2 99]",
        "[1 2 99] [1 2 99]",
        "It panics. append grows past a slice that has no spare capacity."
      ]
    }
  ]
}
```

The example is abbreviated to one question. A real `201` for `"count": 5` contains five.

## `GET /api/daily`

Returns today's daily set for the calling client: the same 5 questions for every client on the same civil date. The first call of a day creates the client's daily session; every later call that day returns that same session, with the answers recorded so far. That makes it safe to call on every visit to Today and lets the client resume after a reload. One attempt per day: there is no way to start the daily set over.

**Status:** `200 OK` · **Response:** `SessionStateResponse`, with `daily` present and `questions.length` equal to 5. Questions carry no answer key, the same as `POST /api/sessions`. Grades appear only inside `answers`, for questions already answered.

"Today" is the civil date in `X-StaySharp-Timezone` (or `UTC`), so the set changes at the client's local midnight. A session started before midnight stays answerable after it; the next call to `/api/daily` returns the new day's session.

### Choosing the set

The set depends only on the date and the bank. The reference implementation is `dailyQuestions` in `src/api/daily.ts`; a server should port it rather than invent its own, so the day number and the share line mean the same thing everywhere.

1. `number` is the count of civil days from `DAILY_EPOCH` (day #1) to `date`, plus one.
2. Days are grouped into cycles of `floor(bankSize / 5)` days. Day index `number − 1` falls in cycle `floor(index / daysPerCycle)` at slot `index mod daysPerCycle`.
3. For each cycle, sort the bank by `id`, split it by `kind`, shuffle each kind and the order of kinds with a PRNG seeded from the cycle number, then interleave the kinds in proportion to their size (smooth weighted round robin).
4. The day's set is the 5 questions at `slot × 5` in that cycle's order.

No question repeats inside a cycle, and each day mixes formats. A bank that is not a multiple of 5 leaves up to 4 questions out of each cycle; they come back in later cycles. Adding questions to the bank reshuffles every cycle, so past day numbers will not keep their old questions once the bank changes.

Completing the daily set counts toward `streak` exactly like any other completed session.

## `GET /api/sessions/:sessionId`

Returns one of the calling client's sessions, with its questions and the answers recorded so far, so a reload or a shared link can resume where it left off.

**Status:** `200 OK` · **Response:** `SessionStateResponse`. `daily` is present when the session is a daily set.

`404 SESSION_NOT_FOUND` when the id is unknown or belongs to another client. A server may expire sessions that were never finished; the mock keeps the last 40 sessions from the last 14 days.

## `POST /api/sessions/:sessionId/answers`

Grades one question. The server decides correctness. The client never receives the answer key up front.

**Status:** `200 OK`

### Request

`timeSpentMs` is how long the question was on screen before the attempt, in milliseconds. It is an integer from `0` through `1800000` (30 minutes).

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://staysharp.app/schemas/submit-answer-request.json",
  "type": "object",
  "additionalProperties": false,
  "required": ["questionId", "timeSpentMs"],
  "properties": {
    "questionId": { "type": "string", "minLength": 1 },
    "selectedOptionIndex": { "type": "integer", "minimum": 0, "maximum": 3 },
    "selectedLine": { "type": "integer", "minimum": 1 },
    "timeSpentMs": { "type": "integer", "minimum": 0, "maximum": 1800000 }
  },
  "oneOf": [
    { "required": ["selectedOptionIndex"], "not": { "required": ["selectedLine"] } },
    { "required": ["selectedLine"], "not": { "required": ["selectedOptionIndex"] } }
  ]
}
```

Example:

```json
{
  "questionId": "q_go_slice_append",
  "selectedOptionIndex": 0,
  "timeSpentMs": 18400
}
```

### Response

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://staysharp.app/schemas/submit-answer-response.json",
  "type": "object",
  "additionalProperties": false,
  "required": ["isCorrect", "correctOptionIndex", "explanation", "highlightLines"],
  "properties": {
    "isCorrect": { "type": "boolean" },
    "correctOptionIndex": { "type": "integer", "minimum": 0, "maximum": 3 },
    "explanation": { "type": "string", "minLength": 1 },
    "highlightLines": {
      "type": "array",
      "minItems": 1,
      "uniqueItems": true,
      "items": { "type": "integer", "minimum": 1 }
    },
    "optionExplanations": {
      "type": "object",
      "additionalProperties": { "type": "string", "minLength": 1 }
    },
    "fix": {
      "type": "object",
      "additionalProperties": false,
      "required": ["removeLine", "replacement", "note"],
      "properties": {
        "removeLine": { "type": "integer", "minimum": 1 },
        "replacement": { "type": "string", "minLength": 1 },
        "note": { "type": "string", "minLength": 1 }
      }
    },
    "correctLines": {
      "type": "array",
      "minItems": 1,
      "uniqueItems": true,
      "items": { "type": "integer", "minimum": 1 }
    }
  }
}
```

`optionExplanations` and `fix` are optional. Old servers omit them. Clients must not require them: fall back to `explanation` and `highlightLines`, and hide the fix view when `fix` is absent. When present, `optionExplanations` maps `"A"`–`"D"` to a short note, and `fix.removeLine` is a 1-based line in that question’s `code`. `replacement` is a single line. The same optional fields may be copied into `ALREADY_ANSWERED` `details` beside the stored grade. They are never included on `POST /api/sessions`.

Example:

```json
{
  "isCorrect": true,
  "correctOptionIndex": 0,
  "explanation": "`nums[:2]` still shares the backing array. append writes into spare capacity and overwrites nums[2].",
  "highlightLines": [6, 7]
}
```

### Retries

The first accepted answer for a question wins. It is stored with that `selectedOptionIndex` and `timeSpentMs`.

- The same `questionId` and `selectedOptionIndex` posted again returns `200` and the original grade. Ignore the new `timeSpentMs`. Do not change aggregates.
- A different `selectedOptionIndex` returns `409 ALREADY_ANSWERED` with the stored grade in `details`. Do not change the stored choice or aggregates.

Recording an answer increments the client’s answer totals immediately, including when the session is still in progress. It does not by itself extend the streak.

## `GET /api/stats`

Returns the calling client’s record. There is no request body.

**Status:** `200 OK`

`Cache-Control: no-store` is appropriate.

### Response

`accuracyByCategory` has exactly four objects, in canonical category order, including categories with `answered: 0`.

`accuracyByLanguage` has exactly six objects, in canonical language order, including languages with `answered: 0`.

`recentSessions` contains only **completed** sessions, newest first, at most 20. A session is complete when every one of its questions has an accepted answer. `completedAt` is when the last of those answers was accepted. `elapsedMs` is the sum of the stored `timeSpentMs` values (the first submission of each question, not a wall clock). `accuracy` is `correctCount / questionCount` rounded to 4 decimal places. `languages` and `categories` list the distinct values on that session’s questions, in the order they first appear. `questionCount` is the session size (5 or 10), not a partial count.

`totalAnswered` counts every accepted answer for the client, including answers in sessions that are not finished yet.

`streak` is the number of consecutive civil days, in the client’s timezone, that contain at least one **completed** session. One missed calendar day per ISO week (Monday through Sunday) is forgiven. A forgiven day does not add to the count. It only keeps the walk from ending.

1. Bucket each completed session’s `completedAt` into a `YYYY-MM-DD` in `X-StaySharp-Timezone` (or `UTC`). Do not subtract 24 hours to find the previous day; step the calendar date, so a DST change does not skip or double a day.
2. Let `today` be the current civil day in that timezone. Today is not a missed day while it is still today.
3. If `today` has a completed session, start there. Otherwise start at yesterday.
4. Walk backward. A day with a completed session adds 1. A day without one may be skipped when this walk has not already skipped another day in that day’s ISO week. A second skipped day in the same ISO week ends the walk. If the walk never reaches a completed session, the streak is `0`.

Answering questions without finishing the session does not affect `streak` or `recentSessions`. Finishing one today, finishing one yesterday, or bridging a single missed day in an ISO week from a completion on the other side of that day, keeps the streak alive. Two missed days in the same ISO week end it. The wire value is still the integer `streak`. Clients that want to say whether this week’s grace day was used can derive that from `recentSessions` with the same walk; servers do not add a field for it.

A client with no history:

```json
{
  "streak": 0,
  "totalAnswered": 0,
  "accuracyByCategory": [
    { "category": "bug", "answered": 0, "correct": 0, "accuracy": 0 },
    { "category": "output", "answered": 0, "correct": 0, "accuracy": 0 },
    { "category": "systems", "answered": 0, "correct": 0, "accuracy": 0 },
    { "category": "architecture", "answered": 0, "correct": 0, "accuracy": 0 }
  ],
  "accuracyByLanguage": [
    { "language": "typescript", "answered": 0, "correct": 0, "accuracy": 0 },
    { "language": "python", "answered": 0, "correct": 0, "accuracy": 0 },
    { "language": "swift", "answered": 0, "correct": 0, "accuracy": 0 },
    { "language": "kotlin", "answered": 0, "correct": 0, "accuracy": 0 },
    { "language": "go", "answered": 0, "correct": 0, "accuracy": 0 },
    { "language": "rust", "answered": 0, "correct": 0, "accuracy": 0 }
  ],
  "recentSessions": []
}
```

Schema:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://staysharp.app/schemas/stats-response.json",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "streak",
    "totalAnswered",
    "accuracyByCategory",
    "accuracyByLanguage",
    "recentSessions"
  ],
  "properties": {
    "streak": { "type": "integer", "minimum": 0 },
    "totalAnswered": { "type": "integer", "minimum": 0 },
    "accuracyByCategory": {
      "type": "array",
      "minItems": 4,
      "maxItems": 4,
      "items": { "$ref": "#/$defs/categoryAccuracy" }
    },
    "accuracyByLanguage": {
      "type": "array",
      "minItems": 6,
      "maxItems": 6,
      "items": { "$ref": "#/$defs/languageAccuracy" }
    },
    "recentSessions": {
      "type": "array",
      "maxItems": 20,
      "items": { "$ref": "#/$defs/recentSession" }
    }
  },
  "$defs": {
    "categoryAccuracy": {
      "type": "object",
      "additionalProperties": false,
      "required": ["category", "answered", "correct", "accuracy"],
      "properties": {
        "category": { "enum": ["bug", "output", "systems", "architecture"] },
        "answered": { "type": "integer", "minimum": 0 },
        "correct": { "type": "integer", "minimum": 0 },
        "accuracy": { "type": "number", "minimum": 0, "maximum": 1 }
      }
    },
    "languageAccuracy": {
      "type": "object",
      "additionalProperties": false,
      "required": ["language", "answered", "correct", "accuracy"],
      "properties": {
        "language": {
          "enum": ["typescript", "python", "swift", "kotlin", "go", "rust"]
        },
        "answered": { "type": "integer", "minimum": 0 },
        "correct": { "type": "integer", "minimum": 0 },
        "accuracy": { "type": "number", "minimum": 0, "maximum": 1 }
      }
    },
    "recentSession": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "sessionId",
        "completedAt",
        "questionCount",
        "correctCount",
        "accuracy",
        "elapsedMs",
        "languages",
        "categories"
      ],
      "properties": {
        "sessionId": { "type": "string", "pattern": "^ses_[a-z0-9]{8,64}$" },
        "completedAt": { "type": "string", "format": "date-time" },
        "questionCount": { "enum": [5, 10] },
        "correctCount": { "type": "integer", "minimum": 0 },
        "accuracy": { "type": "number", "minimum": 0, "maximum": 1 },
        "elapsedMs": { "type": "integer", "minimum": 0 },
        "languages": {
          "type": "array",
          "items": {
            "enum": ["typescript", "python", "swift", "kotlin", "go", "rust"]
          }
        },
        "categories": {
          "type": "array",
          "items": { "enum": ["bug", "output", "systems", "architecture"] }
        }
      }
    }
  }
}
```

## CORS

The browser calls the API directly. For the configured frontend origin, respond to `OPTIONS` and the real methods with:

- `Access-Control-Allow-Origin`: the frontend origin (not `*` if you later add cookies; v1 sends no cookies, so `*` is acceptable)
- `Access-Control-Allow-Methods`: `GET, POST, OPTIONS`
- `Access-Control-Allow-Headers`: `Accept, Content-Type, X-StaySharp-Client, X-StaySharp-Timezone`

## Client behavior the server can rely on

The typed client is `src/api/`. `resolveApiMode` selects the mock when `VITE_USE_MOCK=true` or `VITE_API_BASE_URL` is unset. Otherwise it uses `fetch`.

The UI flow is:

1. `GET /api/stats` and `GET /api/daily` when the app opens, and `GET /api/daily` again after local midnight.
2. Start on Today opens the daily session from step 1. Practice calls `POST /api/sessions`.
3. `POST /api/sessions/:sessionId/answers` as each question is answered. The same body is retried if the network failed.
4. The URL holds the session id (`/session/:id`, `/recap/:id`). After a reload, the client calls `GET /api/sessions/:sessionId` and continues at the first unanswered question.
5. The recap is rendered from the recorded answers. There is no complete-session endpoint.
6. `GET /api/stats` again when the user leaves a session.

The time on the recap is the sum of `timeSpentMs`, so it matches `recentSessions[].elapsedMs` for a finished session.

## Reference behavior

`createMockApi` in `src/api/mock.ts` implements grading, validation, retries, the daily set, and stat rules in process. It stores state in `localStorage` (`staysharp.mock.v1`), including an optional `liveSessions` array so sessions survive a reload (older blobs omit it and still load) and does not check the client headers, because there is only one browser. The HTTP service must still enforce the headers and the client partition. `npm run check` exercises the mock against this contract.

The mock may store an optional `reviewQueue` array on that same object. Older blobs omit it and still load: streaks, answers, and sessions are left as they were. A miss enqueues the question at `1d` (due in 24 hours). A correct answer on a queued question advances `1d` → `3d` → `7d`, then removes it. A later miss resets that item to `1d`. A correct answer on a question that is not queued does not enqueue it. When a session is built, due queue items that match the filters come first, then questions whose language × category cell is under 55% over the last 30 days, then the rest at random. `GET /api/stats` from the mock may include optional `mastery`: 24 cells, category-major then canonical language order, `accuracy: null` when unanswered. That field is not required of an HTTP service.
