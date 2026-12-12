import assert from 'node:assert/strict'
import { BANK } from '../src/api/bank.ts'
import { CLIENT_ID_HEADER, CLIENT_ID_STORAGE_KEY, MOCK_STATE_STORAGE_KEY, TIMEZONE_HEADER } from '../src/api/constants.ts'
import { ApiError } from '../src/api/errors.ts'
import { getOrCreateClientId } from '../src/api/http.ts'
import { DAILY_EPOCH, DAILY_SIZE, dailyNumber, dailyQuestions, msUntilNextDay } from '../src/api/daily.ts'
import { createMockApi } from '../src/api/mock.ts'
import { resolveApiMode } from '../src/api/mode.ts'
import { advanceInterval, applyReviewResult, readReviewQueue } from '../src/api/reviewQueue.ts'
import { accuracyRatio, analyzeStreak, calendarDay, computeStreak, masteryBand, masteryCells, previousDay } from '../src/api/stats.ts'
import { memoryKv } from '../src/api/storage.ts'
import { isUuid, isValidTimeZone } from '../src/api/validate.ts'

const publicKeys = ['id', 'language', 'category', 'difficulty', 'prompt', 'code', 'options'].sort()

function assertError(error: unknown, status: number, code: string): ApiError {
  assert.ok(error instanceof ApiError, `expected ApiError, got ${String(error)}`)
  assert.equal(error.status, status)
  assert.equal(error.code, code)
  return error
}

assert.equal(BANK.length, 30)
const tapBank = BANK.filter((question) => question.kind === 'tap-line')
const reviewBank = BANK.filter((question) => question.kind === 'review-diff')
assert.ok(tapBank.length >= 4)
assert.ok(reviewBank.length >= 4)
assert.ok(reviewBank.some((question) => question.correctOptionIndex === 0))
assert.ok(reviewBank.some((question) => question.correctOptionIndex !== 0))
for (const question of tapBank) {
  assert.ok(question.targetLines.length > 0)
  assert.equal(question.fix.replacement.includes('\n'), false)
  assert.ok(question.explanation.length > 20)
}
for (const question of reviewBank) {
  assert.ok(question.diffHeader.startsWith('@@'))
  assert.ok(question.diffLines.some((line) => line.op === 'add'))
  assert.ok(question.diffLines.some((line) => line.op === 'del'))
  assert.equal(question.options[0]?.startsWith('Approve'), true)
  assert.equal(question.code.split('\n').length, question.diffLines.length)
}

const zone = 'America/Los_Angeles'
const now = new Date('2026-12-11T18:00:00.000Z')
assert.equal(calendarDay(now, zone), '2026-12-11')
assert.equal(calendarDay(new Date('2026-12-11T07:30:00.000Z'), zone), '2026-12-10')
assert.equal(previousDay('2026-03-01'), '2026-02-28')
assert.equal(previousDay('2024-03-01'), '2024-02-29')
assert.equal(computeStreak([], now, zone), 0)
assert.equal(computeStreak(['2026-12-11T18:00:00.000Z'], now, zone), 1)
assert.equal(computeStreak(['2026-12-10T20:00:00.000Z'], now, zone), 1)
// Thursday is the one missed day; Friday (today) is not a miss yet, so the Wednesday session stays.
assert.equal(computeStreak(['2026-12-09T20:00:00.000Z'], now, zone), 1)
assert.equal(
  computeStreak(['2026-12-11T18:00:00.000Z', '2026-12-10T20:00:00.000Z'], now, zone),
  2,
)
// One missed day in the ISO week (Thursday) keeps Friday and Wednesday in the streak.
assert.equal(
  computeStreak(['2026-12-11T18:00:00.000Z', '2026-12-09T20:00:00.000Z'], now, zone),
  2,
)
const bridged = analyzeStreak(
  ['2026-12-11T18:00:00.000Z', '2026-12-09T20:00:00.000Z'],
  now,
  zone,
)
assert.equal(bridged.streak, 2)
assert.deepEqual(bridged.graceDays, ['2026-12-10'])
assert.equal(bridged.graceUsedThisWeek, true)
// Two missed days in the same ISO week end the walk. Friday still counts; Monday does not.
assert.equal(
  computeStreak(['2026-12-11T18:00:00.000Z', '2026-12-07T20:00:00.000Z'], now, zone),
  1,
)
// Tuesday only, now Friday: Wednesday and Thursday are two misses, so the streak resets.
assert.equal(computeStreak(['2026-12-08T20:00:00.000Z'], now, zone), 0)
// A forgiven Sunday belongs to the previous ISO week and does not spend this week's grace.
const monday = new Date('2026-12-14T18:00:00.000Z')
const priorWeek = analyzeStreak(['2026-12-12T20:00:00.000Z'], monday, zone)
assert.equal(priorWeek.streak, 1)
assert.equal(priorWeek.graceUsedThisWeek, false)
assert.deepEqual(priorWeek.graceDays, ['2026-12-13'])
assert.equal(accuracyRatio(0, 0), 0)
assert.equal(accuracyRatio(1, 3), 0.3333)
assert.equal(accuracyRatio(2, 3), 0.6667)

