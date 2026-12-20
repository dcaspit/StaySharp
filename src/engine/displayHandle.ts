import { currentAccount } from './account.ts'
import { currentCloudHandle } from './cloudAuth.ts'

export function currentDisplayHandle() {
  return currentCloudHandle() || currentAccount()?.handle || ''
}
