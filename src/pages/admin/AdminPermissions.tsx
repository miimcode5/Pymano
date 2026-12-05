import { Check, ShieldCheck, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Badge, Card, SectionHeading } from '../../components/ui'
import { useApp } from '../../lib/app'
import type { Profile } from '../../lib/types'

const MATRIX = [
  { capability: 'مشاهده پرونده‌های احراز هویت', reviewer: true, support: false, super: true },
  { capability: 'ثبت تصمیم احراز هویت', reviewer: true, support: false, super: true },
  { capability: 'مشاهده مدارک و ویدیو', reviewer: true, support: false, super: true },
  { capability: 'مدیریت قالب‌های قرارداد', reviewer: false, support: false, super: true },
  { capability: 'تغییر نقش کاربران', reviewer: false, support: false, super: true },
  { capability: 'مشاهده گزارش حسابرسی', reviewer: true, support: true, super: true },
  { capability: 'دسترسی به قرارداد کاربران', reviewer: false, support: false, super: true },
]

export default function AdminPermissions() {
  const { backend } = useApp()
  const [admins, setAdmins] = useState<Profile[]>([])

  useEffect(() => {
    let alive = true
    backend
      .users()
      .then((rows) => alive && setAdmins(rows.filter((u) => u.role !== 'user')))
      .catch(() => undefined)
    return () => { alive = false }
  }, [backend])

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="دسترسی‌ها"
        title="نقش‌ها و مجوزها"
        description="مجوزها در Supabase (RLS و توابع سروری) اعمال می‌شوند؛ رابط کاربری تنها بازتاب آن‌هاست."
      />

      <Card className="overflow-hidden p-0">
        <div className="scroll-x">
          <table className="w-full min-w-[620px] text-[12.5px]">
            <thead className="bg-white/[0.03] text-[11px] text-muted">
              <tr>
                <th className="px-4 py-3 text-right font-medium">قابلیت</th>
                <th className="px-4 py-3 text-center font-medium">کارشناس بررسی</th>
                <th className="px-4 py-3 text-center font-medium">پشتیبان</th>
                <th className="px-4 py-3 text-center font-medium">مدیر ارشد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {MATRIX.map((row) => (
                <tr key={row.capability}>
                  <td className="px-4 py-2.5 text-ink-2">{row.capability}</td>
                  {[row.reviewer, row.support, row.super].map((allowed, i) => (
                    <td key={i} className="px-4 py-2.5 text-center">
                      {allowed ? <Check className="mx-auto size-4 text-ok" /> : <X className="mx-auto size-4 text-muted/50" />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <p className="mb-3 flex items-center gap-1.5 text-[13px] font-medium"><ShieldCheck className="size-4 text-accent" /> اعضای تیم مدیریت</p>
        {admins.length === 0 ? (
          <p className="text-[12px] text-muted">مدیری ثبت نشده است.</p>
        ) : (
          <div className="space-y-2">
            {admins.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2 text-[12px]">
                <span>{a.full_name}</span>
                <Badge tone="accent">{a.role}</Badge>
              </div>
            ))}
          </div>
        )}
        <p className="mt-3 text-[10.5px] leading-5 text-muted">
          ارتقای نقش کاربران تنها با فراخوانی تابع سروری set_user_role و توسط مدیر ارشد انجام می‌شود؛ امکان خودارتقایی وجود
          ندارد.
        </p>
      </Card>
    </div>
  )
}