assert.equal(isUuid('550e8400-e29b-41d4-a716-446655440000'), true)
assert.equal(isUuid('not-a-uuid'), false)
assert.equal(isValidTimeZone('America/Los_Angeles'), true)
assert.equal(isValidTimeZone('Not/AZone'), false)
assert.equal(isValidTimeZone(''), false)

assert.equal(resolveApiMode({}), 'mock')
assert.equal(resolveApiMode({ VITE_USE_MOCK: 'true', VITE_API_BASE_URL: 'http://localhost:8080' }), 'mock')
assert.equal(resolveApiMode({ VITE_USE_MOCK: 'false' }), 'mock')
assert.equal(resolveApiMode({ VITE_USE_MOCK: 'false', VITE_API_BASE_URL: 'http://localhost:8080' }), 'http')
assert.equal(resolveApiMode({ VITE_API_BASE_URL: 'http://localhost:8080/' }), 'http')
assert.equal(resolveApiMode({ VITE_API_BASE_URL: '   ' }), 'mock')

const api = createMockApi(memoryKv())

await assert.rejects(
  () => api.createSession({ count: 3 as never }),
  (error: unknown) => {
    assertError(error, 400, 'VALIDATION_ERROR')
    return true
  },
)

await assert.rejects(
  () => api.createSession({ count: 5, languages: ['typescript', 'typescript'] }),
  (error: unknown) => {
    assertError(error, 400, 'VALIDATION_ERROR')
    return true
  },
)

await assert.rejects(
  () => api.createSession({ count: 5, extra: true } as never),
  (error: unknown) => {
    assertError(error, 400, 'VALIDATION_ERROR')
    return true
  },
)

const narrow = await api.createSession({ count: 5, categories: ['architecture'] }).then(
  () => null,
  (error: unknown) => error,
)
const narrowError = assertError(narrow, 422, 'NOT_ENOUGH_QUESTIONS')
assert.equal(narrowError.details?.available, 3)
assert.equal(narrowError.details?.requested, 5)

const none = await api.createSession({ count: 5, difficulty: 'easy' }).then(
  () => null,
  (error: unknown) => error,
)
assertError(none, 422, 'NOT_ENOUGH_QUESTIONS')

const session = await api.createSession({ count: 5, formats: ['mcq'] })
assert.match(session.sessionId, /^ses_[a-z0-9]{8,64}$/)
assert.equal(session.questions.length, 5)
for (const question of session.questions) {
  assert.deepEqual(Object.keys(question).sort(), publicKeys)
  assert.equal(question.options.length, 4)
  const source = BANK.find((item) => item.id === question.id)
  assert.ok(source)
  assert.equal(JSON.stringify(question).includes('"correctOptionIndex"'), false)
  assert.equal('explanation' in question, false)
  assert.equal('highlightLines' in question, false)
  assert.equal('optionExplanations' in question, false)
  assert.equal('fix' in question, false)
}

