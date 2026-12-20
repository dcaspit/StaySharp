import { readSupabaseConfig } from './supabaseConfig.ts'
import type { CloudClient } from './cloudTypes.ts'

let clientPromise: Promise<CloudClient | null> | null = null
let testClient: CloudClient | null | undefined

export function setCloudClientForTests(client: CloudClient | null) {
  testClient = client
  clientPromise = null
}

export function resetCloudClientForTests() {
  testClient = undefined
  clientPromise = null
}

export async function getCloudClient(): Promise<CloudClient | null> {
  if (testClient !== undefined) return testClient
  const config = readSupabaseConfig()
  if (!config) return null
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) => {
    const client = createClient(config.url, config.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
    return client as unknown as CloudClient
  })
  return clientPromise
}
