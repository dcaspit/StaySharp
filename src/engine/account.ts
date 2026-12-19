export const ACCOUNT_STORAGE_KEY = 'devrealm.account.v1'
export const ACCOUNT_EVENT = 'devrealm-account'

export type PlanId = 'adventurer' | 'guild' | 'team'

export interface AccountRecord {
  handle: string
  passwordHash: string
  salt: string
  plan: PlanId
  createdAt: string
}

export interface AccountState {
  accounts: AccountRecord[]
  session: { handle: string } | null
}

const empty: AccountState = { accounts: [], session: null }
const handlePattern = /^[A-Za-z][A-Za-z0-9_]{2,19}$/

export function normalizeHandle(value: string) {
  return value.trim()
}

export function validateHandle(value: string) {
  const handle = normalizeHandle(value)
  if (!handle) return 'Enter an adventurer handle.'
  if (!handlePattern.test(handle))
    return 'Use 3–20 characters, start with a letter, and keep to letters, numbers, or underscores.'
  return ''
}

export function validatePassword(value: string) {
  if (!value) return 'Enter a password.'
  if (value.length < 8) return 'Use at least 8 characters.'
  if (value.length > 72) return 'Keep the password under 72 characters.'
  return ''
}

export function validateConfirm(password: string, confirm: string) {
  if (!confirm) return 'Confirm the password.'
  if (password !== confirm) return 'Passwords do not match.'
  return ''
}

function isPlan(value: unknown): value is PlanId {
  return value === 'adventurer' || value === 'guild' || value === 'team'
}

function isAccount(value: unknown): value is AccountRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as Partial<AccountRecord>
  return (
    typeof record.handle === 'string' &&
    typeof record.passwordHash === 'string' &&
    typeof record.salt === 'string' &&
    isPlan(record.plan) &&
    typeof record.createdAt === 'string'
  )
}

export function loadAccountState(): AccountState {
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY)
    if (!raw) return empty
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return empty
    const record = parsed as Partial<AccountState>
    const accounts = Array.isArray(record.accounts) ? record.accounts.filter(isAccount) : []
    const handle = record.session && typeof record.session.handle === 'string' ? record.session.handle : ''
    const session = accounts.some((account) => account.handle === handle) ? { handle } : null
    return { accounts, session }
  } catch {
    return empty
  }
}

export function persistAccountState(state: AccountState) {
  try {
    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(state))
    window.dispatchEvent(new Event(ACCOUNT_EVENT))
    return true
  } catch {
    return false
  }
}

export function currentAccount(state = loadAccountState()) {
  if (!state.session) return null
  return state.accounts.find((account) => account.handle === state.session?.handle) ?? null
}

function randomSalt() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function hashPassword(password: string, salt: string) {
  const data = new TextEncoder().encode(salt + ':' + password)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function createAccount(handleInput: string, password: string, plan: PlanId = 'adventurer') {
  const handleError = validateHandle(handleInput)
  const passwordError = validatePassword(password)
  if (handleError || passwordError) return { ok: false as const, error: handleError || passwordError }
  const handle = normalizeHandle(handleInput)
  const state = loadAccountState()
  if (state.accounts.some((account) => account.handle.toLowerCase() === handle.toLowerCase()))
    return { ok: false as const, error: 'That handle is already taken in this browser.' }
  const salt = randomSalt()
  const passwordHash = await hashPassword(password, salt)
  const next: AccountState = {
    accounts: [
      ...state.accounts,
      { handle, passwordHash, salt, plan, createdAt: new Date().toISOString() },
    ],
    session: { handle },
  }
  if (!persistAccountState(next)) return { ok: false as const, error: 'This browser could not save the account.' }
  return { ok: true as const, account: next.accounts.at(-1)! }
}

export async function signIn(handleInput: string, password: string) {
  const handle = normalizeHandle(handleInput)
  if (!handle || !password) return { ok: false as const, error: 'Enter your handle and password.' }
  const state = loadAccountState()
  const account = state.accounts.find((item) => item.handle.toLowerCase() === handle.toLowerCase())
  if (!account) return { ok: false as const, error: 'Handle or password does not match.' }
  const passwordHash = await hashPassword(password, account.salt)
  if (passwordHash !== account.passwordHash)
    return { ok: false as const, error: 'Handle or password does not match.' }
  if (!persistAccountState({ ...state, session: { handle: account.handle } }))
    return { ok: false as const, error: 'This browser could not save the session.' }
  return { ok: true as const, account }
}

export function signOut() {
  const state = loadAccountState()
  persistAccountState({ ...state, session: null })
}

export function updatePlan(plan: PlanId) {
  const state = loadAccountState()
  if (!state.session) return
  persistAccountState({
    ...state,
    accounts: state.accounts.map((account) =>
      account.handle === state.session?.handle ? { ...account, plan } : account,
    ),
  })
}