const first = session.questions[0]
assert.ok(first)
const source = BANK.find((item) => item.id === first.id)
assert.ok(source)

const wrongIndex = source.correctOptionIndex === 0 ? 1 : 0
const wrong = await api.submitAnswer(session.sessionId, {
  questionId: first.id,
  selectedOptionIndex: wrongIndex,
  timeSpentMs: 1200,
})
assert.equal(wrong.isCorrect, false)
assert.equal(wrong.correctOptionIndex, source.correctOptionIndex)
assert.ok(wrong.explanation.length > 0)
assert.deepEqual([...wrong.highlightLines], [...source.highlightLines])
assert.ok(source.optionExplanations)
assert.deepEqual(wrong.optionExplanations, source.optionExplanations)
assert.deepEqual(wrong.fix, source.fix)

const replay = await api.submitAnswer(session.sessionId, {
  questionId: first.id,
  selectedOptionIndex: wrongIndex,
  timeSpentMs: 9999,
})
assert.deepEqual(replay, wrong)

const conflict = await api.submitAnswer(session.sessionId, {
  questionId: first.id,
  selectedOptionIndex: source.correctOptionIndex,
  timeSpentMs: 10,
}).then(
  () => null,
  (error: unknown) => error,
)
assertError(conflict, 409, 'ALREADY_ANSWERED')

let partial = await api.getStats()
assert.equal(partial.totalAnswered, 1)
assert.equal(partial.streak, 0)
assert.equal(partial.recentSessions.length, 0)
assert.equal(partial.accuracyByCategory.length, 4)
assert.equal(partial.accuracyByLanguage.length, 6)

for (const question of session.questions.slice(1)) {
  const item = BANK.find((entry) => entry.id === question.id)
  assert.ok(item)
  const graded = await api.submitAnswer(session.sessionId, {
    questionId: question.id,
    selectedOptionIndex: item.correctOptionIndex,
    timeSpentMs: 500,
  })
  assert.equal(graded.isCorrect, true)
}

const done = await api.getStats()
assert.equal(done.totalAnswered, 5)
assert.equal(done.streak, 1)
assert.equal(done.recentSessions.length, 1)
assert.equal(done.recentSessions[0]?.correctCount, 4)
assert.equal(done.recentSessions[0]?.questionCount, 5)
assert.equal(done.recentSessions[0]?.elapsedMs, 1200 + 500 * 4)
assert.equal(done.recentSessions[0]?.accuracy, 0.8)

await assert.rejects(
  () => api.submitAnswer('ses_missing', { questionId: first.id, selectedOptionIndex: 0, timeSpentMs: 1 }),
  (error: unknown) => {
    assertError(error, 404, 'SESSION_NOT_FOUND')
    return true
  },
)

await assert.rejects(
  () =>
    api.submitAnswer(session.sessionId, {
      questionId: 'q_missing',
      selectedOptionIndex: 0,
      timeSpentMs: 1,
    }),
  (error: unknown) => {
    assertError(error, 404, 'QUESTION_NOT_FOUND')
    return true
  },
)

await assert.rejects(
  () =>
    api.submitAnswer(session.sessionId, {
      questionId: first.id,
      selectedOptionIndex: 1.5,
      timeSpentMs: 1,
    }),
  (error: unknown) => {
    assertError(error, 400, 'VALIDATION_ERROR')
    return true
  },
)

assert.equal(CLIENT_ID_HEADER, 'X-StaySharp-Client')
assert.equal(TIMEZONE_HEADER, 'X-StaySharp-Timezone')
assert.equal(CLIENT_ID_STORAGE_KEY, 'staysharp.clientId')
assert.equal(MOCK_STATE_STORAGE_KEY, 'staysharp.mock.v1')

