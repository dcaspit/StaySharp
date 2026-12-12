import { useState } from 'react'
import { analyzeStreak, browserTimeZone, calendarDay } from '../api/stats.ts'
import type { Category, Language, StatsResponse } from '../api/types.ts'
import { Banner } from '../components/Banner.tsx'
import { MasteryMap } from '../components/MasteryMap.tsx'
import { calendarWeeks, DAY_STATE_LABEL } from '../lib/calendar.ts'
import { formatPercent, formatWhen } from '../lib/format.ts'

const WEEKS = 4
const DAY_NAMES = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export function ProgressScreen({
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
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-9 px-5 py-10 sm:px-8 sm:py-14">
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
  const completed = stats.recentSessions.map((session) => session.completedAt)
  const analysis = analyzeStreak(completed, now, zone)
  const today = calendarDay(now, zone)
  const practicedToday = completed.some((iso) => calendarDay(new Date(iso), zone) === today)
  const answered = stats.totalAnswered
  const correct = stats.accuracyByCategory.reduce((sum, row) => sum + row.correct, 0)
  const weeks = calendarWeeks(completed, now, zone, WEEKS)

  if (answered === 0 && completed.length === 0) {
    return (
      <header className="flex flex-col items-start gap-4">
        <p className="text-sm font-medium text-faint">Your progress</p>
        <h1 className="font-serif text-4xl leading-tight font-medium tracking-tight text-ink sm:text-5xl">Nothing here yet.</h1>
        <p className="max-w-xl text-base leading-relaxed text-muted">
          Finish today's five to start a streak. Your record stays in this browser.
        </p>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={onStart}>
          {busy ? 'Preparing…' : "Start today's five"}
        </button>
      </header>
    )
  }

  const title =
    stats.streak === 0 ? 'No streak right now.' : stats.streak === 1 ? '1-day streak' : `${stats.streak}-day streak`
  const note =
    stats.streak === 0
      ? 'Finish a session today to start one.'
      : practicedToday
        ? 'Today is counted.'
        : 'Finish a session today to keep it going.'

  return (
    <>
      <header>
        <p className="text-sm font-medium text-faint">Your progress</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight font-medium tracking-tight text-ink sm:text-5xl">{title}</h1>
        <p className="mt-3 text-base text-muted">
          {note} {analysis.graceUsedThisWeek ? "This week's grace day is used." : 'One missed day this week would be forgiven.'}
        </p>
      </header>

      <section aria-labelledby="calendar-heading" className="flex flex-col gap-3">
        <h2 id="calendar-heading" className="text-sm font-medium text-ink">
          Last {WEEKS} weeks
        </h2>
        <div className="calendar" role="table" aria-label={`Finished days over the last ${WEEKS} weeks`}>
          <div role="row" className="calendar-week">
            {DAY_NAMES.map((name, index) => (
              <span key={index} role="columnheader" className="calendar-head">
                {name}
              </span>
            ))}
          </div>
          {weeks.map((week) => (
            <div key={week[0]?.day} role="row" className="calendar-week">
              {week.map((item) => (
                <span
                  key={item.day}
                  role="cell"
                  className="calendar-day"
                  data-state={item.state}
                  aria-label={`${formatDay(item.day)}: ${DAY_STATE_LABEL[item.state]}`}
                  title={`${formatDay(item.day)}: ${DAY_STATE_LABEL[item.state]}`}
                >
                  {Number(item.day.slice(8))}
                </span>
              ))}
            </div>
          ))}
        </div>
        <p className="calendar-legend">
          <span>
            <i className="calendar-key" data-state="done" /> Finished
          </span>
          <span>
            <i className="calendar-key" data-state="grace" /> Grace day
          </span>
          <span>
            <i className="calendar-key" data-state="missed" /> Missed
          </span>
        </p>
      </section>

      <MasteryMap cells={stats.mastery} onPractice={onPractice} />

      <section aria-labelledby="recent-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="recent-heading" className="text-sm font-medium text-ink">
            Finished sessions
          </h2>
          <p className="font-mono text-xs text-faint tabular-nums">
            {answered} answered · {formatPercent(answered === 0 ? 0 : correct / answered, answered)} correct, all time
          </p>
        </div>
        {completed.length > 0 ? (
          <ul className="mt-2 divide-y divide-line">
            {stats.recentSessions.map((session) => (
              <li key={session.sessionId} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
                <span className="text-muted">{formatWhen(session.completedAt)}</span>
                <span className="font-mono text-xs text-ink tabular-nums">
                  {session.correctCount}/{session.questionCount}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-faint">Finish every question in a session to mark a day.</p>
        )}
      </section>
    </>
  )
}

function formatDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1)),
  )
}
