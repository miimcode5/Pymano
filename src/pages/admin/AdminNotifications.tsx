import { BellRing, Bot, Check, Plus, RefreshCw, Send, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Callout, useToast } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/display';
import { Badge, Button, Card, Field, Input, Spinner, Switch } from '@/components/ui/primitives';
import { cn, faDateTime, faNum } from '@/lib/utils';
import {
  RubikaError,
  rubikaClearToken,
  rubikaConfig,
  rubikaInvoke,
  rubikaOutbox,
  rubikaSave,
  type RubikaChat,
  type RubikaConfig,
  type RubikaOutboxRow,
} from '@/lib/rubika';

const EVENT_LABELS: Record<string, string> = {
  verification_new: 'درخواست احراز هویت',
  contract_created: 'قرارداد جدید',
  contract_signed: 'تأیید قرارداد',
  contract_completed: 'تکمیل قرارداد',
};

const STATUS_LABELS: Record<RubikaOutboxRow['status'], string> = {
  pending: 'در انتظار',
  sent: 'ارسال شد',
  failed: 'ناموفق',
  skipped: 'رد شد',
};

const STATUS_TONES: Record<RubikaOutboxRow['status'], 'neutral' | 'success' | 'danger' | 'warning'> = {
  pending: 'warning',
  sent: 'success',
  failed: 'danger',
  skipped: 'neutral',
};

