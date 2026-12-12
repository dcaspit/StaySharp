/**
 * Wire types for the MorningDiff API.
 * Keep this file in sync with API_CONTRACT.md.
 */

export const LANGUAGES = ['typescript', 'python', 'swift', 'kotlin', 'go', 'rust'] as const
export type Language = (typeof LANGUAGES)[number]

export const CATEGORIES = ['bug', 'output', 'systems', 'architecture'] as const
export type Category = (typeof CATEGORIES)[number]

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export const SESSION_LENGTHS = [5, 10] as const
export type SessionLength = (typeof SESSION_LENGTHS)[number]

/** Omitted `kind` means `mcq`, so existing v1 payloads stay valid. */
export const QUESTION_KINDS = ['mcq', 'tap-line', 'review-diff'] as const
export type QuestionKind = (typeof QUESTION_KINDS)[number]

export function questionKind(question: { kind?: QuestionKind }): QuestionKind {
  return question.kind ?? 'mcq'
}

/** One row of a review hunk. `text` does not include the `+` / `-` marker. */
export interface DiffLine {
  op: 'context' | 'add' | 'del'
  text: string
}

interface QuestionBase {
  id: string
  language: Language
  category: Category
  difficulty: Difficulty
  prompt: string
  code: string
}

/** Multiple choice. `kind` is omitted on the wire so v1 clients see the old shape. */
export interface McqQuestionPublic extends QuestionBase {
  kind?: 'mcq'
  /** Exactly four choices. Index 0 is A and index 3 is D. */
  options: [string, string, string, string]
}

/** The reader taps one source line. The accepted lines are not on this payload. */
export interface TapLineQuestionPublic extends QuestionBase {
  kind: 'tap-line'
}

/**
 * A pull-request hunk plus an approve decision and three flags.
 * `options[0]` is the approve label. `options[1]` through `options[3]` are the flags.
 */
export interface ReviewDiffQuestionPublic extends QuestionBase {
  kind: 'review-diff'
  options: [string, string, string, string]
  /** File and symbol the hunk edits, for example `@@ store/store.go · Get`. */
  diffHeader: string
  diffLines: readonly DiffLine[]
}

/** A question as the client may see it before answering. Answers are not included. */
export type QuestionPublic = McqQuestionPublic | TapLineQuestionPublic | ReviewDiffQuestionPublic

export interface CreateSessionRequest {
  count: SessionLength
  /** Omit to allow every language. A present array must be non-empty and unique. */
  languages?: Language[]
  /** Omit to allow every category. A present array must be non-empty and unique. */
  categories?: Category[]
  /** Omit to allow every difficulty. */
  difficulty?: Difficulty
  /**
   * Omit to allow every format. A present array must be non-empty and unique.
   * `mcq` matches questions that omit `kind`.
   */
  formats?: QuestionKind[]
}

export interface CreateSessionResponse {
  sessionId: string
  questions: QuestionPublic[]
}

/** Which daily set a session is. `date` is the client's civil day, `YYYY-MM-DD`. */
export interface DailyInfo {
  /** Day #1 is the launch date. Shown as "MorningDiff #12". */
  number: number
  date: string
}

/** An accepted answer, as stored by the server: the selection plus its grade. */
export interface RecordedAnswer extends SubmitAnswerResponse {
  questionId: string
  /** Present for `mcq` and `review-diff`. */
  selectedOptionIndex?: number
  /** Present for `tap-line`. */
  selectedLine?: number
  timeSpentMs: number
}

/**
 * A session with everything answered so far. Returned by `GET /api/daily` and
 * `GET /api/sessions/:sessionId`, so a reload can resume where it left off.
 * Grades appear only for questions that already have an accepted answer.
 */
export interface SessionStateResponse extends CreateSessionResponse {
  createdAt: string
  /** In the order they were accepted. */
  answers: RecordedAnswer[]
  /** Present only on a daily session. */
  daily?: DailyInfo
}

export interface SubmitAnswerRequest {
  questionId: string
  /**
   * 0 is A / Approve, 3 is D / the third flag.
   * Required for `mcq` and `review-diff`. Absent for `tap-line`.
   */
  selectedOptionIndex?: number
  /** 1-based line in `code`. Required for `tap-line`. Absent for other kinds. */
  selectedLine?: number
  /** Time from when the question was shown until the answer was submitted. */
  timeSpentMs: number
}

/**
 * One-line diff shown after the question is answered.
 * `removeLine` is a 1-based line in `code`. `replacement` is a single line.
 * Absent on questions that have no fix to show.
 */
