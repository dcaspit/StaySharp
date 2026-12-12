import { useState } from 'react'
import type { Category, Language, StatsResponse } from '../api/types.ts'
import { analyzeStreak, browserTimeZone, calendarDay } from '../api/stats.ts'
import { Banner } from '../components/Banner.tsx'
import { MasteryMap } from '../components/MasteryMap.tsx'
import { formatPercent, formatWhen } from '../lib/format.ts'
import { CATEGORY_SHORT, LANGUAGE_LABEL } from '../lib/labels.ts'

export function StreakScreen({
  stats,
  statsError,
  busy,
  onStart,
  onPractice,
  onRetry,
}: {
  stats: StatsResponse | null
  statsError: string | null
  busy: boolean
  onStart: () => void
  onPractice: (language: Language, category: Category) => void
  onRetry: () => Promise<void>
}) {
  const [retrying, setRetrying] = useState(false)

  async function retry() {
    setRetrying(true)
    try {
      await onRetry()
    } finally {
      setRetrying(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-5 py-10 sm:px-8 sm:py-14">
      {statsError ? (
        <div className="flex flex-col items-start gap-3">
          <Banner message={`Your record could not be loaded. ${statsError}`} />
          <button type="button" className="btn btn-secondary" disabled={retrying} onClick={() => void retry()}>
            {retrying ? 'Trying again…' : 'Try again'}
          </button>
        </div>
      ) : null}
      {stats ? (
        <Record stats={stats} busy={busy} onStart={onStart} onPractice={onPractice} />
      ) : statsError ? null : (
        <p className="text-sm text-muted">Loading your record…</p>
      )}
    </div>
  )
}

function Record({
  stats,
  busy,
  onStart,
  onPractice,
}: {
  stats: StatsResponse
  busy: boolean
  onStart: () => void
  onPractice: (language: Language, category: Category) => void
}) {
  const zone = browserTimeZone()
  const [now] = useState(() => new Date())
  const today = calendarDay(now, zone)
  const analysis = analyzeStreak(
    stats.recentSessions.map((session) => session.completedAt),
    now,
    zone,
  )
  const practicedToday = stats.recentSessions.some(
    (session) => calendarDay(new Date(session.completedAt), zone) === today,
  )
  const finished = stats.recentSessions.length
  const answered = stats.totalAnswered
  const correct = stats.accuracyByCategory.reduce((sum, row) => sum + row.correct, 0)
  const accuracy = answered === 0 ? 0 : correct / answered
  const headline = headlineFor(stats.streak, finished, answered, practicedToday)
  const empty = finished === 0 && answered === 0

  return (
    <>
      <header>
        <p className="text-sm font-medium text-faint">Your record</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight font-medium tracking-tight text-balance text-ink sm:text-5xl">
          {headline.title}
        </h1>
        {headline.note ? <p className="mt-3 max-w-xl text-base leading-relaxed text-muted">{headline.note}</p> : null}
        <p className="mt-3 text-sm text-faint">
          {analysis.graceUsedThisWeek ? 'Grace day used this week' : '1 weekly grace day available'}
        </p>
      </header>

      <MasteryMap cells={stats.mastery} onPractice={onPractice} />

      {empty ? (
        <button type="button" className="btn btn-primary self-start" disabled={busy} onClick={onStart}>
          {busy ? 'Preparing your session…' : "Start today's session"}
        </button>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-4 border-y border-line py-5">
            <Stat label="day streak" value={String(stats.streak)} />
            <Stat label="answered" value={String(answered)} />
            <Stat label="accuracy" value={formatPercent(accuracy, answered)} />
          </dl>

          <section>
            <h2 className="text-sm font-medium text-ink">By category</h2>
            <ul className="mt-4 space-y-4">
              {stats.accuracyByCategory.map((row) => (
                <li key={row.category}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span>{CATEGORY_SHORT[row.category]}</span>
                    <span className="font-mono text-xs text-muted tabular-nums">
                      {formatPercent(row.accuracy, row.answered)}
                      <span className="text-faint">
                        {' '}
                        · {row.correct}/{row.answered}
                      </span>
                    </span>
                  </div>
                  <div className="meter mt-1.5" aria-hidden="true">
                    <span style={{ width: row.answered === 0 ? '0%' : `${Math.round(row.accuracy * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-sm font-medium text-ink">By language</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
              {stats.accuracyByLanguage.map((row) => (
                <li key={row.language} className="flex items-baseline justify-between gap-2 text-sm">
                  <span>{LANGUAGE_LABEL[row.language]}</span>
                  <span className="font-mono text-xs text-muted tabular-nums">
                    {formatPercent(row.accuracy, row.answered)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {finished > 0 ? (
            <section>
              <h2 className="text-sm font-medium text-ink">Recent</h2>
              <ul className="mt-2 divide-y divide-line">
                {stats.recentSessions.map((session) => (
                  <li key={session.sessionId} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
                    <span className="text-muted">{formatWhen(session.completedAt)}</span>
                    <span className="font-mono text-xs text-ink tabular-nums">
                      {session.correctCount}/{session.questionCount}
                      <span className="text-faint"> · {formatPercent(session.accuracy, session.questionCount)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <p className="text-sm leading-relaxed text-faint">
              Finish every question in a session to mark a day on the streak.
            </p>
          )}
        </>
      )}
    </>
  )
}

function headlineFor(
  streak: number,
  finished: number,
  answered: number,
  practicedToday: boolean,
): { title: string; note?: string } {
  if (finished === 0 && answered === 0) {
    return { title: 'No sessions yet.', note: 'Your first one takes about five minutes.' }
  }
  if (streak === 0 && finished === 0) {
    return { title: 'No finished sessions yet.', note: 'A streak starts when every question in a session is answered.' }
  }
  if (streak === 0) {
    return { title: 'You missed a day.', note: 'Pick up where you left off.' }
  }
  if (streak === 1 && finished === 1 && practicedToday) {
    return { title: 'Day 1.', note: 'See you tomorrow.' }
  }
  return {
    title: `${streak}-day streak`,
    note: practicedToday ? undefined : "Today's session is ready when you are.",
  }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dd className="font-serif text-3xl font-medium tracking-tight text-ink tabular-nums">{value}</dd>
      <dt className="mt-1 text-xs text-faint">{label}</dt>
    </div>
  )
}
