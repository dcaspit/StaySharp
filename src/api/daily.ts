import type { QuestionKind } from './types.ts'

/**
 * Day #1 of the daily set. The day number on Today and in the share line counts
 * from here. OWNER TO CONFIRM: this is a placeholder launch date.
 */
export const DAILY_EPOCH = '2026-12-12'

/** Questions in every daily set. */
export const DAILY_SIZE = 5

/** Changing this reshuffles every future and past set. Leave it alone once launched. */
const DAILY_SALT = 'morningdiff-daily-v1'

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/

function utcMidnight(day: string): number {
  const match = DAY_RE.exec(day)
  if (!match) throw new Error(`Invalid calendar day: ${day}`)
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

/** Civil days from `DAILY_EPOCH` to `day`. Day #1 is the epoch. Earlier dates give 0 or less. */
export function dailyNumber(day: string): number {
  return Math.round((utcMidnight(day) - utcMidnight(DAILY_EPOCH)) / 86_400_000) + 1
}

function hash(text: string): number {
  // FNV-1a, 32-bit.
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 0x01000193)
  }
  return value >>> 0
}

/** mulberry32. Same sequence in every browser and in Node. */
function random(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

function shuffled<T>(items: readonly T[], next: () => number): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(next() * (index + 1))
    const current = copy[index] as T
    copy[index] = copy[swap] as T
    copy[swap] = current
  }
  return copy
}

export interface DailyCandidate {
  id: string
  kind?: QuestionKind
}

/**
 * One pass through the bank for cycle `cycle`. Each format is shuffled on its own,
 * then the formats are interleaved in proportion (smooth weighted round robin), so
 * every window of five carries a mix rather than five of the most common format.
 */
function cycleOrder<T extends DailyCandidate>(bank: readonly T[], cycle: number): T[] {
  const next = random(hash(`${DAILY_SALT}:${cycle}`))
  const groups = new Map<QuestionKind, T[]>()
  for (const question of [...bank].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    const kind = question.kind ?? 'mcq'
    groups.set(kind, [...(groups.get(kind) ?? []), question])
  }
  const queues = shuffled([...groups.entries()], next).map(([kind, items]) => ({
    kind,
    items: shuffled(items, next),
    weight: items.length,
    credit: 0,
  }))
  const out: T[] = []
  while (out.length < bank.length) {
    const live = queues.filter((queue) => queue.items.length > 0)
    const total = live.reduce((sum, queue) => sum + queue.weight, 0)
    for (const queue of live) queue.credit += queue.weight
    const pick = live.reduce((best, queue) => (queue.credit > best.credit ? queue : best))
    pick.credit -= total
    const item = pick.items.shift()
    if (item) out.push(item)
  }
  return out
}

/**
 * The daily set for a civil day (`YYYY-MM-DD`). Depends only on the date and the bank,
 * so everyone on the same date gets the same questions.
 *
 * Days are grouped into cycles of `floor(bank / 5)` days. Inside a cycle no question
 * repeats; each new cycle reshuffles. With 30 questions a cycle is 6 days.
 */
export function dailyQuestions<T extends DailyCandidate>(bank: readonly T[], day: string): T[] {
  const perCycle = Math.floor(bank.length / DAILY_SIZE)
  if (perCycle < 1) throw new Error(`The daily set needs at least ${DAILY_SIZE} questions.`)
  const index = dailyNumber(day) - 1
  const cycle = Math.floor(index / perCycle)
  const slot = index - cycle * perCycle
  return cycleOrder(bank, cycle).slice(slot * DAILY_SIZE, slot * DAILY_SIZE + DAILY_SIZE)
}

/** Milliseconds until the next local midnight in `timeZone`, from `now`. */
export function msUntilNextDay(now: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(now)
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  const elapsed = (read('hour') * 3600 + read('minute') * 60 + read('second')) * 1000 + now.getMilliseconds()
  return Math.max(1000, 86_400_000 - elapsed)
}
