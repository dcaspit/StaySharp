import { describe, expect, it } from 'vitest'
import { accountLead, kindLabel, syncLabel, syncTone } from './cloudStatus'

describe('cloud status labels', () => {
  it('maps kinds and sync states to short player-facing labels', () => {
    expect(kindLabel('guest')).toBe('Guest')
    expect(kindLabel('github')).toBe('GitHub')
    expect(kindLabel('local')).toBe('Local only')
    expect(syncLabel('local', false)).toBe('Local save')
    expect(syncLabel('syncing', true)).toBe('Syncing')
    expect(syncLabel('synced', true)).toBe('Synced')
    expect(syncLabel('ready', true)).toBe('Synced')
    expect(syncLabel('offline', true)).toBe('Offline')
    expect(syncTone('connecting', true)).toBe('syncing')
  })

  it('explains local-only and GitHub-linked saves in plain language', () => {
    expect(
      accountLead({
        configured: false,
        kind: 'local',
        userId: null,
        handle: '',
        sync: 'local',
        message: 'Progress stays in this browser.',
      }),
    ).toMatch(/this browser/i)
    expect(
      accountLead({
        configured: true,
        kind: 'github',
        userId: 'user-1',
        handle: 'RuneWalker',
        sync: 'synced',
        message: 'Signed in.',
      }),
    ).toMatch(/GitHub is linked/)
  })
})
