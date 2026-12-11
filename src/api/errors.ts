export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: Record<string, unknown>

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function notEnoughMessage(available: number, requested: number): string {
  if (available === 0) {
    return `No questions match these filters; ${requested} were requested.`
  }
  const noun = available === 1 ? 'question matches' : 'questions match'
  return `Only ${available} ${noun} these filters; ${requested} were requested.`
}