export interface QuestionFix {
  removeLine: number
  replacement: string
  note: string
}

export interface SubmitAnswerResponse {
  isCorrect: boolean
  correctOptionIndex: number
  explanation: string
  /** 1-based line numbers in `code` that support the explanation. */
  highlightLines: number[]
  /**
   * Notes for choices A–D. Optional. Clients fall back to `explanation`
   * when a server omits this.
   */
  optionExplanations?: Record<string, string>
  /** Optional one-line fix. Clients hide the fix view when this is omitted. */
  fix?: QuestionFix
  /**
   * Accepted 1-based lines for a `tap-line` question.
   * Absent for `mcq` and `review-diff`. For `tap-line`, `correctOptionIndex` is `0` and is not a choice.
   */
  correctLines?: number[]
}

export interface CategoryAccuracy {
  category: Category
  answered: number
  correct: number
  /** Fraction in [0, 1], rounded to 4 decimal places. 0 when `answered` is 0. */
  accuracy: number
}

export interface LanguageAccuracy {
  language: Language
  answered: number
  correct: number
  /** Fraction in [0, 1], rounded to 4 decimal places. 0 when `answered` is 0. */
  accuracy: number
}

export interface RecentSession {
  sessionId: string
  completedAt: string
  questionCount: number
  correctCount: number
  /** Fraction in [0, 1], rounded to 4 decimal places. */
  accuracy: number
  /** Sum of the first submitted `timeSpentMs` for each answered question. */
  elapsedMs: number
  languages: Language[]
  categories: Category[]
}

export interface StatsResponse {
  /**
   * Consecutive local calendar days with a completed session, allowing one
   * missed day per ISO week. See `analyzeStreak`.
   */
  streak: number
  totalAnswered: number
  /** One entry per category, in `CATEGORIES` order, including zeroes. */
  accuracyByCategory: CategoryAccuracy[]
  /** One entry per language, in `LANGUAGES` order, including zeroes. */
  accuracyByLanguage: LanguageAccuracy[]
  /** Newest first, at most 20 completed sessions. */
  recentSessions: RecentSession[]
  /**
   * Optional 24 cells, category-major then canonical language order, over the last 30 days.
   * `accuracy` is null when the cell has no answers. Old servers omit the field.
   */
  mastery?: MasteryCell[]
}

export interface MasteryCell {
  language: Language
  category: Category
  answered: number
  correct: number
  /** Null when `answered` is 0. Otherwise a fraction in [0, 1], rounded to 4 decimal places. */
  accuracy: number | null
}

export interface ErrorBody {
  error: {
    code: string
    message: string
    details?: Record<string, unknown>
  }
}

export interface MorningDiffApi {
  createSession(request: CreateSessionRequest): Promise<CreateSessionResponse>
  /** Today's daily set for this client, created on first call. Idempotent for the day. */
  getDaily(): Promise<SessionStateResponse>
  getSession(sessionId: string): Promise<SessionStateResponse>
  submitAnswer(sessionId: string, request: SubmitAnswerRequest): Promise<SubmitAnswerResponse>
  getStats(): Promise<StatsResponse>
}

interface GradedCore {
  explanation: string
  highlightLines: readonly number[]
}

/** Full multiple-choice record. Never send this shape from `POST /api/sessions`. */
export interface McqBankQuestion extends McqQuestionPublic, GradedCore {
  kind?: 'mcq'
  correctOptionIndex: 0 | 1 | 2 | 3
  /** Keys are A, B, C, and D. Omitted from the public session payload. */
  optionExplanations?: Record<string, string>
  /** Omitted from the public session payload. Revealed with the grade. */
  fix?: QuestionFix
}

/** Full tap-the-line record. `targetLines` and `fix` stay off the public payload. */
export interface TapLineBankQuestion extends TapLineQuestionPublic, GradedCore {
  kind: 'tap-line'
  /** 1-based lines that satisfy the prompt. Unique and ascending. */
  targetLines: readonly number[]
  fix: QuestionFix
}

/** Full review-the-diff record. Notes stay off the public payload. */
export interface ReviewDiffBankQuestion extends ReviewDiffQuestionPublic, GradedCore {
  kind: 'review-diff'
  correctOptionIndex: 0 | 1 | 2 | 3
  /** Keys are A–D, in the same order as `options`. A is the approve decision. */
  optionExplanations: Record<string, string>
}

/** Full bank record. Never send this shape from `POST /api/sessions`. */
export type BankQuestion = McqBankQuestion | TapLineBankQuestion | ReviewDiffBankQuestion