const storedClientId = '550e8400-e29b-41d4-a716-446655440000'
const storedHistory = {
  version: 1,
  answers: [
    {
      questionId: 'q_legacy',
      sessionId: 'ses_legacy01',
      category: 'bug',
      language: 'typescript',
      isCorrect: true,
      answeredAt: '2026-12-11T18:00:00.000Z',
      timeSpentMs: 800,
    },
  ],
  sessions: [
    {
      sessionId: 'ses_legacy01',
      completedAt: '2026-12-11T18:00:00.000Z',
      questionCount: 5,
      correctCount: 4,
      elapsedMs: 3200,
      languages: ['typescript'],
      categories: ['bug'],
    },
  ],
}
const storedKv = memoryKv({
  'staysharp.clientId': storedClientId,
  'staysharp.mock.v1': JSON.stringify(storedHistory),
})
const stored = await createMockApi(storedKv).getStats()
assert.equal(stored.totalAnswered, 1)
assert.equal(stored.recentSessions[0]?.correctCount, 4)
assert.equal(storedKv.getItem('staysharp.mock.v1'), JSON.stringify(storedHistory))
assert.equal(getOrCreateClientId(storedKv), storedClientId)
assert.equal(storedKv.getItem('staysharp.clientId'), storedClientId)
assert.equal(stored.mastery?.length, 24)
const legacyCell = stored.mastery?.find((cell) => cell.language === 'typescript' && cell.category === 'bug')
assert.equal(legacyCell?.answered, 1)
assert.equal(legacyCell?.correct, 1)
assert.equal(legacyCell?.accuracy, 1)

const messyKv = memoryKv({
  'staysharp.mock.v1': JSON.stringify({ ...storedHistory, reviewQueue: 'not-an-array' }),
})
const messy = await createMockApi(messyKv).getStats()
assert.equal(messy.totalAnswered, 1)
assert.equal(messy.recentSessions[0]?.correctCount, 4)
assert.equal(messyKv.getItem('staysharp.mock.v1'), JSON.stringify({ ...storedHistory, reviewQueue: 'not-an-array' }))

const reviewedAt = new Date('2026-12-11T18:00:00.000Z')
const subject = { id: 'q_demo', language: 'go' as const, category: 'systems' as const }
let queue = applyReviewResult([], subject, false, reviewedAt)
assert.equal(queue.length, 1)
assert.equal(queue[0]?.interval, '1d')
assert.equal(Date.parse(queue[0]?.dueAt ?? ''), reviewedAt.getTime() + 86_400_000)
queue = applyReviewResult(queue, subject, true, reviewedAt)
assert.equal(queue[0]?.interval, '3d')
assert.equal(advanceInterval('1d'), '3d')
queue = applyReviewResult(queue, subject, true, reviewedAt)
assert.equal(queue[0]?.interval, '7d')
assert.equal(advanceInterval('3d'), '7d')
queue = applyReviewResult(queue, subject, true, reviewedAt)
assert.equal(queue.length, 0)
assert.equal(advanceInterval('7d'), null)
queue = applyReviewResult([], subject, false, reviewedAt)
queue = applyReviewResult(queue, subject, true, reviewedAt)
queue = applyReviewResult(queue, subject, false, reviewedAt)
assert.equal(queue[0]?.interval, '1d')
assert.equal(applyReviewResult([], subject, true, reviewedAt).length, 0)
assert.deepEqual(readReviewQueue(undefined), [])
assert.deepEqual(readReviewQueue([{ questionId: 'x' }]), [])

