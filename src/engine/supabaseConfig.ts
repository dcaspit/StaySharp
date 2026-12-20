export interface SupabaseEnv {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
  VITE_SUPABASE_ANON_KEY?: string
}

export interface SupabaseConfig {
  url: string
  key: string
}

export function readSupabaseConfig(env: SupabaseEnv = import.meta.env): SupabaseConfig | null {
  const url = env.VITE_SUPABASE_URL?.trim() ?? ''
  const key = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY)?.trim() ?? ''
  if (!url || !key) return null
  return { url, key }
}

export function isSupabaseConfigured(env: SupabaseEnv = import.meta.env): boolean {
  return readSupabaseConfig(env) !== null
}
