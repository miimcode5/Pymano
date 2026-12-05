// In-memory draft for the multi-route verification wizard. Kept out of storage
// on purpose: identity documents and the video never touch localStorage.
export interface VerificationDraft {
  contractId: string | null
  documentType: 'national_id' | 'passport'
  front: File | null
  back: File | null
  video: Blob | null
  videoDurationMs: number
  challenge: string
  challengeExpiresAt: string
  consent: boolean
}

export const verificationDraft: VerificationDraft = {
  contractId: null,
  documentType: 'national_id',
  front: null,
  back: null,
  video: null,
  videoDurationMs: 0,
  challenge: '',
  challengeExpiresAt: '',
  consent: false,
}

export function resetDraft() {
  verificationDraft.contractId = null
  verificationDraft.documentType = 'national_id'
  verificationDraft.front = null
  verificationDraft.back = null
  verificationDraft.video = null
  verificationDraft.videoDurationMs = 0
  verificationDraft.challenge = ''
  verificationDraft.challengeExpiresAt = ''
  verificationDraft.consent = false
}