const mapNow = new Date('2026-12-11T18:00:00.000Z')
const cells = masteryCells(
  [
    {
      questionId: 'a',
      sessionId: 'ses_aaaaaaaa',
      category: 'bug',
      language: 'typescript',
      isCorrect: true,
      answeredAt: '2026-12-01T00:00:00.000Z',
      timeSpentMs: 1,
    },
    {
      questionId: 'b',
      sessionId: 'ses_aaaaaaaa',
      category: 'bug',
      language: 'typescript',
      isCorrect: false,
      answeredAt: '2026-12-02T00:00:00.000Z',
      timeSpentMs: 1,
    },
    {
      questionId: 'c',
      sessionId: 'ses_aaaaaaaa',
      category: 'systems',
      language: 'rust',
      isCorrect: false,
      answeredAt: '2026-11-01T00:00:00.000Z',
      timeSpentMs: 1,
    },
  ],
  mapNow,
)
assert.equal(cells.length, 24)
assert.equal(cells[0]?.category, 'bug')
assert.equal(cells[0]?.language, 'typescript')
const tsBug = cells.find((cell) => cell.language === 'typescript' && cell.category === 'bug')
assert.equal(tsBug?.answered, 2)
assert.equal(tsBug?.correct, 1)
assert.equal(tsBug?.accuracy, 0.5)
assert.equal(masteryBand(tsBug?.accuracy ?? null), 'weak')
const stale = cells.find((cell) => cell.language === 'rust' && cell.category === 'systems')
assert.equal(stale?.answered, 0)
assert.equal(stale?.accuracy, null)
assert.equal(masteryBand(null), 'empty')
assert.equal(masteryBand(0.54), 'weak')
assert.equal(masteryBand(0.55), 'building')
assert.equal(masteryBand(0.69), 'building')
assert.equal(masteryBand(0.7), 'solid')
assert.equal(masteryBand(0.84), 'solid')
assert.equal(masteryBand(0.85), 'strong')

const tapApi = createMockApi(memoryKv())
const tapSession = await tapApi.createSession({ count: 5, formats: ['tap-line'] })
assert.equal(tapSession.questions.length, 5)
for (const question of tapSession.questions) {
  assert.equal(question.kind, 'tap-line')
  assert.equal('targetLines' in question, false)
  assert.equal('fix' in question, false)
  assert.equal('options' in question, false)
  assert.equal('explanation' in question, false)
}
const firstTap = tapSession.questions[0]
assert.ok(firstTap)
const tapSource = BANK.find((item) => item.id === firstTap.id)
assert.ok(tapSource && tapSource.kind === 'tap-line')
const wrongLine = tapSource.targetLines.includes(1) ? 2 : 1
const tapGrade = await tapApi.submitAnswer(tapSession.sessionId, {
  questionId: firstTap.id,
  selectedLine: wrongLine,
  timeSpentMs: 40,
})
assert.equal(tapGrade.isCorrect, false)
assert.deepEqual(tapGrade.correctLines, [...tapSource.targetLines])
assert.equal(tapGrade.fix?.removeLine, tapSource.fix.removeLine)

const reviewApi = createMockApi(memoryKv())
const reviewSession = await reviewApi.createSession({ count: 5, formats: ['review-diff'] })
assert.equal(reviewSession.questions.length, 5)
for (const question of reviewSession.questions) {
  assert.equal(question.kind, 'review-diff')
  if (question.kind !== 'review-diff') continue
  assert.ok(question.diffLines.length > 0)
  assert.equal('optionExplanations' in question, false)
  assert.equal('correctOptionIndex' in question, false)
}
const tooFew = await reviewApi.createSession({ count: 10, formats: ['review-diff'] }).then(
  () => null,
  (error: unknown) => error,
)
const tooFewError = assertError(tooFew, 422, 'NOT_ENOUGH_QUESTIONS')
assert.equal(tooFewError.details?.available, reviewBank.length)

await assert.rejects(
  () => reviewApi.createSession({ count: 5, formats: ['mcq', 'mcq'] }),
  (error: unknown) => {
    assertError(error, 400, 'VALIDATION_ERROR')
    return true
  },
)

