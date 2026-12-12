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

/** A question as the client may see it before answering. Answers are not included. */
export interface QuestionPublic {
  id: string
  language: Language
  category: Category
  difficulty: Difficulty
  prompt: string
  code: string
  /** Exactly four choices. Index 0 is A and index 3 is D. */
  options: [string, string, string, string]
}

export interface CreateSessionRequest {
  count: SessionLength
  /** Omit to allow every language. A present array must be non-empty and unique. */
  languages?: Language[]
  /** Omit to allow every category. A present array must be non-empty and unique. */
  categories?: Category[]
  /** Omit to allow every difficulty. */
  difficulty?: Difficulty
}

export interface CreateSessionResponse {
  sessionId: string
  questions: QuestionPublic[]
}

export interface SubmitAnswerRequest {
  questionId: string
  /** 0 is A, 3 is D. */
  selectedOptionIndex: number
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
  submitAnswer(sessionId: string, request: SubmitAnswerRequest): Promise<SubmitAnswerResponse>
  getStats(): Promise<StatsResponse>
}

/** Full bank record. Never send this shape from `POST /api/sessions`. */
export interface BankQuestion extends QuestionPublic {
  correctOptionIndex: 0 | 1 | 2 | 3
  explanation: string
  highlightLines: readonly number[]
  /** Keys are A, B, C, and D. Omitted from the public session payload. */
  optionExplanations?: Record<string, string>
  /** Omitted from the public session payload. Revealed with the grade. */
  fix?: QuestionFix
}
