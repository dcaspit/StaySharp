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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <Brand detail={mode === 'mock' ? 'Mock bank' : 'Live API'} />
          <h1 className="mt-6 font-serif text-4xl tracking-tight text-balance sm:text-5xl">
            Five quiet minutes with code that fights back.
          </h1>
          <p className="mt-3 max-w-lg text-base leading-relaxed text-muted">
            Read a snippet, pick one of four answers, and see the lines that settle it. No account.
            A session is five or ten questions.
          </p>
        </div>
      </header>

      {error ? <Banner message={error} /> : null}
      {statsError ? <Banner message={statsError} /> : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="rounded-2xl border border-line bg-panel/80 p-4 sm:p-6">
          <h2 className="font-mono text-[11px] tracking-[0.18em] text-faint uppercase">Session</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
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
                  className={`rounded-xl border px-4 py-4 text-left ${
                    selected
                      ? 'border-lime bg-lime text-ink'
                      : 'border-line bg-raised text-paper hover:border-faint'
                  }`}
                >
                  <span className="block font-serif text-4xl leading-none">{length}</span>
                  <span className={`mt-2 block text-sm ${selected ? 'text-ink/70' : 'text-muted'}`}>
                    questions · about {length} min
                  </span>
                </button>
              )
            })}
          </div>

          <fieldset className="mt-6">
            <legend className="font-mono text-[11px] tracking-[0.18em] text-faint uppercase">
              Languages
              <span className="ml-2 tracking-normal text-muted normal-case">
                {languages.length === 0 ? 'All' : `${languages.length} selected`}
              </span>
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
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
                    className={`rounded-full border px-3 py-1.5 text-sm ${
                      selected
                        ? 'border-lime bg-lime text-ink'
                        : 'border-line bg-raised text-paper hover:border-faint'
                    }`}
                  >
                    {LANGUAGE_LABEL[language]}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="mt-6">
            <legend className="font-mono text-[11px] tracking-[0.18em] text-faint uppercase">
              Categories
              <span className="ml-2 tracking-normal text-muted normal-case">
                {categories.length === 0 ? 'All' : `${categories.length} selected`}
              </span>
            </legend>
            <div className="mt-3 grid gap-2">
              {CATEGORIES.map((category) => {
                const selected = categories.includes(category)
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      onEdit()
                      setCategories((current) => toggleItem(current, category))
                    }}
                    className={`rounded-xl border px-3 py-3 text-left text-sm ${
                      selected
                        ? 'border-lime bg-lime/15 text-paper'
                        : 'border-line bg-raised text-paper hover:border-faint'
                    }`}
                  >
                    {CATEGORY_LABEL[category]}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <p className="mt-4 text-sm leading-relaxed text-faint">
            Leave a group untouched to include all of it. A narrow filter can come up short of{' '}
            {count} questions.
          </p>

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
            className="mt-5 w-full rounded-xl bg-lime px-4 py-3 font-semibold text-ink disabled:opacity-60"
          >
            {busy ? 'Preparing the session…' : `Start ${count}-question session`}
          </button>
          <p className="mt-3 text-center text-xs text-faint">
            {mode === 'mock'
              ? 'Your streak and history stay in this browser.'
              : 'Requests carry this browser’s client id. There is no login.'}
          </p>
        </section>

        <section className="rounded-2xl border border-line bg-panel/80 p-4 sm:p-6">
          <h2 className="font-mono text-[11px] tracking-[0.18em] text-faint uppercase">Record</h2>
          {stats ? (
            <div className="mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-line bg-ink/40 px-4 py-4">
                  <p className="font-serif text-5xl leading-none text-lime">{stats.streak}</p>
                  <p className="mt-2 text-sm text-muted">day streak</p>
                </div>
                <div className="rounded-xl border border-line bg-ink/40 px-4 py-4">
                  <p className="font-serif text-5xl leading-none">{totalAnswered}</p>
                  <p className="mt-2 text-sm text-muted">
                    answered · {formatPercent(totalAnswered === 0 ? 0 : totalCorrect / totalAnswered, totalAnswered)}
                  </p>
                </div>
              </div>
              {stats.streak === 0 ? (
                <p className="mt-3 text-sm text-faint">
                  Finish every question in a session to mark today on the streak.
                </p>
              ) : null}

              <h3 className="mt-6 font-mono text-[11px] tracking-[0.18em] text-faint uppercase">
                Accuracy by category
              </h3>
              <ul className="mt-3 space-y-3">
                {stats.accuracyByCategory.map((row) => (
                  <li key={row.category}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span>{CATEGORY_SHORT[row.category]}</span>
                      <span className="font-mono text-muted">
                        {formatPercent(row.accuracy, row.answered)}
                        <span className="text-faint"> · {row.correct}/{row.answered}</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink">
                      <div
                        className="h-full bg-lime"
                        style={{ width: row.answered === 0 ? '0%' : `${Math.round(row.accuracy * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>

              {totalAnswered > 0 ? (
                <>
                  <h3 className="mt-6 font-mono text-[11px] tracking-[0.18em] text-faint uppercase">
                    By language
                  </h3>
                  <ul className="mt-3 grid grid-cols-2 gap-2">
                    {stats.accuracyByLanguage.map((row) => (
                      <li
                        key={row.language}
                        className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm"
                      >
                        <span>{LANGUAGE_LABEL[row.language]}</span>
                        <span className="font-mono text-muted">
                          {formatPercent(row.accuracy, row.answered)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              {stats.recentSessions.length > 0 ? (
                <>
                  <h3 className="mt-6 font-mono text-[11px] tracking-[0.18em] text-faint uppercase">
                    Recent sessions
                  </h3>
                  <ul className="mt-3 divide-y divide-line">
                    {stats.recentSessions.slice(0, 5).map((session) => (
                      <li key={session.sessionId} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                        <span className="text-muted">{formatWhen(session.completedAt)}</span>
                        <span className="font-mono">
                          {session.correctCount}/{session.questionCount}
                          <span className="text-faint"> · {formatPercent(session.accuracy, session.questionCount)}</span>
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
