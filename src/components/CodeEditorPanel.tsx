import { useState } from 'react'
import { runCodingQuest, type CodeRunSummary } from '../engine/codeRunner.ts'
import type { CodingPayload } from '../types/rpg.ts'

export function CodeEditorPanel({
  coding,
  code,
  onChangeCode,
  onRunResult,
  onUseHint,
  solved,
  runButtonLabel = 'Run & Attack',
}: {
  coding: CodingPayload
  code: string
  onChangeCode: (next: string) => void
  onRunResult: (summary: CodeRunSummary) => void
  onUseHint?: () => void
  solved: boolean
  runButtonLabel?: string
}) {
  const [summary, setSummary] = useState<CodeRunSummary | null>(null)
  const [showHint, setShowHint] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)

  const lineCount = Math.max(10, code.split('\n').length)

  function handleRun() {
    const result = runCodingQuest(code, coding.functionName, coding.testCases)
    setSummary(result)
    if (!result.passedAll) {
      setFailedAttempts((c) => c + 1)
    }
    onRunResult(result)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      handleRun()
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      const el = e.currentTarget
      const start = el.selectionStart
      const end = el.selectionEnd
      const next = `${code.slice(0, start)}  ${code.slice(end)}`
      onChangeCode(next)
      requestAnimationFrame(() => {
        el.selectionStart = start + 2
        el.selectionEnd = start + 2
      })
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Editor */}
      <div className="lg:col-span-7 flex flex-col rounded-xl overflow-hidden border-[2.5px] border-[#0e1625] bg-[#161926] shadow-lg">
        {/* Editor Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#0f1320] border-b border-slate-700/70">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span className="font-code text-xs text-sky-200 ml-1">{coding.filename}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!showHint) onUseHint?.()
                setShowHint((v) => !v)
              }}
              className="text-xs font-semibold px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30 cursor-pointer"
            >
              {showHint ? 'Hide Hint' : '💡 Hint'}
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeCode(coding.starterCode)
                setSummary(null)
              }}
              className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-700/70 text-slate-200 hover:bg-slate-600 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Hint Strip */}
        {showHint && (
          <div className="px-3.5 py-2.5 bg-amber-950/60 border-b border-amber-500/30 text-amber-100 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              <strong className="text-amber-300">Scroll Hint:</strong> {coding.hint}
            </span>
            {failedAttempts >= 1 && !solved && (
              <button
                type="button"
                onClick={() => onChangeCode(coding.solutionCode)}
                className="shrink-0 text-xs font-bold px-2.5 py-1 rounded bg-amber-400 text-[#2b1a0e] hover:bg-amber-300 cursor-pointer"
              >
                Load Solution
              </button>
            )}
          </div>
        )}

        {/* Code Textarea with Line Numbers */}
        <div className="flex flex-1 min-h-[260px] max-h-[420px] overflow-auto">
          <div
            aria-hidden="true"
            className="select-none py-3 px-2.5 text-right font-code text-xs leading-[1.65] text-slate-500 border-r border-slate-700/50 bg-[#121521]"
          >
            {Array.from({ length: lineCount }).map((_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>
          <textarea
            data-testid="code-editor"
            aria-label={`Code editor for ${coding.filename}`}
            value={code}
            onChange={(e) => onChangeCode(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            rows={lineCount}
            className="flex-1 w-full resize-none bg-transparent text-slate-100 font-code text-[0.84rem] leading-[1.65] p-3 focus:outline-none"
          />
        </div>

        {/* Bottom Run Bar */}
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#0f1320] border-t border-slate-700/70">
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-code">Ctrl/⌘ + Enter</kbd> to strike!
          </span>
          <button
            type="button"
            data-testid="run-code-btn"
            onClick={handleRun}
            className="rpg-btn ml-auto px-4 py-2 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-display font-bold text-sm cursor-pointer"
          >
            ⚔️ {runButtonLabel}
          </button>
        </div>
      </div>

      {/* Right: Test Assertions & Combat Log */}
      <div className="lg:col-span-5 flex flex-col gap-3">
        <div className="rounded-xl bg-white/90 border-2 border-[#3c2718]/35 p-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-pixel text-[10px] uppercase text-[#5a3e28]">
              Spell Assertions ({summary ? `${summary.passedCount}/${summary.totalCount}` : `0/${coding.testCases.length}`})
            </span>
            {summary && (
              <span
                className={`font-pixel text-[10px] px-2 py-0.5 rounded ${
                  summary.passedAll
                    ? 'bg-emerald-500 text-white'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {summary.passedAll ? 'ALL HIT!' : 'NEEDS FIX'}
              </span>
            )}
          </div>

          {summary?.compileError && (
            <div
              data-testid="compile-error"
              className="mb-2.5 p-2.5 rounded-lg bg-rose-100 border border-rose-500 text-rose-950 font-code text-xs"
            >
              {summary.compileError}
            </div>
          )}

          <div className="space-y-2">
            {coding.testCases.map((tc, index) => {
              const result = summary?.results[index]
              const status = !result ? 'pending' : result.passed ? 'pass' : 'fail'

              return (
                <div
                  key={tc.name}
                  className={`p-2.5 rounded-lg border text-xs transition-colors ${
                    status === 'pass'
                      ? 'bg-emerald-50 border-emerald-500/60 text-emerald-950'
                      : status === 'fail'
                        ? 'bg-rose-50 border-rose-500/60 text-rose-950'
                        : 'bg-stone-50 border-stone-300 text-stone-800'
                  }`}
                >
                  <div className="flex items-start gap-2 font-bold">
                    <span className="shrink-0">
                      {status === 'pass' ? '✅' : status === 'fail' ? '❌' : '⬜'}
                    </span>
                    <span>{tc.name}</span>
                  </div>
                  <div className="mt-1 pl-5 font-code text-[11px] text-slate-600 break-all">
                    <div>In: {tc.inputDisplay}</div>
                    <div>Exp: {tc.expectedDisplay}</div>
                    {result && !result.passed && result.actualDisplay && (
                      <div className="text-rose-700 font-semibold">
                        Got: {result.actualDisplay}
                      </div>
                    )}
                    {result?.error && (
                      <div className="text-rose-700 font-semibold">
                        Err: {result.error}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