const dueKv = memoryKv({
  'staysharp.mock.v1': JSON.stringify({
    version: 1,
    answers: [],
    sessions: [],
    reviewQueue: [
      {
        questionId: 'q_ts_microtasks',
        interval: '7d',
        dueAt: '2020-01-01T00:00:00.000Z',
        language: 'typescript',
        category: 'output',
      },
    ],
  }),
})
const dueApi = createMockApi(dueKv)
const dueSession = await dueApi.createSession({ count: 5, formats: ['mcq'] })
assert.equal(
  dueSession.questions.some((question) => question.id === 'q_ts_microtasks'),
  true,
)
const filteredOut = await dueApi.createSession({ count: 5, formats: ['mcq'], categories: ['bug'] })
assert.equal(
  filteredOut.questions.some((question) => question.id === 'q_ts_microtasks'),
  false,
)
const dueSource = BANK.find((item) => item.id === 'q_ts_microtasks')
assert.ok(dueSource && dueSource.kind !== 'tap-line' && dueSource.kind !== 'review-diff')
await dueApi.submitAnswer(dueSession.sessionId, {
  questionId: 'q_ts_microtasks',
  selectedOptionIndex: dueSource.correctOptionIndex,
  timeSpentMs: 20,
})
const graduated = JSON.parse(dueKv.getItem('staysharp.mock.v1') ?? '{}') as {
  reviewQueue: unknown[]
  answers: unknown[]
  sessions: unknown[]
}
assert.deepEqual(graduated.reviewQueue, [])
assert.equal(graduated.answers.length, 1)
assert.deepEqual(graduated.sessions, [])

const resetKv = memoryKv({
  'staysharp.mock.v1': JSON.stringify({
    version: 1,
    answers: [
      {
        questionId: 'q_rs_push_borrow',
        sessionId: 'ses_weak0001',
        category: 'bug',
        language: 'rust',
        isCorrect: false,
        answeredAt: new Date().toISOString(),
        timeSpentMs: 10,
      },
    ],
    sessions: [],
    reviewQueue: [
      {
        questionId: 'q_py_mutable_default',
        interval: '3d',
        dueAt: '2020-01-01T00:00:00.000Z',
        language: 'python',
        category: 'bug',
      },
    ],
  }),
})
const resetApi = createMockApi(resetKv)
const weakSession = await resetApi.createSession({ count: 5, formats: ['mcq'] })
assert.equal(
  weakSession.questions.some((question) => question.id === 'q_rs_push_borrow'),
  true,
)
assert.equal(
  weakSession.questions.some((question) => question.id === 'q_py_mutable_default'),
  true,
)
const pySource = BANK.find((item) => item.id === 'q_py_mutable_default')
assert.ok(pySource && pySource.kind !== 'tap-line' && pySource.kind !== 'review-diff')
await resetApi.submitAnswer(weakSession.sessionId, {
  questionId: 'q_py_mutable_default',
  selectedOptionIndex: pySource.correctOptionIndex === 0 ? 1 : 0,
  timeSpentMs: 15,
})
const resetState = JSON.parse(resetKv.getItem('staysharp.mock.v1') ?? '{}') as {
  reviewQueue: { questionId: string; interval: string }[]
  answers: unknown[]
}
const resetEntry = resetState.reviewQueue.find((entry) => entry.questionId === 'q_py_mutable_default')
assert.equal(resetEntry?.interval, '1d')
assert.equal(resetState.answers.length, 2)

// Daily set: depends on the date alone, mixes formats, and does not repeat inside a cycle.
assert.equal(dailyNumber(DAILY_EPOCH), 1)
function addDays(day: string, count: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const utc = new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, (d ?? 1) + count))
  return utc.toISOString().slice(0, 10)
}
assert.equal(dailyNumber(addDays(DAILY_EPOCH, 11)), 12)
const firstDay = dailyQuestions(BANK, DAILY_EPOCH).map((question) => question.id)
assert.deepEqual(dailyQuestions([...BANK].reverse(), DAILY_EPOCH).map((question) => question.id), firstDay)
assert.equal(firstDay.length, DAILY_SIZE)
const perCycle = Math.floor(BANK.length / DAILY_SIZE)
for (let cycle = 0; cycle < 8; cycle += 1) {
  const seen = new Set<string>()
  for (let slot = 0; slot < perCycle; slot += 1) {
    const day = addDays(DAILY_EPOCH, cycle * perCycle + slot)
    const set = dailyQuestions(BANK, day)
    assert.equal(set.length, DAILY_SIZE)
    for (const question of set) {
      assert.equal(seen.has(question.id), false, `${question.id} repeats inside cycle ${cycle}`)
      seen.add(question.id)
    }
    const kinds = new Set(set.map((question) => question.kind ?? 'mcq'))
    assert.ok(kinds.size >= 2, `${day} is a single format`)
  }
}
// Any bank size of at least five works; the leftover questions rotate in on later cycles.
for (const size of [5, 7, 13, 31, 103]) {
  const fake = Array.from({ length: size }, (_, index) => ({
    id: `f${index}`,
    kind: index % 4 === 0 ? ('tap-line' as const) : index % 4 === 1 ? ('review-diff' as const) : undefined,
  }))
  const days = Math.floor(size / DAILY_SIZE)
  const seen = new Set<string>()
  for (let slot = 0; slot < days; slot += 1) {
    for (const item of dailyQuestions(fake, addDays(DAILY_EPOCH, slot))) {
      assert.equal(seen.has(item.id), false)
      seen.add(item.id)
    }
  }
}
assert.throws(() => dailyQuestions(BANK.slice(0, 4), DAILY_EPOCH))
const twoHoursBeforeMidnight = new Date('2026-12-11T06:00:00.000Z') // 22:00 in Los Angeles
assert.equal(msUntilNextDay(twoHoursBeforeMidnight, zone), 2 * 60 * 60 * 1000)

