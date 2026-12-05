// POST /functions/v1/sign-contract
// Server-side e-signature: the version hash is recomputed here from the stored
// payload, so a client can never sign different bytes than the ones recorded.
import { corsHeaders, fail, json, readJson } from '../_shared/http.ts'
import { admin, caller, sha256Hex } from '../_shared/clients.ts'
import { canonicalContract } from '../_shared/canonical.ts'

interface Body {
  contract_id?: string
  consent_version?: string
}

const SIGNABLE = ['awaiting_approval', 'partially_approved']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return fail('روش نامعتبر است.', 405)

  const { user } = await caller(req)
  if (!user) return fail('ابتدا وارد شوید.', 401)
  const body = await readJson<Body>(req)
  if (!body?.contract_id) return fail('شناسه قرارداد لازم است.')

  const db = admin()
  const { data: contract } = await db.from('contracts').select('*').eq('id', body.contract_id).maybeSingle()
  if (!contract) return fail('قرارداد یافت نشد.', 404)

  const { data: party } = await db.from('contract_parties')
    .select('*').eq('contract_id', contract.id).eq('user_id', user.id).maybeSingle()
  if (!party) return fail('شما طرف این قرارداد نیستید.', 403)
  if (!SIGNABLE.includes(contract.status)) return fail('این قرارداد در وضعیت قابل امضا نیست.')

  const { data: identity } = await db.from('identity_profiles')
    .select('verification_status, consent_version').eq('user_id', user.id).maybeSingle()
  if (identity?.verification_status !== 'approved') return fail('احراز هویت تأییدشده برای امضا لازم است.', 403)

  const { data: version } = await db.from('contract_versions')
    .select('*').eq('contract_id', contract.id).eq('version', contract.version).maybeSingle()
  const payload = version?.data ?? contract.data
  const documentHash = await sha256Hex(canonicalContract(contract.reference, contract.version, payload))

  const { data: existing } = await db.from('contract_signatures')
    .select('id').eq('contract_id', contract.id).eq('version', contract.version).eq('role', party.role).maybeSingle()
  if (existing) return fail('این نسخه را قبلاً امضا کرده‌اید.')

  const { error } = await db.from('contract_signatures').insert({
    contract_id: contract.id,
    version: contract.version,
    user_id: user.id,
    role: party.role,
    document_hash: documentHash,
    consent_version: body.consent_version ?? identity?.consent_version ?? 'v1',
    method: 'click_consent_plus_identity',
    auth_context: {
      aal: 'aal1',
      verified_identity: true,
      email: user.email ?? '',
      user_agent: req.headers.get('user-agent') ?? '',
      at: new Date().toISOString(),
    },
  })
  if (error) return fail(error.message, 500)

  await db.from('contracts').update({ document_hash: documentHash }).eq('id', contract.id)
  await db.rpc('refresh_contract_status', { p_contract_id: contract.id })

  const { data: fresh } = await db.from('contracts').select('*').eq('id', contract.id).single()
  const { data: signatures } = await db.from('contract_signatures').select('*').eq('contract_id', contract.id).order('signed_at')

  await db.from('audit_logs').insert({
    actor_id: user.id,
    actor_name: party.name,
    action: 'contract.sign',
    entity: 'contract',
    entity_id: contract.id,
    meta: { version: contract.version, role: party.role, document_hash: documentHash },
  })

  const ownerId = contract.owner_id === user.id ? null : contract.owner_id
  if (ownerId) {
    await db.from('notifications').insert({
      user_id: ownerId,
      title: 'امضای طرف دوم ثبت شد',
      body: `${party.name} نسخه ${contract.version} قرارداد ${contract.reference} را امضا کرد.`,
      category: 'contract',
      related_path: `/contracts/${contract.id}`,
    })
  }

  return json({ contract: fresh, signatures: signatures ?? [] })
})
