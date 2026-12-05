import { Check, FileText, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Badge, Button, Card, SectionHeading, SkeletonRows, Textarea, Input } from '../../components/ui'
import { useApp } from '../../lib/app'
import type { ContractTemplate } from '../../lib/types'

export default function AdminTemplates() {
  const { backend, toast } = useApp()
  const [rows, setRows] = useState<ContractTemplate[] | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState({ title: '', description: '' })
  const [saving, setSaving] = useState(false)

  const load = () => {
    backend.templates().then(setRows).catch(() => setRows([]))
  }
  useEffect(load, [backend])

  const toggle = async (t: ContractTemplate) => {
    try {
      await backend.saveTemplate({ slug: t.slug, enabled: !t.enabled })
      toast(`${t.title} ${t.enabled ? 'غیرفعال' : 'فعال'} شد.`, 'ok')
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'تغییر ناموفق بود.', 'error')
    }
  }

  const save = async (slug: string) => {
    setSaving(true)
    try {
      await backend.saveTemplate({ slug, title: draft.title, description: draft.description })
      toast('قالب به‌روزرسانی شد.', 'ok')
      setEditing(null)
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'ذخیره ناموفق بود.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="مدیریت قالب‌ها"
        title="قالب‌های قرارداد"
        description="فعال‌سازی، غیرفعال‌سازی و ویرایش عنوان و توضیح قالب‌ها. تغییرات روی قراردادهای موجود اثر ندارد."
      />

      {rows === null ? (
        <SkeletonRows rows={5} />
      ) : (
        <div className="space-y-2.5">
          {rows.map((t) => (
            <Card key={t.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileText className="size-4 text-accent" />
                    {editing === t.slug ? (
                      <Input value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} className="max-w-sm" />
                    ) : (
                      <p className="text-[13.5px] font-bold">{t.title}</p>
                    )}
                    <Badge>{t.category}</Badge>
                    {t.enabled ? <Badge tone="ok">فعال</Badge> : <Badge tone="danger">غیرفعال</Badge>}
                  </div>
                  {editing === t.slug ? (
                    <Textarea className="mt-2" value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} />
                  ) : (
                    <p className="mt-1.5 max-w-2xl text-[11.5px] leading-6 text-ink-2">{t.description}</p>
                  )}
                  <p className="mt-1 font-mono text-[10px] text-muted">{t.slug} · {t.default_clauses.length} بند پیش‌فرض</p>
                </div>
                <div className="flex gap-2">
                  {editing === t.slug ? (
                    <>
                      <Button size="sm" icon={Save} loading={saving} onClick={() => save(t.slug)}>ذخیره</Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>انصراف</Button>
                    </>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditing(t.slug)
                          setDraft({ title: t.title, description: t.description })
                        }}
                      >
                        ویرایش
                      </Button>
                      <Button size="sm" variant={t.enabled ? 'ghost' : 'primary'} onClick={() => toggle(t)}>
                        {t.enabled ? 'غیرفعال‌سازی' : <><Check className="size-3.5" /> فعال‌سازی</>}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
