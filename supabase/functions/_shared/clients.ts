import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2.45.4'

const url = Deno.env.get('SUPABASE_URL')!
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!

/** Service role client. Never returns data to the browser unchecked. */
export function admin(): SupabaseClient {
  return createClient(url, serviceKey, { auth: { persistSession: false } })
}

/** Client bound to the caller's JWT, used only to identify the caller. */
export async function caller(req: Request): Promise<{ user: User | null; db: SupabaseClient }> {
  const authHeader = req.headers.get('Authorization') ?? ''
  const db = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  })
  const { data } = await db.auth.getUser()
  return { user: data.user ?? null, db }
}

export async function roleOf(userId: string): Promise<string> {
  const { data } = await admin().from('profiles').select('role').eq('id', userId).maybeSingle()
  return (data?.role as string) ?? 'user'
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
