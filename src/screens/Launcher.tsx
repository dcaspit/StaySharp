import { useState } from 'react'
import type { Category, CreateSessionRequest, Language, SessionLength, StatsResponse } from '../api/types.ts'
import { CATEGORIES, LANGUAGES, SESSION_LENGTHS } from '../api/types.ts'
import { Banner } from '../components/Banner.tsx'
import { Brand } from '../components/Brand.tsx'
import { formatPercent, formatWhen } from '../lib/format.ts'
import { CATEGORY_LABEL, CATEGORY_SHORT, LANGUAGE_LABEL } from '../lib/labels.ts'

function toggleItem<T>(items: readonly T[], item: T): T[] {
  return items.includes(item) ? items.filter((entry) => entry !== item) : [...items, item]
}

export function Launcher({
  stats,
  statsError,
  mode,
  busy,
  error,
  onStart,
  onEdit,
}: {
  stats: StatsResponse | null
  statsError: string | null
  mode: 'mock' | 'http'
  busy: boolean
  error: string | null
  onStart: (request: CreateSessionRequest) => void
  onEdit: () => void
}) {
  const [count, setCount] = useState<SessionLength>(5)
  const [languages, setLanguages] = useState<Language[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  const totalCorrect = stats?.accuracyByCategory.reduce((sum, row) => sum + row.correct, 0) ?? 0
  const totalAnswered = stats?.totalAnswered ?? 0
  const accuracy = totalAnswered === 0 ? 0 : totalCorrect / totalAnswered

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <header className="max-w-xl">
        <Brand detail={mode === 'mock' ? 'On this device' : 'Live API'} />
        <h1 className="mt-8 text-3xl font-semibold tracking-tight text-balance text-ink sm:text-4xl">
          Practice reading code.
        </h1>
        <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted">
          Five or ten questions. Read the snippet, choose an answer, and see the lines that explain it.
        </p>
      </header>

      {error ? <Banner message={error} /> : null}
      {statsError ? <Banner message={statsError} /> : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(16rem,0.85fr)]">
        <section className="panel p-4 sm:p-6">
          <h2 className="eyebrow">Session length</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {SESSION_LENGTHS.map((length) => {
              const selected = count === length
              return (
                <button
                  key={length}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onEdit()
                    setCount(length)
                  }}
                  className="length-card"
                >
                  <span className="block text-[1.75rem] leading-none font-semibold tabular-nums">{length}</span>
                  <span className="length-note mt-2 block text-sm text-muted">questions</span>
                  <span className="length-note mt-0.5 block text-xs text-faint">about {length} minutes</span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onStart({
                count,
                ...(languages.length > 0 ? { languages } : {}),
                ...(categories.length > 0 ? { categories } : {}),
              })
            }
            className="btn btn-primary mt-4 w-full"
          >
            {busy ? 'Preparing the session…' : `Start ${count}-question session`}
          </button>
          <p className="mt-3 text-center text-xs leading-relaxed text-faint">
            {mode === 'mock'
              ? 'Your streak and history stay in this browser.'
              : 'Requests carry this browser’s client id. There is no login.'}
          </p>

          <div className="mt-6 border-t border-line pt-6">
            <h2 className="eyebrow">Filters</h2>
            <p className="mt-1 text-sm text-faint">Optional. Leave a group untouched to include all of it.</p>

            <fieldset className="mt-5">
              <legend className="flex items-baseline gap-2">
                <span className="text-sm font-medium text-ink">Languages</span>
                <span className="text-xs text-faint">
                  {languages.length === 0 ? 'All' : `${languages.length} selected`}
                </span>
              </legend>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {LANGUAGES.map((language) => {
                  const selected = languages.includes(language)
                  return (
                    <button
                      key={language}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        onEdit()
                        setLanguages((current) => toggleItem(current, language))
                      }}
                      className="pill"
                    >
                      {LANGUAGE_LABEL[language]}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <fieldset className="mt-5">
              <legend className="flex items-baseline gap-2">
                <span className="text-sm font-medium text-ink">Categories</span>
                <span className="text-xs text-faint">
                  {categories.length === 0 ? 'All' : `${categories.length} selected`}
                </span>
              </legend>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {CATEGORIES.map((category) => {
                  const selected = categories.includes(category)
                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={selected}
                      title={CATEGORY_LABEL[category]}
                      onClick={() => {
                        onEdit()
                        setCategories((current) => toggleItem(current, category))
                      }}
                      className="pill"
                    >
                      {CATEGORY_SHORT[category]}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <p className="mt-4 text-sm leading-relaxed text-faint">
              A narrow filter can come up short of {count} questions.
            </p>
          </div>
        </section>

        <section className="panel p-4 sm:p-6">
          <h2 className="eyebrow">Your record</h2>
          {stats ? (
            <div className="mt-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums">{stats.streak}</p>
                  <p className="mt-1 text-xs text-faint">day streak</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums">{totalAnswered}</p>
                  <p className="mt-1 text-xs text-faint">answered</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
                    {formatPercent(accuracy, totalAnswered)}
                  </p>
                  <p className="mt-1 text-xs text-faint">accuracy</p>
                </div>
              </div>
              {stats.streak === 0 ? (
                <p className="mt-3 text-sm leading-relaxed text-faint">
                  Finish every question in a session to mark today on the streak.
                </p>
              ) : null}

              <h3 className="mt-6 text-sm font-medium text-ink">By category</h3>
              <ul className="mt-3 space-y-3">
                {stats.accuracyByCategory.map((row) => (
                  <li key={row.category}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span>{CATEGORY_SHORT[row.category]}</span>
                      <span className="font-mono text-xs text-muted tabular-nums">
                        {formatPercent(row.accuracy, row.answered)}
                        <span className="text-faint"> · {row.correct}/{row.answered}</span>
                      </span>
                    </div>
                    <div className="meter mt-1.5" aria-hidden="true">
                      <span
                        style={{ width: row.answered === 0 ? '0%' : `${Math.round(row.accuracy * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>

              {totalAnswered > 0 ? (
                <>
                  <h3 className="mt-6 text-sm font-medium text-ink">By language</h3>
                  <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
                    {stats.accuracyByLanguage.map((row) => (
                      <li key={row.language} className="flex items-baseline gap-2 text-sm">
                        <span>{LANGUAGE_LABEL[row.language]}</span>
<span className="font-mono text-xs text-muted whitespace-nowrap tabular-nums">
                        {formatPercent(row.accuracy, row.answered)}
                      </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              {stats.recentSessions.length > 0 ? (
                <>
                  <h3 className="mt-6 text-sm font-medium text-ink">Recent</h3>
                  <ul className="mt-2 divide-y divide-line">
                    {stats.recentSessions.slice(0, 5).map((session) => (
                      <li
                        key={session.sessionId}
                        className="flex items-baseline justify-between gap-3 py-2 text-sm"
                      >
                        <span className="text-muted">{formatWhen(session.completedAt)}</span>
                        <span className="font-mono text-xs text-ink tabular-nums">
                          {session.correctCount}/{session.questionCount}
                          <span className="text-faint">
                            {' '}
                            · {formatPercent(session.accuracy, session.questionCount)}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">Loading your record…</p>
          )}
        </section>
      </div>
    </div>
  )
}
