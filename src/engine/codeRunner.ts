import type { CodingTestCase, CodingTestResult } from '../types/rpg.ts'

export interface CodeRunSummary {
  passedAll: boolean
  passedCount: number
  totalCount: number
  results: CodingTestResult[]
  compileError: string | null
}

/**
 * Lightweight, safe preprocessing so learners can write clean JS or basic TypeScript
 * (export keywords, simple type/interface declarations, basic parameter/return annotations)
 * without pulling a heavy compiler into the browser bundle.
 */
export function prepareUserCode(source: string): string {
  let code = source

  // Strip `export default ` and `export ` prefixes
  code = code.replace(/^\s*export\s+default\s+/gm, '')
  code = code.replace(/^\s*export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b)/gm, '')

  // Strip standalone single-line `type Foo = ...` statements
  code = code.replace(/^\s*(?:export\s+)?type\s+[A-Za-z_$][\w$]*\s*=\s*[^;\n]+;?\s*$/gm, '')

  // Strip simple `interface Foo { ... }` blocks (non-nested)
  code = code.replace(/^\s*(?:export\s+)?interface\s+[A-Za-z_$][\w$]*\s*\{[^{}]*\}\s*$/gm, '')

  // Strip simple return type annotations on function declarations: `function foo(...): ReturnType {`
  code = code.replace(
    /(\bfunction\s+[A-Za-z_$][\w$]*\s*\([^)]*\))\s*:\s*[A-Za-z_$][\w$<>[\]\s|&?.,{}]*(\s*\{)/g,
    '$1$2',
  )

  // Strip simple parameter type annotations inside function parameter lists: `(a: string, b?: number)`
  code = code.replace(
    /(\bfunction\s+[A-Za-z_$][\w$]*\s*\()([^)]*)(\))/g,
    (_full, open: string, params: string, close: string) => {
      const cleanedParams = params
        .split(',')
        .map((param) => {
          // Preserve default values while stripping `: Type` before `=` or end
          const eqIdx = param.indexOf('=')
          if (eqIdx !== -1) {
            const left = param.slice(0, eqIdx).replace(/\??\s*:\s*[^=]+$/, '')
            return `${left}${param.slice(eqIdx)}`
          }
          return param.replace(/\??\s*:\s*.+$/, '')
        })
        .join(',')
      return `${open}${cleanedParams}${close}`
    },
  )

  return code
}

const BLOCKED_PATTERNS: { pattern: RegExp; reason: string }[] = [
  { pattern: /\b(window|document|localStorage|sessionStorage|fetch|XMLHttpRequest)\b/, reason: 'Browser globals are disabled inside the Quest Sandbox.' },
  { pattern: /\b(eval|importScripts)\b/, reason: 'Dynamic eval is disabled inside the Quest Sandbox.' },
]

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
}

export function runCodingQuest(
  userCode: string,
  functionName: string,
  testCases: CodingTestCase[],
): CodeRunSummary {
  const codeWithoutComments = stripComments(userCode)
  for (const check of BLOCKED_PATTERNS) {
    if (check.pattern.test(codeWithoutComments)) {
      return {
        passedAll: false,
        passedCount: 0,
        totalCount: testCases.length,
        results: [],
        compileError: check.reason,
      }
    }
  }

  const prepared = prepareUserCode(userCode)
  let targetFn: unknown

  try {
    const factory = new Function(
      'window',
      'document',
      'globalThis',
      'fetch',
      'localStorage',
      'sessionStorage',
      'XMLHttpRequest',
      `'use strict';\n${prepared}\nreturn typeof ${functionName} === 'function' ? ${functionName} : undefined;`,
    )
    targetFn = factory(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return {
      passedAll: false,
      passedCount: 0,
      totalCount: testCases.length,
      results: [],
      compileError: `Syntax / Load Error: ${message}`,
    }
  }

  if (typeof targetFn !== 'function') {
    return {
      passedAll: false,
      passedCount: 0,
      totalCount: testCases.length,
      results: [],
      compileError: `Expected a function named \`${functionName}\`. Make sure you didn't rename or delete it.`,
    }
  }

  const fn = targetFn as (...args: unknown[]) => unknown
  const results: CodingTestResult[] = testCases.map((tc) => {
    try {
      const outcome = tc.run(fn)
      return {
        name: tc.name,
        passed: outcome.passed,
        inputDisplay: tc.inputDisplay,
        expectedDisplay: tc.expectedDisplay,
        actualDisplay: outcome.actualDisplay,
        error: outcome.error,
      }
    } catch (err) {
      return {
        name: tc.name,
        passed: false,
        inputDisplay: tc.inputDisplay,
        expectedDisplay: tc.expectedDisplay,
        error: err instanceof Error ? err.message : String(err),
      }
    }
  })

  const passedCount = results.filter((r) => r.passed).length
  return {
    passedAll: passedCount === testCases.length && testCases.length > 0,
    passedCount,
    totalCount: testCases.length,
    results,
    compileError: null,
  }
}

export function formatValue(value: unknown): string {
  try {
    if (value === undefined) return 'undefined'
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== typeof b || a === null || b === null) return false
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    return a.every((item, index) => deepEqual(item, b[index]))
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a as Record<string, unknown>)
    const keysB = Object.keys(b as Record<string, unknown>)
    if (keysA.length !== keysB.length) return false
    return keysA.every((key) =>
      Object.prototype.hasOwnProperty.call(b, key) &&
      deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    )
  }
  return false
}
