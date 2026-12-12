import type { Category, Language, MasteryCell } from '../api/types.ts'
import { CATEGORIES, LANGUAGES } from '../api/types.ts'
import { masteryBand } from '../api/stats.ts'
import { formatPercent } from '../lib/format.ts'
import { CATEGORY_LABEL, LANGUAGE_LABEL, LANGUAGE_SHORT } from '../lib/labels.ts'

/** Below this many answers a cell shows its count instead of a rating. One answer is not a trend. */
const MASTERY_MIN_SAMPLE = 3

function emptyCell(language: Language, category: Category): MasteryCell {
  return { language, category, answered: 0, correct: 0, accuracy: null }
}

export function MasteryMap({
  cells,
  onPractice,
}: {
  cells: readonly MasteryCell[] | undefined
  onPractice: (language: Language, category: Category) => void
}) {
  const rows = cells ?? []
  const cellFor = (language: Language, category: Category) =>
    rows.find((cell) => cell.language === language && cell.category === category) ?? emptyCell(language, category)

  return (
    <section className="mastery-card" aria-labelledby="mastery-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="mastery-heading" className="text-[17px] font-semibold text-ink">
          Mastery map
        </h2>
        <p className="font-mono text-xs text-faint">Accuracy · last 30 days</p>
      </div>
      <p className="mastery-scroll-hint">Scroll sideways for all six languages.</p>
      <div className="mastery-scroll">
        <table className="mastery-table">
          <caption className="sr-only">Accuracy by category and language over the last 30 days</caption>
          <thead>
            <tr>
              <td />
              {LANGUAGES.map((language) => (
                <th key={language} scope="col" className="mastery-col">
                  <abbr title={LANGUAGE_LABEL[language]}>{LANGUAGE_SHORT[language]}</abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((category) => (
              <tr key={category}>
                <th scope="row" className="mastery-row">
                  {CATEGORY_LABEL[category]}
                </th>
                {LANGUAGES.map((language) => {
                  const cell = cellFor(language, category)
                  const name = `${CATEGORY_LABEL[category]} in ${LANGUAGE_LABEL[language]}`
                  if (cell.answered === 0 || cell.accuracy === null) {
                    return (
                      <td key={language}>
                        <span className="mastery-cell is-empty" aria-label={`${name}: no answers`}>
                          —
                        </span>
                      </td>
                    )
                  }
                  const sparse = cell.answered < MASTERY_MIN_SAMPLE
                  const band = sparse ? 'sparse' : masteryBand(cell.accuracy)
                  const text = sparse ? `${cell.correct}/${cell.answered}` : formatPercent(cell.accuracy, cell.answered)
                  const detail = sparse
                    ? `${cell.correct} of ${cell.answered} correct, too few to rate`
                    : `${text}, ${band}`
                  return (
                    <td key={language}>
                      <button
                        type="button"
                        className={`mastery-cell is-${band}`}
                        aria-label={`${name}: ${detail}. Practice this.`}
                        onClick={() => onPractice(language, category)}
                      >
                        {text}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mastery-legend">
        <span>
          <i className="mastery-swatch is-weak" />
          Weak
        </span>
        <span>
          <i className="mastery-swatch is-building" />
          Building
        </span>
        <span>
          <i className="mastery-swatch is-solid" />
          Solid
        </span>
        <span>
          <i className="mastery-swatch is-strong" />
          Strong
        </span>
        <span>
          <i className="mastery-swatch is-sparse" />
          Under {MASTERY_MIN_SAMPLE} answers
        </span>
        <span className="mastery-note">Tap a cell to practice it. Weak cells come first in Practice.</span>
      </div>
    </section>
  )
}
