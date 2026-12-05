// POST /functions/v1/create-invitation
// The single-use invitation token is generated here and only its SHA-256 hash
// is stored. The plain token is returned once to the contract owner.
import { corsHeaders, fail, json, readJson } from '../_shared/http.ts'
import { admin, caller, sha256Hex } from '../_shared/clients.ts'

interface Body {
  contract_id?: string
  email?: string
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return fail('روش نامعتبر است.', 405)

  const { user } = await caller(req)
  if (!user) return fail('ابتدا وارد شوید.', 401)

  const body = await readJson<Body>(req)
  const contractId = body?.contract_id?.trim()
  const email = body?.email?.trim().toLowerCase() ?? ''
  if (!contractId) return fail('شناسه قرارداد لازم است.')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('ایمیل طرف دوم معتبر نیست.')

  const db = admin()
  const { data: contract, error } = await db.from('contracts').select('*').eq('id', contractId).maybeSingle()
  if (error || !contract) return fail('قرارداد یافت نشد.', 404)
  if (contract.owner_id !== user.id) return fail('فقط صاحب قرارداد می‌تواند دعوت‌نامه بسازد.', 403)
  if (['completed', 'cancelled', 'expired', 'rejected'].includes(contract.status)) {
    return fail('برای این قرارداد امکان ارسال دعوت‌نامه وجود ندارد.')
  }

  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  const token_hash = await sha256Hex(token)
  const expires_at = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()

  // Any previous live invitation for this contract is revoked (single-use).
  await db.from('contract_invitations')
    .update({ revoked_at: new Date().toISOString() })
    .eq('contract_id', contractId)
    .is('used_at', null)
    .is('revoked_at', null)

  const { data: invitation, error: insertError } = await db.from('contract_invitations').insert({
    contract_id: contractId,
    email,
    token_hash,
    expires_at,
    created_by: user.id,
  }).select('id, contract_id, email, expires_at, used_at, revoked_at, created_at').single()

  if (insertError || !invitation) return fail(insertError?.message ?? 'ثبت دعوت‌نامه ناموفق بود.', 500)

  await db.from('contract_parties').update({ email }).eq('contract_id', contractId).eq('role', 'second')
  await db.from('audit_logs').insert({
    actor_id: user.id,
    actor_name: user.user_metadata?.full_name ?? user.email ?? '',
    action: 'invitation.create',
    entity: 'contract_invitation',
    entity_id: invitation.id,
    meta: { contract: contract.reference, email },
  })

  return json({ invitation: { ...invitation, token, token_hash: '' } })
})
