// POST /functions/v1/review-verification
// Human decision. There is no automated biometric judgement anywhere in this
// system: an authorised administrator reviews the evidence and decides.
import { corsHeaders, fail, json, readJson } from '../_shared/http.ts'
import { admin, caller, roleOf } from '../_shared/clients.ts'

interface Body {
  request_id?: string
  decision?: 'approved' | 'rejected' | 'resubmission_required' | 'under_review'
  reason?: string
}

const ALLOWED = ['approved', 'rejected', 'resubmission_required', 'under_review']
const REVIEWERS = ['reviewer', 'support_admin', 'super_admin']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return fail('روش نامعتبر است.', 405)

  const { user } = await caller(req)
  if (!user) return fail('ابتدا وارد شوید.', 401)

  const role = await roleOf(user.id)
  if (!REVIEWERS.includes(role)) return fail('دسترسی مدیریتی لازم است.', 403)

  const body = await readJson<Body>(req)
  const decision = body?.decision
  if (!body?.request_id || !decision || !ALLOWED.includes(decision)) return fail('درخواست نامعتبر است.')
  if (decision !== 'under_review' && !(body.reason ?? '').trim()) return fail('ثبت دلیل تصمیم الزامی است.')

  const db = admin()
  const { data: request } = await db.from('verification_requests').select('*').eq('id', body.request_id).maybeSingle()
  if (!request) return fail('درخواست یافت نشد.', 404)
  if (request.user_id === user.id) return fail('بررسی درخواست خود مجاز نیست.', 403)
  if (['approved', 'rejected'].includes(request.status) && decision !== 'under_review') {
    return fail('این درخواست قبلاً نهایی شده است.')
  }

  const { data: reviewer } = await db.from('profiles').select('full_name, email').eq('id', user.id).maybeSingle()
  const now = new Date().toISOString()

  const { data: updated, error } = await db.from('verification_requests').update({
    status: decision,
    reviewer_id: user.id,
    reviewer_name: reviewer?.full_name ?? reviewer?.email ?? '',
    decision_reason: body.reason ?? null,
    reviewed_at: now,
    history: [...(request.history ?? []), { at: now, status: decision, by: 'admin', reason: body.reason ?? '' }],
  }).eq('id', request.id).select('*').single()

  if (error || !updated) return fail(error?.message ?? 'ثبت تصمیم ناموفق بود.', 500)

  await db.from('identity_profiles').update({ verification_status: decision }).eq('user_id', request.user_id)

  const messages: Record<string, { title: string; body: string }> = {
    approved: { title: 'احراز هویت تأیید شد', body: 'هویت شما تأیید شد و امکان امضای قرارداد فعال است.' },
    rejected: { title: 'احراز هویت رد شد', body: `دلیل: ${body.reason ?? ''}` },
    resubmission_required: { title: 'ارسال مجدد مدارک لازم است', body: `دلیل: ${body.reason ?? ''}` },
    under_review: { title: 'درخواست در حال بررسی است', body: 'درخواست شما توسط کارشناس در حال بررسی است.' },
  }
  await db.from('notifications').insert({
    user_id: request.user_id,
    title: messages[decision].title,
    body: messages[decision].body,
    category: 'verification',
    related_path: '/verification/status',
  })

  await db.from('audit_logs').insert({
    actor_id: user.id,
    actor_name: reviewer?.full_name ?? reviewer?.email ?? '',
    action: `verification.${decision}`,
    entity: 'verification_request',
    entity_id: request.id,
    meta: { reference: request.reference, reason: body.reason ?? '' },
  })

  // Recompute the status of every contract waiting on this person.
  const { data: contracts } = await db.from('contracts')
    .select('id')
    .eq('owner_id', request.user_id)
    .not('status', 'in', '(draft,cancelled,expired,rejected,completed)')
  for (const c of contracts ?? []) {
    await db.rpc('refresh_contract_status', { p_contract_id: c.id })
  }

  return json({ request: updated })
})
