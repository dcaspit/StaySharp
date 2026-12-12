import type { Category, Language } from '../api/types.ts'
import { CATEGORIES, LANGUAGES } from '../api/types.ts'
import { CATEGORY_LABEL, LANGUAGE_LABEL } from '../lib/labels.ts'

const CATEGORY_COPY: Record<Category, string> = {
  bug: 'Off-by-one errors, empty inputs, nil and null, boundary conditions.',
  output: 'Work out what the code does before you run it.',
  systems: 'Races, ordering, allocations, and the cost of a choice.',
  architecture: 'Decide whether a design or change holds up.',
}

const STEPS = [
  {
    title: 'Pick your stack.',
    body: 'Choose 5 or 10 questions, and optionally filter by language or category.',
  },
  {
    title: 'Read real snippets.',
    body: 'Answer with keys 1–4 or a tap. No editor to set up, no boilerplate to type.',
    keys: true,
  },
  {
    title: 'See the exact line that matters.',
    body: 'Instant feedback marks the line that explains the answer in a clean code card, so you learn why, not just whether.',
  },
]

export function Landing({
  busy,
  onStart,
  onFilter,
}: {
  busy: boolean
  onStart: () => void
  onFilter: (filter: { languages?: Language[]; categories?: Category[] }) => void
}) {
  return (
    <div className="bg-canvas">
      <section id="overview" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-5 py-16 sm:px-8 sm:py-24">
          <p className="text-sm font-medium text-faint">Daily code reading for engineers</p>
          <h1 className="font-serif text-4xl leading-tight font-medium tracking-tight text-balance text-ink sm:text-5xl">
            Five minutes of sharp code reading, every morning.
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted">
            Short multiple-choice sessions on real snippets in TypeScript, Python, Swift, Kotlin, Go, and Rust. Read
            the code, pick an answer, and see the exact line that explains it.
          </p>
          <div>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={onStart}>
              {busy ? 'Preparing your session…' : "Start today's session"}
            </button>
            <p className="mt-3 text-sm text-faint">No account needed · 5 or 10 questions · Works in your browser</p>
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="font-serif text-3xl leading-snug font-medium tracking-tight text-balance text-ink sm:text-4xl">
            More code is written for you. More of your job is reading it.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">
            Coding agents can draft a function in seconds. Someone still has to decide whether it's right: whether the
            loop stops one short, whether the goroutine leaks, whether the change is safe to merge. That judgment comes
            from reading code carefully, and it gets better with practice. MorningDiff is a few minutes of that
            practice each day.
          </p>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="font-serif text-3xl leading-snug font-medium tracking-tight text-ink sm:text-4xl">
            How a 5-minute morning works
          </h2>
          <ol className="mt-8 divide-y divide-line border-y border-line">
            {STEPS.map((step, index) => (
              <li key={step.title} className="grid gap-3 py-5 sm:grid-cols-[4.5rem_1fr] sm:gap-6">
                <span className="font-mono text-sm text-faint">{index + 1}</span>
                <p className="text-base leading-relaxed text-ink">
                  <span className="font-medium">{step.title}</span>{' '}
                  {step.keys ? <KeyStep /> : <span className="text-muted">{step.body}</span>}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="font-serif text-3xl leading-snug font-medium tracking-tight text-ink sm:text-4xl">
            Four kinds of reading judgment
          </h2>
          <div className="mt-8 grid overflow-hidden rounded-xl border border-line sm:grid-cols-2">
            {CATEGORIES.map((category, index) => (
              <button
                key={category}
                type="button"
                onClick={() => onFilter({ categories: [category] })}
                className={`bg-surface px-5 py-5 text-left transition-colors hover:bg-fill ${
                  index === CATEGORIES.length - 1 ? '' : 'border-b border-line'
                } ${index >= 2 ? 'sm:border-b-0' : ''} ${index % 2 === 0 ? 'sm:border-r sm:border-line' : ''}`}
              >
                <span className="block text-base font-medium text-ink">{CATEGORY_LABEL[category]}</span>
                <span className="mt-1.5 block text-sm leading-relaxed text-muted">{CATEGORY_COPY[category]}</span>
              </button>
            ))}
          </div>
          <p className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-sm text-ink">
            {LANGUAGES.map((language, index) => (
              <span key={language} className="inline-flex items-center gap-2.5">
                {index > 0 ? (
                  <span aria-hidden="true" className="text-faint">
                    ·
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => onFilter({ languages: [language] })}
                  className="rounded-sm hover:text-accent"
                >
                  {LANGUAGE_LABEL[language]}
                </button>
              </span>
            ))}
          </p>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="font-serif text-3xl leading-snug font-medium tracking-tight text-balance text-ink sm:text-4xl">
            Free every day. Pro if you want more.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
            Most interview-prep platforms cost $159 or more a year. MorningDiff is free for a daily session, and Pro
            costs a fraction of that.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <article className="flex flex-col rounded-2xl border border-line bg-surface p-6">
              <h3 className="text-sm font-medium text-faint">Free</h3>
              <p className="mt-3 font-serif text-4xl font-medium tracking-tight text-ink">$0</p>
              <dl className="mt-6 flex flex-1 flex-col gap-3 text-sm leading-relaxed">
                <PriceRow label="Daily session" value="One 5-question session a day" />
                <PriceRow label="Account" value="None needed" />
                <PriceRow label="Stats" value="Streak and accuracy, stored in your browser" />
                <PriceRow label="Streak" value="One missed day a week is forgiven" />
              </dl>
              <button type="button" className="btn btn-primary mt-6 w-full" disabled={busy} onClick={onStart}>
                {busy ? 'Preparing your session…' : 'Start free'}
              </button>
            </article>
            <article className="flex flex-col rounded-2xl border border-line bg-fill/70 p-6 text-muted">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-medium text-faint">Pro</h3>
                <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-faint">
                  Coming soon
                </span>
              </div>
              <p className="mt-3 font-serif text-3xl leading-tight font-medium tracking-tight text-ink">
                $29–$39/yr or $4.99/mo
              </p>
              <p className="mt-1 text-xs text-faint">Final annual price to be set</p>
              <dl className="mt-6 flex flex-1 flex-col gap-3 text-sm leading-relaxed">
                <PriceRow label="Daily session" value="Unlimited sessions" />
                <PriceRow label="Account" value="Account for sync" />
                <PriceRow label="Stats" value="Synced across devices" />
                <PriceRow label="Archive" value="Full multi-language archive" />
                <PriceRow label="PR practice" value="PR-diff packs" />
              </dl>
              <button type="button" className="btn btn-secondary mt-6 w-full" disabled>
                Coming soon
              </button>
            </article>
          </div>
          <p className="mt-4 text-sm text-faint">Cancel anytime. The free daily session stays free.</p>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">FAQ</h2>
          <dl className="mt-8 divide-y divide-line border-y border-line">
            <Faq
              q="Why reading instead of writing?"
              a="Because reading is most of the work. You read far more code than you write, especially when reviewing changes or code an agent produced. MorningDiff practices that judgment directly: what the code does, where it breaks, and why."
            />
            <Faq
              q="Do I need an account?"
              a="No. Open the page and start a session. Your streak and accuracy are kept in your browser."
            />
            <Faq
              q="How is this different from LeetCode or DevStreak?"
              a="LeetCode is built around solving algorithm problems, usually to prepare for interviews. DevStreak is an iOS quiz and interview-prep app. MorningDiff runs in the browser with no login and focuses on reading and judging code across six languages, in short daily sessions."
            />
            <Faq
              q="What if I miss a day?"
              a="One missed day in a week is forgiven, so your streak carries on. Miss a second day that week and the streak starts again. Your accuracy and history stay either way."
            />
            <Faq
              q="Which languages are included?"
              a="TypeScript, Python, Swift, Kotlin, Go, and Rust. You can practice all six or filter to the ones you use."
            />
          </dl>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-start gap-4 px-5 py-16 sm:px-8 sm:py-24">
          <h2 className="font-serif text-3xl leading-snug font-medium tracking-tight text-balance text-ink sm:text-4xl">
            Today's session takes about five minutes.
          </h2>
          <p className="text-base leading-relaxed text-muted">
            Read five snippets, see what you caught, and come back tomorrow.
          </p>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={onStart}>
            {busy ? 'Preparing your session…' : "Start today's session"}
          </button>
          <p className="text-sm text-faint">No account needed.</p>
        </div>
        <footer className="border-t border-line px-5 py-6 text-sm text-faint sm:px-8">
          <p className="mx-auto w-full max-w-3xl">
            MorningDiff · Five minutes of sharp code reading, every morning.
          </p>
        </footer>
      </section>
    </div>
  )
}

function KeyStep() {
  return (
    <span className="text-muted">
      <span className="key-copy">
        Answer with keys{' '}
        <span className="inline-flex items-center gap-1 align-middle">
          <span className="kbd">1</span>
          <span className="kbd">2</span>
          <span className="kbd">3</span>
          <span className="kbd">4</span>
        </span>{' '}
        or a click.
      </span>
      <span className="touch-copy">Answer with a tap.</span> No editor to set up, no boilerplate to type.
    </span>
  )
}

function PriceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3">
      <dt className="text-faint">{label}</dt>
      <dd className="text-ink">{value}</dd>
    </div>
  )
}

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <div className="py-5">
      <dt className="font-medium text-ink">{q}</dt>
      <dd className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{a}</dd>
    </div>
  )
}