export default function AdminNotifications() {
  const { push } = useToast();

  const [config, setConfig] = useState<RubikaConfig | null>(null);
  const [chats, setChats] = useState<RubikaChat[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [outbox, setOutbox] = useState<RubikaOutboxRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [discovered, setDiscovered] = useState<{ chat_id: string; type: string; last_text: string | null }[]>([]);
  const [diagnostic, setDiagnostic] = useState<{ ok: boolean; text: string } | null>(null);

  const reload = useCallback(async () => {
    try {
      const [cfg, rows] = await Promise.all([rubikaConfig(), rubikaOutbox(15)]);
      setConfig(cfg);
      setChats(cfg.chats);
      setEnabled(cfg.enabled);
      setOutbox(rows);
    } catch (err) {
      push({
        kind: 'error',
        title: 'دریافت تنظیمات ناموفق بود',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [push]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = async (patch: { token?: string; chats?: RubikaChat[]; enabled?: boolean }, message: string) => {
    setBusy('save');
    try {
      await rubikaSave(patch);
      setTokenInput('');
      await reload();
      push({ kind: 'success', title: message });
    } catch (err) {
      push({ kind: 'error', title: 'ذخیره ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setBusy(null);
    }
  };

  const validateToken = async () => {
    if (!tokenInput.trim()) {
      push({ kind: 'error', title: 'توکن را وارد کنید' });
      return;
    }
    setBusy('validate');
    setDiagnostic(null);
    try {
      const res = await rubikaInvoke<{
        ok: boolean;
        error?: string;
        bot?: { title?: string; username?: string };
        detail?: { httpStatus: number; status: string | null; body: string | null; tokenLength: number };
      }>('validate', { token: tokenInput });

      const detail = res.detail;
      const debugLine = detail
        ? `پاسخ روبیکا: ${detail.status ?? '—'} · HTTP ${detail.httpStatus} · طول توکن: ${faNum(detail.tokenLength)}`
        : undefined;

      if (!res.ok) {
        setDiagnostic({ ok: false, text: [res.error ?? 'رد شد', debugLine, detail?.body].filter(Boolean).join('\n') });
        push({
          kind: 'error',
          title: 'روبیکا توکن را نپذیرفت',
          description: res.error ? `کد پاسخ: ${res.error}` : undefined,
        });
        return;
      }

      setDiagnostic({ ok: true, text: [debugLine, detail?.body].filter(Boolean).join('\n') });
      push({
        kind: 'success',
        title: 'توکن معتبر است',
        description: res.bot?.title ? `ربات: ${res.bot.title}` : undefined,
      });
    } catch (err) {
      const code = err instanceof RubikaError ? err.code : null;
      const isAccess = code === 'missing_token' || code === 'invalid_token' || code === 'forbidden';
      setDiagnostic({
        ok: false,
        text: [`کد خطا: ${code ?? '—'}`, err instanceof Error ? err.message : String(err)].join('\n'),
      });
      push({
        kind: 'error',
        title: isAccess ? 'خطای دسترسی به سرور' : 'بررسی توکن ناموفق',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusy(null);
    }
  };

  const sendTest = async () => {
    setBusy('test');
    try {
      const res = await rubikaInvoke<{ ok: boolean; results?: { chat_id: string; ok: boolean; error?: string }[] }>('test');
      const failed = (res.results ?? []).filter((r) => !r.ok);
      if (res.ok) push({ kind: 'success', title: 'پیام آزمایشی ارسال شد' });
      else
        push({
          kind: 'error',
          title: 'ارسال آزمایشی ناموفق',
          description: failed.map((f) => f.error).filter(Boolean).slice(0, 2).join(' · ') || undefined,
        });
      await reload();
    } catch (err) {
      push({ kind: 'error', title: 'ارسال آزمایشی ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setBusy(null);
    }
  };

  const discover = async () => {
    setBusy('discover');
    try {
      const res = await rubikaInvoke<{ ok: boolean; chats?: typeof discovered }>('discover');
      setDiscovered(res.chats ?? []);
      if (!res.chats?.length) {
        push({
          kind: 'info',
          title: 'گفتگویی پیدا نشد',
          description: 'در روبیکا ربات را باز کنید و «شروع» یا یک پیام بفرستید، سپس دوباره تلاش کنید.',
        });
      }
    } catch (err) {
      push({ kind: 'error', title: 'دریافت شناسه‌ها ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setBusy(null);
    }
  };

  const flushOutbox = async () => {
    setBusy('flush');
    try {
      const res = await rubikaInvoke<{ ok: boolean; processed: number }>('flush');
      push({
        kind: res.processed > 0 ? 'success' : 'info',
        title: res.processed > 0 ? `${faNum(res.processed)} اعلان پردازش شد` : 'اعلان در انتظاری نبود',
      });
      await reload();
    } catch (err) {
      push({ kind: 'error', title: 'پردازش صف ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const ready = Boolean(config?.hasToken) && chats.length > 0;

  return (
    <div>
      <PageHeader
        title="اعلان‌ها در روبیکا"
        description="رویدادهای مهم پلتفرم از طریق ربات روبیکا برای مدیران ارسال می‌شود."
        actions={
          <Badge tone={config?.enabled && ready ? 'success' : 'neutral'} dot>
            {config?.enabled && ready ? 'فعال' : 'غیرفعال'}
          </Badge>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-[14px] font-bold text-ink">
                <Bot className="size-4 text-accent-soft" /> ربات روبیکا
              </h2>
              <div className="flex items-center gap-2 text-2xs text-ink-muted">
                <span>{enabled ? 'روشن' : 'خاموش'}</span>
                <Switch checked={enabled} onChange={setEnabled} label="فعال بودن اعلان‌ها" />
              </div>
            </div>

            <Field
              label="توکن ربات"
              hint={
                config?.hasToken
                  ? `توکن ذخیره شده است (پایان: ${config.tokenHint}). برای تغییر، توکن جدید را وارد کنید.`
                  : 'توکن را از BotFather در روبیکا بگیرید. فقط یک بار ارسال می‌شود و دیگر نمایش داده نمی‌شود.'
              }
            >
              <Input
                dir="ltr"
                type="password"
                autoComplete="off"
                placeholder={config?.hasToken ? 'ذخیره شده — برای تغییر وارد کنید' : 'BOT-TOKEN'}
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                className="font-mono text-[12px]"
              />
            </Field>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={validateToken} loading={busy === 'validate'}>
                بررسی توکن
              </Button>
              <Button
                size="sm"
                loading={busy === 'save'}
                onClick={() =>
                  save({ token: tokenInput || undefined, chats, enabled }, 'تنظیمات ربات ذخیره شد')
                }
              >
                ذخیره
              </Button>
              {config?.hasToken && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    try {
                      await rubikaClearToken();
                      setTokenInput('');
                      await reload();
                      push({ kind: 'success', title: 'توکن حذف شد' });
                    } catch (err) {
                      push({ kind: 'error', title: 'حذف ناموفق', description: err instanceof Error ? err.message : undefined });
                    }
                  }}
                >
                  حذف توکن
                </Button>
              )}
            </div>

            {diagnostic && (
              <Callout tone={diagnostic.ok ? 'success' : 'danger'} title={diagnostic.ok ? 'پاسخ روبیکا' : 'خطای روبیکا'} className="mt-4">
                <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-all font-mono text-[10px] leading-5" dir="ltr">
                  {diagnostic.text}
                </pre>
              </Callout>
            )}

            <Callout tone="neutral" className="mt-4">
              توکن در سرور نگهداری می‌شود و هرگز به مرورگر برنمی‌گردد؛ ارسال پیام با نقش سرویس انجام می‌شود.
            </Callout>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-[14px] font-bold text-ink">
                <BellRing className="size-4 text-accent-soft" /> گیرندگان
              </h2>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={discover} loading={busy === 'discover'} leftIcon={<RefreshCw className="size-3.5" />}>
                  دریافت شناسه‌ها
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Plus className="size-3.5" />}
                  onClick={() => setChats((prev) => [...prev, { chat_id: '', label: '' }])}
                >
                  افزودن دستی
                </Button>
              </div>
            </div>

            {chats.length === 0 ? (
              <p className="text-2xs leading-6 text-ink-muted">
                هنوز گیرنده‌ای ثبت نشده است. در روبیکا ربات را باز کنید و «شروع» را بزنید، سپس «دریافت شناسه‌ها» را
                انتخاب کنید.
              </p>
            ) : (
              <ul className="space-y-2">
                {chats.map((chat, index) => (
                  <li key={`${chat.chat_id}-${index}`} className="flex flex-col gap-2 rounded-xl border border-white/[0.07] p-2.5 sm:flex-row sm:items-center">
                    <Input
                      dir="ltr"
                      placeholder="chat_id"
                      value={chat.chat_id}
                      onChange={(e) =>
                        setChats((prev) => prev.map((c, i) => (i === index ? { ...c, chat_id: e.target.value } : c)))
                      }
                      className="h-9 font-mono text-[11px] sm:flex-1"
                    />
                    <Input
                      placeholder="برچسب (اختیاری)"
                      value={chat.label ?? ''}
                      onChange={(e) =>
                        setChats((prev) => prev.map((c, i) => (i === index ? { ...c, label: e.target.value } : c)))
                      }
                      className="h-9 text-[11px] sm:w-40"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="حذف گیرنده"
                      onClick={() => setChats((prev) => prev.filter((_, i) => i !== index))}
                    >
                      <Trash2 className="size-4 text-danger" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            {discovered.length > 0 && (
              <div className="mt-4 rounded-xl border border-accent/25 bg-accent/[0.05] p-3">
                <p className="mb-2 text-2xs font-medium text-accent-soft">گفتگوهای یافت‌شده</p>
                <ul className="space-y-1.5">
                  {discovered.map((d) => {
                    const already = chats.some((c) => c.chat_id === d.chat_id);
                    return (
                      <li key={d.chat_id} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="min-w-0 truncate font-mono text-ink-secondary" dir="ltr">
                          {d.chat_id}
                        </span>
                        <Button
                          size="sm"
                          variant={already ? 'ghost' : 'subtle'}
                          disabled={already}
                          leftIcon={already ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                          onClick={() => setChats((prev) => [...prev, { chat_id: d.chat_id, label: d.type }])}
                        >
                          {already ? 'افزوده شد' : 'افزودن'}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-3">
              <Button size="sm" onClick={() => save({ chats, enabled }, 'گیرندگان ذخیره شد')} loading={busy === 'save'}>
                ذخیره گیرندگان
              </Button>
              <Button size="sm" variant="secondary" onClick={sendTest} loading={busy === 'test'} leftIcon={<Send className="size-3.5" />}>
                ارسال پیام آزمایشی
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-3">
          <Card className="p-5">
            <h2 className="mb-2 flex items-center gap-2 font-display text-[14px] font-bold text-ink">
              <Send className="size-4 text-accent-soft" /> راه‌اندازی در چهار گام
            </h2>
            <ol className="space-y-2 text-[11px] leading-6 text-ink-secondary">
              <li>
                <span className="text-ink">۱.</span> در روبیکا به <span className="font-mono text-[10px] text-ink" dir="ltr">@BotFather</span>{' '}
                پیام بدهید و با گزینهٔ ساخت ربات، یک توکن بگیرید.
              </li>
              <li>
                <span className="text-ink">۲.</span> توکن را بالا وارد کنید، «بررسی توکن» و سپس «ذخیره» را بزنید.
              </li>
              <li>
                <span className="text-ink">۳.</span> ربات خود را در روبیکا باز کنید و «شروع» را بزنید تا گفتگو ساخته شود؛
                سپس «دریافت شناسه‌ها» را بزنید و گفتگو را اضافه کنید.
              </li>
              <li>
                <span className="text-ink">۴.</span> کلید فعال‌سازی را روشن کنید، «ذخیره گیرندگان» و در پایان «ارسال
                پیام آزمایشی» را بزنید.
              </li>
            </ol>
            <Callout tone="info" className="mt-3">
              اعلان‌ها برای این رویدادها ارسال می‌شود: درخواست احراز هویت جدید، ساخت قرارداد، تأیید الکترونیکی قرارداد و
              تکمیل قرارداد.
            </Callout>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-[14px] font-bold text-ink">صف ارسال</h2>
              <Button size="sm" variant="ghost" onClick={flushOutbox} loading={busy === 'flush'} leftIcon={<RefreshCw className="size-3.5" />}>
                ارسال موارد در انتظار
              </Button>
            </div>

            {outbox.length === 0 ? (
              <p className="text-2xs text-ink-muted">هنوز اعلانی ثبت نشده است.</p>
            ) : (
              <ul className="space-y-2">
                {outbox.map((row) => (
                  <li key={row.id} className="rounded-xl border border-white/[0.07] px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-ink">{EVENT_LABELS[row.event] ?? row.event}</span>
                      <Badge tone={STATUS_TONES[row.status]}>{STATUS_LABELS[row.status]}</Badge>
                    </div>
                    <p className="mt-1 text-[10px] text-ink-muted num">{faDateTime(row.created_at)}</p>
                    {row.error && (
                      <p className={cn('mt-1 break-all text-[10px]', row.status === 'failed' ? 'text-danger' : 'text-ink-muted')} dir="ltr">
                        {row.error}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
