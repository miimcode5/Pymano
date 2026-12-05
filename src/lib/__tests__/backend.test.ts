import { describe, expect, it } from 'vitest'
import { BACKEND_MODE } from '../config'
import type { Backend } from '../backend'
import { DemoBackend } from '../demoBackend'
import { supabase } from '../supabaseBackend'

describe('backend selection', () => {
  it('imports the Supabase module without credentials (no module-scope throw)', () => {
    // Regression: createClient('', '') threw "supabaseUrl is required" and the
    // published build rendered an empty page.
    expect(supabase).toBeTruthy()
    expect(typeof supabase.from).toBe('function')
  })

  it('has a backend instance with the full contract surface', () => {
    const backend = new DemoBackend() as unknown as Backend
    const required = [
      'signIn', 'signOut', 'currentUser', 'contracts', 'createContract',
      'createInvitation', 'acceptInvitation', 'submitVerification',
      'reviewVerification', 'signContract', 'notifications', 'setUserRole',
    ] as const
    for (const key of required) {
      expect(typeof (backend as unknown as Record<string, unknown>)[key]).toBe('function')
    }
  })

  it('uses the demo backend when no public Supabase keys are configured', () => {
    expect(BACKEND_MODE).toBe('demo')
    const demo = new DemoBackend()
    expect(typeof demo.currentUser).toBe('function')
    expect(typeof demo.contracts).toBe('function')
  })
})