// The daily session is idempotent for the day, keeps no answer key, and survives a reload.
const dailyKv = memoryKv()
const dailyApi = createMockApi(dailyKv)
const daily = await dailyApi.getDaily()
assert.equal(daily.questions.length, DAILY_SIZE)
assert.ok(daily.daily && daily.daily.number === dailyNumber(daily.daily.date))
assert.deepEqual(daily.answers, [])
for (const question of daily.questions) {
  for (const key of ['correctOptionIndex', 'explanation', 'highlightLines', 'optionExplanations', 'fix', 'targetLines']) {
    assert.equal(key in question, false, `daily payload leaks ${key}`)
  }
}
assert.equal((await dailyApi.getDaily()).sessionId, daily.sessionId)
const dailyFirst = daily.questions[0]
assert.ok(dailyFirst)
const firstAnswer = await dailyApi.submitAnswer(daily.sessionId, {
  questionId: dailyFirst.id,
  ...(dailyFirst.kind === 'tap-line' ? { selectedLine: 1 } : { selectedOptionIndex: 0 }),
  timeSpentMs: 1200,
})
// A fresh mock over the same storage is a page reload.
const reloaded = createMockApi(dailyKv)
const resumed = await reloaded.getDaily()
assert.equal(resumed.sessionId, daily.sessionId)
assert.equal(resumed.answers.length, 1)
assert.equal(resumed.answers[0]?.questionId, dailyFirst.id)
assert.equal(resumed.answers[0]?.isCorrect, firstAnswer.isCorrect)
assert.deepEqual((await reloaded.getSession(daily.sessionId)).answers, resumed.answers)
for (const question of daily.questions.slice(1)) {
  await reloaded.submitAnswer(daily.sessionId, {
    questionId: question.id,
    ...(question.kind === 'tap-line' ? { selectedLine: 1 } : { selectedOptionIndex: 0 }),
    timeSpentMs: 1000,
  })
}
const afterDaily = await reloaded.getStats()
assert.equal(afterDaily.streak, 1)
assert.equal(afterDaily.recentSessions[0]?.sessionId, daily.sessionId)
assert.equal((await reloaded.getDaily()).answers.length, DAILY_SIZE)
// Practice sessions resume too.
const practice = await reloaded.createSession({ count: 5 })
assert.equal((await createMockApi(dailyKv).getSession(practice.sessionId)).questions.length, 5)
await assert.rejects(() => reloaded.getSession('ses_missing00'), (error: unknown) => {
  assertError(error, 404, 'SESSION_NOT_FOUND')
  return true
})
// A blob written before resumable sessions still loads, and a malformed liveSessions field is ignored.
const oldKv = memoryKv({
  'staysharp.mock.v1': JSON.stringify({ version: 1, answers: [], sessions: [], liveSessions: 'nope' }),
})
assert.equal((await createMockApi(oldKv).getDaily()).questions.length, DAILY_SIZE)

console.log(`checked ${BANK.length} questions, the daily set, and the mock contract`)
