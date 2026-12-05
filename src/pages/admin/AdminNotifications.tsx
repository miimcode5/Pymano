import { Bell, BellRing } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, EmptyState, SectionHeading, SkeletonRows, StatusBadge } from '../../components/ui'
import { useApp } from '../../lib/app'
import { relative } from '../../lib/format'

export default function AdminNotifications() {
  const { notifications, refreshNotifications } = useApp()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    void refreshNotifications().finally(() => setReady(true))
  }, [refreshNotifications])

  const adminFeed = notifications.filter((n) => ['admin', 'verification'].includes(n.category))

  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="اعلان‌های مدیریتی" title="اعلان‌های سیستم" description="درخواست‌های احراز هویت، رویدادهای قرارداد و هشدارهای مدیریتی." />

      {!ready ? (
        <SkeletonRows rows={4} />
      ) : adminFeed.length === 0 ? (
        <EmptyState icon={Bell} title="اعلانی برای مدیریت نیست" description="با ارسال درخواست احراز هویت جدید، اعلان اینجا ثبت می‌شود." />
      ) : (
        <div className="space-y-2">
          {adminFeed.map((n) => (
            <Card key={n.id} className="flex items-start gap-3 p-4">
              <span className="mt-0.5 flex size-9 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                <BellRing className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium">{n.title}</p>
                <p className="mt-1 text-[11.5px] leading-6 text-ink-2">{n.body}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-[10.5px] text-muted">{relative(n.created_at)}</span>
                  {n.related_path ? (
                    <Link to={n.related_path} className="text-[11px] text-accent hover:underline">مشاهده پرونده</Link>
                  ) : null}
                </div>
              </div>
              {!n.read_at ? <StatusBadge status="submitted" /> : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
