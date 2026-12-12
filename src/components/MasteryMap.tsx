import type { Category, Language, MasteryCell } from '../api/types.ts'
import { CATEGORIES, LANGUAGES } from '../api/types.ts'
import { masteryBand } from '../api/stats.ts'
import { formatPercent } from '../lib/format.ts'

const COLUMNS: readonly Language[] = ['typescript', 'python', 'go', 'rust', 'swift', 'kotlin']

const COLUMN_LABEL: Record<Language, string> = {
  typescript: 'TS',
  python: 'Py',
  go: 'Go',
  rust: 'Rust',
  swift: 'Swift',
  kotlin: 'Kotlin',
}

const ROW_LABEL: Record<Category, string> = {
  bug: 'Bugs',
  output: 'Output',
  systems: 'Concurrency',
  architecture: 'Arch',
}

function emptyCells(): MasteryCell[] {
  return CATEGORIES.flatMap((category) =>
    LANGUAGES.map((language) => ({
      language,
      category,
      answered: 0,
      correct: 0,
      accuracy: null,
    })),
  )
}

export function MasteryMap({
  cells,
  onPractice,
}: {
  cells: readonly MasteryCell[] | undefined
  onPractice: (language: Language, category: Category) => void
}) {
  const rows = cells && cells.length > 0 ? cells : emptyCells()

  function cellFor(language: Language, category: Category): MasteryCell {
    return (
      rows.find((cell) => cell.language === language && cell.category === category) ?? {
        language,
        category,
        answered: 0,
        correct: 0,
        accuracy: null,
      }
    )
  }

  return (
    <section className="mastery-card" aria-labelledby="mastery-heading">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="mastery-heading" className="text-[17px] font-semibold text-ink">
          Mastery map
        </h2>
        <p className="font-mono text-xs text-faint">Accuracy · last 30 days</p>
      </div>
      <div className="mastery-grid mt-4" role="grid" aria-label="Accuracy by category and language over the last 30 days">
        <div />
        {COLUMNS.map((language) => (
          <div key={language} role="columnheader" className="mastery-col">
            {COLUMN_LABEL[language]}
          </div>
        ))}
        {CATEGORIES.map((category) => (
          <div key={category} role="row" className="contents">
            <div role="rowheader" className="mastery-row">
              {ROW_LABEL[category]}
            </div>
            {COLUMNS.map((language) => {
              const cell = cellFor(language, category)
              const band = masteryBand(cell.accuracy)
              const label = `${ROW_LABEL[category]}, ${COLUMN_LABEL[language]}`
              if (cell.answered === 0 || cell.accuracy === null) {
                return (
                  <div key={language} role="gridcell" className="mastery-cell is-empty" aria-label={`${label}, no answers`}>
                    —
                  </div>
                )
              }
              return (
                <button
                  key={language}
                  type="button"
                  role="gridcell"
                  className={`mastery-cell is-${band}`}
                  aria-label={`${label}, ${formatPercent(cell.accuracy, cell.answered)}. Practice this cell.`}
                  onClick={() => onPractice(language, category)}
                >
                  {formatPercent(cell.accuracy, cell.answered)}
                </button>
              )
            })}
          </div>
        ))}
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
        <span className="mastery-note">Weak cells feed tomorrow's drill</span>
      </div>
    </section>
  )
}
