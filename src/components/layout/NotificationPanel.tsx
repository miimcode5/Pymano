import { Bell, BellRing, CheckCheck, FileText, ShieldCheck, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNotifications } from '@/context/NotificationContext';
import { cn, faNum, relativeTime } from '@/lib/utils';
import { Button } from '@/components/ui/primitives';
import { Modal } from '@/components/ui/feedback';

const iconFor = (type: string) => {
  if (type.startsWith('verification')) return ShieldCheck;
  if (type.startsWith('invitation')) return UserPlus;
  return FileText;
};

export function NotificationBell() {
  const { items, unread, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="relative flex size-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-ink-secondary transition hover:border-white/20 hover:text-ink"
        aria-label={`اعلان‌ها${unread ? `، ${faNum(unread)} خوانده‌نشده` : ''}`}
      >
        {unread > 0 ? <BellRing className="size-[18px]" /> : <Bell className="size-[18px]" />}
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold leading-4 text-[#1B0E07] num">
            {faNum(unread)}
          </span>
        )}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="اعلان‌ها"
        description="رویدادهای مهم حساب و قراردادهای شما"
        size="md"
        footer={
          <div className="flex w-full items-center justify-between">
            <span className="text-2xs text-ink-muted num">{faNum(unread)} اعلان خوانده‌نشده</span>
            <Button variant="ghost" size="sm" leftIcon={<CheckCheck className="size-3.5" />} onClick={markAllRead} disabled={!unread}>
              خواندن همه
            </Button>
          </div>
        }
      >
        {items.length === 0 ? (
          <div className="py-10 text-center">
            <Bell className="mx-auto mb-3 size-6 text-ink-muted" />
            <p className="text-[13px] text-ink-secondary">هنوز اعلانی ندارید.</p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {items.map((item) => {
              const Icon = iconFor(item.type);
              const content = (
                <div
                  className={cn(
                    'flex items-start gap-3 rounded-2xl border p-3 transition',
                    item.read_at ? 'border-transparent bg-white/[0.02]' : 'border-accent/20 bg-accent/[0.06]',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl',
                      item.read_at ? 'bg-white/[0.05] text-ink-muted' : 'bg-accent/15 text-accent-soft',
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium leading-6 text-ink">{item.title}</p>
                    {item.body && <p className="mt-0.5 line-clamp-2 text-2xs leading-5 text-ink-secondary">{item.body}</p>}
                    <p className="mt-1 text-[10px] text-ink-muted">{relativeTime(item.created_at)}</p>
                  </div>
                  {!item.read_at && <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />}
                </div>
              );
              return (
                <li key={item.id}>
                  {item.link ? (
                    <Link
                      to={item.link}
                      onClick={() => {
                        markRead(item.id);
                        setOpen(false);
                      }}
                    >
                      {content}
                    </Link>
                  ) : (
                    <button className="w-full text-right" onClick={() => markRead(item.id)}>
                      {content}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
    </>
  );
}
