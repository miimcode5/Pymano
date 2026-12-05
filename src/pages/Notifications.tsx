import { Bell, BellRing, CheckCheck, ChevronLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, EmptyState, SectionHeading, Tabs, cn } from '../components/ui'
import { useApp } from '../lib/app'
import { relative } from '../lib/format'

export default function Notifications() {
  const { notifications, refreshNotifications, backend } = useApp()
  const [tab, setTab] = useState<'all' | 'unread'>('all')

  useEffect(() => {
    void refreshNotifications()
  }, [refreshNotifications])

  const list = tab === 'unread' ? notifications.filter((n) => !n.read_at) : notifications

  const markAll = async () => {
    await backend.markAllNotificationsRead()
    await refreshNotifications()
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <SectionHeading
        eyebrow="مرکز اعلان"
        title="اعلان‌ها"
        description="رویدادهای احراز هویت، قرارداد و دعوت‌ها در اینجا نمایش داده می‌شوند."
        action={
          notifications.some((n) => !n.read_at) ? (
            <Button size="sm" variant="secondary" icon={CheckCheck} onClick={markAll}>
              خواندن همه
            </Button>
          ) : undefined
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'all', label: 'همه', count: notifications.length },
          { id: 'unread', label: 'خوانده‌نشده', count: notifications.filter((n) => !n.read_at).length },
        ]}
      />

      {list.length === 0 ? (
        <EmptyState icon={Bell} title="اعلانی وجود ندارد" description="با پیشرفت احراز هویت و قراردادها، اعلان‌ها اینجا نمایش داده می‌شوند." />
      ) : (
        <div className="space-y-2">
          {list.map((n) => (
            <Card key={n.id} className={cn('p-4', !n.read_at && 'border-accent/25 bg-accent/[0.04]')}>
              <div className="flex items-start gap-3">
                <span className={cn('mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border', n.read_at ? 'border-white/10 text-muted' : 'border-accent/30 bg-accent/10 text-accent')}>
                  {n.read_at ? <Bell className="size-4" /> : <BellRing className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13px] font-medium">{n.title}</p>
                    {!n.read_at ? <Badge tone="accent">جدید</Badge> : null}
                  </div>
                  <p className="mt-1 text-[12px] leading-6 text-ink-2">{n.body}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <span className="text-[10.5px] text-muted">{relative(n.created_at)}</span>
                    {n.related_path ? (
                      <Link
                        to={n.related_path}
                        onClick={() => void backend.markNotificationRead(n.id).then(refreshNotifications)}
                        className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
                      >
                        مشاهده
                        <ChevronLeft className="size-3" />
                      </Link>
                    ) : null}
                    {!n.read_at ? (
                      <button
                        className="text-[11px] text-muted hover:text-ink-2"
                        onClick={() => void backend.markNotificationRead(n.id).then(refreshNotifications)}
                      >
                        علامت خوانده‌شده
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
