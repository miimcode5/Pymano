import { Search, ShieldCheck, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Badge, Card, EmptyState, Input, SectionHeading, Select, SkeletonRows } from '../../components/ui'
import { PixelAvatar } from '../../components/Avatar'
import { useApp } from '../../lib/app'
import { faDate } from '../../lib/format'
import type { Profile, UserRole } from '../../lib/types'

const ROLE_LABEL: Record<UserRole, string> = {
  user: 'کاربر',
  reviewer: 'کارشناس بررسی',
  support_admin: 'پشتیبان',
  super_admin: 'مدیر ارشد',
}

export default function AdminUsers() {
  const { backend, user, toast } = useApp()
  const [rows, setRows] = useState<Profile[] | null>(null)
  const [query, setQuery] = useState('')

  const load = () => {
    backend.users().then(setRows).catch(() => setRows([]))
  }
  useEffect(load, [backend])

  const filtered = useMemo(() => {
    const list = rows ?? []
    if (!query.trim()) return list
    const q = query.trim().toLowerCase()
    return list.filter((u) => u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
  }, [rows, query])

  const changeRole = async (id: string, role: UserRole) => {
    try {
      await backend.setUserRole(id, role)
      toast('نقش کاربر تغییر کرد.', 'ok')
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'تغییر نقش ناموفق بود.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="مدیریت کاربران"
        title="کاربران سامانه"
        description="مشاهده کاربران و مدیریت نقش‌های مدیریتی. تغییر نقش فقط توسط مدیر ارشد انجام می‌شود."
      />

      <div className="relative">
        <Search className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجو بر اساس نام یا ایمیل…" className="pr-10" />
      </div>

      {rows === null ? (
        <SkeletonRows rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="کاربری یافت نشد" description="با ثبت‌نام کاربران جدید، این فهرست کامل می‌شود." />
      ) : (
        <div className="space-y-2">
          {filtered.map((u) => (
            <Card key={u.id} className="flex flex-wrap items-center gap-3 p-3.5">
              <PixelAvatar seed={u.avatar_seed} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">{u.full_name || 'بدون نام'}</p>
                <p className="truncate text-[11px] text-muted" dir="ltr">{u.email}</p>
              </div>
              <span className="hidden text-[10.5px] text-muted sm:block">عضویت: {faDate(u.created_at)}</span>
              <Badge tone={u.role === 'user' ? 'neutral' : 'accent'}>
                <ShieldCheck className="size-3" />
                {ROLE_LABEL[u.role]}
              </Badge>
              {user?.profile.role === 'super_admin' ? (
                <Select
                  value={u.role}
                  onChange={(e) => changeRole(u.id, e.target.value as UserRole)}
                  className="w-auto py-1.5 text-[11.5px]"
                  disabled={u.id === user.profile.id}
                >
                  <option value="user">کاربر</option>
                  <option value="reviewer">کارشناس بررسی</option>
                  <option value="support_admin">پشتیبان</option>
                  <option value="super_admin">مدیر ارشد</option>
                </Select>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
