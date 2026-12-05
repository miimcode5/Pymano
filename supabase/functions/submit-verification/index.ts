// POST /functions/v1/submit-verification
// Validates the challenge phrase, the uploaded objects and the consent flag,
// then creates the verification request that a human reviewer will decide on.
import { corsHeaders, fail, json, readJson } from '../_shared/http.ts'
import { admin, caller } from '../_shared/clients.ts'

interface Body {
  contract_id?: string | null
  document_type?: 'national_id' | 'passport'
  document_front_path?: string
  document_back_path?: string | null
  video_path?: string
  video_mime?: string
  video_size?: number
  video_duration_ms?: number
  challenge?: string
  challenge_expires_at?: string
  consent?: boolean
}

const DOC_KIND: Record<string, 'national_id_front' | 'national_id_back' | 'passport'> = {
  document_front_path: 'national_id_front',
  document_back_path: 'national_id_back',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return fail('روش نامعتبر است.', 405)

  const { user } = await caller(req)
  if (!user) return fail('ابتدا وارد شوید.', 401)

  const body = await readJson<Body>(req)
  if (!body) return fail('درخواست نامعتبر است.')
  if (body.consent !== true) return fail('رضایت آگاهانه برای بررسی مدارک لازم است.')
  if (!body.document_front_path || !body.video_path) return fail('تصویر مدرک و ویدیوی چالش الزامی است.')
  if (!body.challenge || !body.challenge_expires_at) return fail('چالش احراز هویت یافت نشد.')
  if (new Date(body.challenge_expires_at).getTime() < Date.now()) return fail('زمان چالش به پایان رسیده است؛ چالش جدید بگیرید.')
  if (!body.document_front_path.startsWith(`${user.id}/`) || !body.video_path.startsWith(`${user.id}/`)) {
    return fail('مسیر فایل با کاربر جاری هم‌خوانی ندارد.', 403)
  }

  const db = admin()

  const { data: challenge } = await db.from('verification_challenges')
    .select('*')
    .eq('user_id', user.id)
    .is('consumed_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!challenge || challenge.challenge !== body.challenge) {
    return fail('چالش احراز هویت معتبر نیست.')
  }

  const [front, back, video] = await Promise.all([
    db.storage.from('identity-documents').list(body.document_front_path.split('/').slice(0, -1).join('/'), { search: body.document_front_path.split('/').pop() }),
    body.document_back_path
      ? db.storage.from('identity-documents').list(body.document_back_path.split('/').slice(0, -1).join('/'), { search: body.document_back_path.split('/').pop() })
      : Promise.resolve({ data: [{ id: 'optional' }] as unknown[] }),
    db.storage.from('verification-videos').list(body.video_path.split('/').slice(0, -1).join('/'), { search: body.video_path.split('/').pop() }),
  ])

  if (!front.data?.length) return fail('فایل مدرک بارگذاری نشده است.')
  if (body.document_back_path && !back.data?.length) return fail('فایل پشت مدرک بارگذاری نشده است.')
  if (!video.data?.length) return fail('ویدیوی چالش بارگذاری نشده است.')

  const { data: profile } = await db.from('profiles').select('full_name, email').eq('id', user.id).maybeSingle()
  const reference = `VR-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`

  const { data: request, error } = await db.from('verification_requests').insert({
    reference,
    user_id: user.id,
    contract_id: body.contract_id ?? null,
    status: 'submitted',
    challenge: body.challenge,
    challenge_expires_at: body.challenge_expires_at,
    document_type: body.document_type ?? 'national_id',
    history: [{ at: new Date().toISOString(), status: 'submitted', by: 'user' }],
    submitted_at: new Date().toISOString(),
  }).select('*').single()

  if (error || !request) return fail(error?.message ?? 'ثبت درخواست ناموفق بود.', 500)

  const docs = [
    { request_id: request.id, user_id: user.id, kind: DOC_KIND.document_front_path, storage_path: body.document_front_path, mime: 'image/jpeg', size: 0 },
  ]
  if (body.document_back_path) {
    docs.push({ request_id: request.id, user_id: user.id, kind: 'national_id_back', storage_path: body.document_back_path, mime: 'image/jpeg', size: 0 })
  }
  await db.from('verification_documents').insert(docs)
  await db.from('verification_videos').insert({
    request_id: request.id,
    user_id: user.id,
    storage_path: body.video_path,
    mime: body.video_mime ?? 'video/webm',
    size: body.video_size ?? 0,
    duration_ms: body.video_duration_ms ?? 0,
  })

  await db.from('verification_challenges').update({ consumed_at: new Date().toISOString() }).eq('id', challenge.id)
  await db.from('identity_profiles').update({ verification_status: 'submitted' }).eq('user_id', user.id)
  if (body.contract_id) {
    await db.from('contracts').update({ status: 'under_review' }).eq('id', body.contract_id).eq('status', 'awaiting_verification')
  }

  await db.from('notifications').insert({
    user_id: user.id,
    title: 'درخواست احراز هویت ثبت شد',
    body: `درخواست ${reference} در صف بررسی انسانی قرار گرفت.`,
    category: 'verification',
    related_path: '/verification/status',
  })

  const { data: admins } = await db.from('profiles').select('id').in('role', ['reviewer', 'support_admin', 'super_admin'])
  if (admins?.length) {
    await db.from('notifications').insert(admins.map((a) => ({
      user_id: a.id,
      title: 'درخواست احراز هویت جدید',
      body: `${profile?.full_name ?? profile?.email ?? 'کاربر'} درخواست ${reference} را ارسال کرد.`,
      category: 'admin',
      related_path: `/admin/verifications/${request.id}`,
    })))
  }

  await db.from('audit_logs').insert({
    actor_id: user.id,
    actor_name: profile?.full_name ?? profile?.email ?? '',
    action: 'verification.submit',
    entity: 'verification_request',
    entity_id: request.id,
    meta: { reference },
  })

  return json({
    request: {
      ...request,
      verification_documents: docs,
      verification_videos: [{ storage_path: body.video_path, mime: body.video_mime, size: body.video_size, duration_ms: body.video_duration_ms }],
      user_name: profile?.full_name ?? '',
      user_email: profile?.email ?? '',
    },
  })
})
