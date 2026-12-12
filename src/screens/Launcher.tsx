import type { Category, Language, QuestionKind, SessionLength } from '../api/types.ts'
import { CATEGORIES, LANGUAGES, QUESTION_KINDS, SESSION_LENGTHS } from '../api/types.ts'
import { Banner } from '../components/Banner.tsx'
import { CATEGORY_LABEL, CATEGORY_SHORT, FORMAT_LABEL, LANGUAGE_LABEL } from '../lib/labels.ts'

function toggleItem<T>(items: readonly T[], item: T): T[] {
  return items.includes(item) ? items.filter((entry) => entry !== item) : [...items, item]
}

export function Launcher({
  count,
  languages,
  categories,
  formats,
  mode,
  busy,
  error,
  onCount,
  onLanguages,
  onCategories,
  onFormats,
  onStart,
  onEdit,
}: {
  count: SessionLength
  languages: Language[]
  categories: Category[]
  formats: QuestionKind[]
  mode: 'mock' | 'http'
  busy: boolean
  error: string | null
  onCount: (count: SessionLength) => void
  onLanguages: (languages: Language[]) => void
  onCategories: (categories: Category[]) => void
  onFormats: (formats: QuestionKind[]) => void
  onStart: () => void
  onEdit: () => void
}) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-14">
      <header>
        <h1 className="font-serif text-4xl leading-tight font-medium tracking-tight text-balance text-ink">
          Five minutes of sharp code reading, every morning.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          Read the snippet, choose an answer, tap the line, or review a diff. Sessions of 5 or 10 questions.
        </p>
      </header>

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
                  onCount(length)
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

        <div className="mt-6 border-t border-line pt-6">
          <h2 className="eyebrow">Filters</h2>
          <p className="mt-1 text-sm text-faint">Optional. Leave a group untouched to include all of it.</p>

          <fieldset className="mt-5">
            <legend className="flex items-baseline gap-2">
              <span className="text-sm font-medium text-ink">Languages</span>
              <span className="text-xs text-faint">{languages.length === 0 ? 'All' : `${languages.length} selected`}</span>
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
                      onLanguages(toggleItem(languages, language))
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
                      onCategories(toggleItem(categories, category))
                    }}
                    className="pill"
                  >
                    {CATEGORY_SHORT[category]}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="flex items-baseline gap-2">
              <span className="text-sm font-medium text-ink">Formats</span>
              <span className="text-xs text-faint">{formats.length === 0 ? 'All' : `${formats.length} selected`}</span>
            </legend>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {QUESTION_KINDS.map((format) => {
                const selected = formats.includes(format)
                return (
                  <button
                    key={format}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      onEdit()
                      onFormats(toggleItem(formats, format))
                    }}
                    className="pill"
                  >
                    {FORMAT_LABEL[format]}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <p className="mt-4 text-sm leading-relaxed text-faint">
            If fewer than {count} questions match, you'll be asked to widen a filter.
          </p>
        </div>

        <div className="mt-6 border-t border-line pt-6">
          {error ? (
            <div className="mb-4">
              <Banner message={error} />
            </div>
          ) : null}
          <button type="button" disabled={busy} onClick={onStart} className="btn btn-primary w-full">
            {busy ? 'Preparing your session…' : `Start ${count}-question session`}
          </button>
          <p className="mt-3 text-center text-xs leading-relaxed text-faint">
            No login. Your streak and history stay in this browser.
            {mode === 'http' ? ' Requests carry this browser’s client id.' : ''}
          </p>
        </div>
      </section>
    </div>
  )
}
