const rawBase = import.meta.env.BASE_URL || '/'
export const BASE_PATH = rawBase.endsWith('/') ? rawBase : `${rawBase}/`

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''
export const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? ''

/** The app runs against Supabase when both public keys exist.
 *  Otherwise it falls back to a clearly labelled local demo backend so the
 *  published build stays fully explorable. */
export const BACKEND_MODE: 'supabase' | 'demo' =
  SUPABASE_URL && SUPABASE_ANON_KEY ? 'supabase' : 'demo'

export const APP_NAME = 'پیمانو'
export const APP_NAME_EN = 'PEYMANO'
export const SUPPORT_EMAIL = 'hello@peymano.ir'
export const CONSENT_VERSION = 'peymano-consent-v1'
export const CHALLENGE_TTL_MINUTES = 30
export const INVITATION_TTL_DAYS = 14
export const MAX_UPLOAD_MB = 12
export const MAX_VIDEO_SECONDS = 60

export const asset = (path: string) => `${BASE_PATH}${path.replace(/^\/+/, '')}`
