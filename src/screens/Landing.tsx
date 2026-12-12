import type { Category, Language } from '../api/types.ts'
import { CATEGORIES, LANGUAGES } from '../api/types.ts'
import { ProOffer } from '../components/ProOffer.tsx'
import { CATEGORY_LABEL, LANGUAGE_LABEL } from '../lib/labels.ts'
import { FREE_FEATURES } from '../lib/offer.ts'

const CATEGORY_COPY: Record<Category, string> = {
  bug: 'Off-by-one errors, empty inputs, nil and null, boundary conditions.',
  output: 'Work out what the code does before you run it.',
  systems: 'Races, ordering, allocations, and the cost of a choice.',
  architecture: 'Decide whether a design or change holds up.',
}

const STEPS = [
  {
    title: 'Open it each morning.',
    body: "Today's set is five questions, the same for everyone. A new one arrives at midnight.",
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
            Five questions a day on real snippets in TypeScript, Python, Swift, Kotlin, Go, and Rust. Read the code,
            pick an answer, tap the line, or review a diff, then see the exact line that explains it.
          </p>
          <div>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={onStart}>
              {busy ? 'Preparing your session…' : "Start today's session"}
            </button>
            <p className="mt-3 text-sm text-faint">No account needed · 5 questions a day · Works in your browser</p>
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
          <div className="mt-8 flex flex-col gap-4">
            <article className="rounded-2xl border border-line bg-surface p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-serif text-2xl font-medium tracking-tight text-ink">Free</h3>
                <p className="text-sm font-semibold text-ink">$0</p>
              </div>
              <ul className="mt-4 grid gap-2 text-sm leading-relaxed text-ink sm:grid-cols-2">
                {FREE_FEATURES.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <button type="button" className="btn btn-primary mt-5" disabled={busy} onClick={onStart}>
                {busy ? 'Preparing your session…' : "Start today's five"}
              </button>
            </article>
            <ProOffer placement="landing" heading="Pro" />
          </div>
          <p className="mt-4 text-sm text-faint">The daily five stay free.</p>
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

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <div className="py-5">
      <dt className="font-medium text-ink">{q}</dt>
      <dd className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{a}</dd>
    </div>
  )
}
