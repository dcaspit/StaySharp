# DevRealm Supabase backend

The live project `dlanykxcnaydyviizhjj` already has migration `20261220173518_init_devrealm_auth_and_saves` applied. The SQL in [`migrations/20261220173518_init_devrealm_auth_and_saves.sql`](migrations/20261220173518_init_devrealm_auth_and_saves.sql) is that same schema, kept in the repo for review and local resets.

## Environment variables

Copy [`.env.example`](../.env.example) to `.env.local` and set:

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Project URL, for example `https://dlanykxcnaydyviizhjj.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser publishable key (`sb_publishable_…`) |
| `VITE_SUPABASE_ANON_KEY` | Optional fallback if a publishable key is not available. Legacy anon keys only. |

Never put a `service_role` or secret key in Vite env vars. The client lazy-loads `@supabase/supabase-js` only when a URL and key are present. If they are unset, DevRealm keeps the existing local-only `localStorage` saves and handles.

Restart `npm run dev` after changing these values.

## Auth dashboard settings

In the Supabase dashboard for this project:

1. **Authentication → Providers → Anonymous**: enable anonymous sign-ins so guests can play immediately.
2. **Authentication → Providers**: enable **Google** and **GitHub**, with each provider’s client ID and secret. GitHub is already returning an authorize URL on the live project; Google still needs to be enabled before **Continue with Google** can complete.
3. **Authentication → Providers**: enable **manual linking** so a guest session can call `linkIdentity` and become a Google or GitHub account.
4. **Authentication → URL configuration**:
   - Site URL: the production origin, for example `https://stay-sharp-one.vercel.app`
   - Redirect URLs: `http://localhost:5173/**`, `http://localhost:4173/**`, the production origin, and Vercel preview URLs such as `https://*-<team>.vercel.app/**`

Anonymous users use the `authenticated` Postgres role, which matches the RLS policies on `public.profiles` and `public.player_saves`.
