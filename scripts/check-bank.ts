import assert from 'node:assert/strict'
import { BANK } from '../src/api/bank.ts'
import { CLIENT_ID_HEADER, CLIENT_ID_STORAGE_KEY, MOCK_STATE_STORAGE_KEY, TIMEZONE_HEADER } from '../src/api/constants.ts'
import { ApiError } from '../src/api/errors.ts'
import { getOrCreateClientId } from '../src/api/http.ts'
import { createMockApi } from '../src/api/mock.ts'
import { resolveApiMode } from '../src/api/mode.ts'
import { accuracyRatio, analyzeStreak, calendarDay, computeStreak, previousDay } from '../src/api/stats.ts'
import { memoryKv } from '../src/api/storage.ts'
import { isUuid, isValidTimeZone } from '../src/api/validate.ts'

const publicKeys = ['id', 'language', 'category', 'difficulty', 'prompt', 'code', 'options'].sort()

function assertError(error: unknown, status: number, code: string): ApiError {
  assert.ok(error instanceof ApiError, `expected ApiError, got ${String(error)}`)
  assert.equal(error.status, status)
  assert.equal(error.code, code)
  return error
}

assert.equal(BANK.length, 20)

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

const session = await api.createSession({ count: 5 })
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

console.log(`checked ${BANK.length} questions and the mock contract`)
