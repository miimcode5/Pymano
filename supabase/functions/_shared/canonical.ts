/** Mirrors src/lib/flow.ts#canonicalContract byte for byte. */
type Clause = { title?: string; body?: string; enabled?: boolean }
type Party = { role?: string; name?: string; title?: string }
type Data = {
  template_slug?: string
  project?: unknown
  financial?: unknown
  clauses?: Clause[]
  parties?: { first?: Party; second?: Party }
}

export function canonicalContract(reference: string, version: number, data: Data): string {
  const clauses = (data.clauses ?? [])
    .filter((c) => c.enabled)
    .map((c) => ({ title: c.title, body: c.body }))
  const payload = {
    reference,
    version,
    template: data.template_slug,
    project: data.project,
    financial: data.financial,
    clauses,
    parties: {
      first: {
        role: data.parties?.first?.role,
        name: data.parties?.first?.name,
        title: data.parties?.first?.title,
      },
      second: {
        role: data.parties?.second?.role,
        name: data.parties?.second?.name,
        title: data.parties?.second?.title,
      },
    },
  }
  return JSON.stringify(payload)
}
