import { beforeEach, describe, expect, it } from 'vitest'
import {
  ACCOUNT_STORAGE_KEY,
  createAccount,
  currentAccount,
  loadAccountState,
  signIn,
  signOut,
  validateConfirm,
  validateHandle,
  validatePassword,
} from './account'
import { SAVE_STORAGE_KEY } from './storage'

describe('local adventurer accounts', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('validates handle, password, and confirmation', () => {
    expect(validateHandle('')).toMatch(/handle/)
    expect(validateHandle('1bad')).toMatch(/letter/)
    expect(validateHandle('Nova_7')).toBe('')
    expect(validatePassword('short')).toMatch(/8/)
    expect(validatePassword('longenough')).toBe('')
    expect(validateConfirm('longenough', 'other')).toMatch(/match/)
  })

  it('creates a session without touching dungeon or campaign saves', async () => {
    localStorage.setItem(SAVE_STORAGE_KEY, '{"keep":true}')
    localStorage.setItem('devrealm.save.v1', 'old campaign')
    const created = await createAccount('RuneWalker', 'dungeon-key', 'adventurer')
    expect(created.ok).toBe(true)
    expect(currentAccount()?.handle).toBe('RuneWalker')
    expect(localStorage.getItem(SAVE_STORAGE_KEY)).toBe('{"keep":true}')
    expect(localStorage.getItem('devrealm.save.v1')).toBe('old campaign')
    expect(localStorage.getItem(ACCOUNT_STORAGE_KEY)).toContain('RuneWalker')
  })

  it('signs in, rejects a bad password, and signs out', async () => {
    await createAccount('RuneWalker', 'dungeon-key', 'guild')
    signOut()
    expect(currentAccount()).toBeNull()
    expect((await signIn('RuneWalker', 'wrong-password')).ok).toBe(false)
    const signed = await signIn('runewalker', 'dungeon-key')
    expect(signed.ok).toBe(true)
    expect(loadAccountState().session?.handle).toBe('RuneWalker')
    signOut()
    expect(loadAccountState().session).toBeNull()
  })

  it('keeps previously saved account records, including older plan values', async () => {
    const created = await createAccount('RuneWalker', 'dungeon-key', 'team')
    expect(created.ok).toBe(true)
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY)
    expect(raw).toBeTruthy()
    const parsed = JSON.parse(raw!) as { accounts: { plan: string }[] }
    expect(parsed.accounts[0]?.plan).toBe('team')
    signOut()
    expect((await signIn('RuneWalker', 'dungeon-key')).ok).toBe(true)
    expect(currentAccount()?.plan).toBe('team')
    expect(currentAccount()?.handle).toBe('RuneWalker')
  })
})
