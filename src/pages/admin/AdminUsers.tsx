import { LayoutTemplate, Search, ShieldCheck, Smartphone, UserCog, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog, Modal, useToast } from '@/components/ui/feedback';
import { EmptyState, PageHeader, Tabs } from '@/components/ui/display';
import { Badge, Button, Card, Field, Input, Select, Spinner, Switch, Textarea } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { adminSetLoginPhone, adminSetRole, adminUsers } from '@/lib/api';
import { ADMIN_ROLE_LABELS } from '@/lib/constants';
import { supabase } from '@/lib/supabase';
import type { ContractTemplate } from '@/lib/types';
import { faDate, faNum, prettyPhone } from '@/lib/utils';

type Row = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  login_phone?: string | null;
  created_at: string;
  identity_status: string;
  admin_roles?: { role: string }[];
};

export default function AdminUsers() {
  const { adminRole } = useAuth();
  const { push } = useToast();
  const [tab, setTab] = useState<'users' | 'templates'>('users');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState<ContractTemplate[]>([]);
  const [editing, setEditing] = useState<ContractTemplate | null>(null);
  const [draft, setDraft] = useState<{ title: string; description: string; category: string; is_active: boolean }>({ title: '', description: '', category: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [roleTarget, setRoleTarget] = useState<Row | null>(null);
  const [role, setRole] = useState('verification_reviewer');
  const [phoneTarget, setPhoneTarget] = useState<Row | null>(null);
  const [phoneDraft, setPhoneDraft] = useState('');
  const [savingPhone, setSavingPhone] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminUsers(search);
      setRows(data as unknown as Row[]);
    } catch (err) {
      setRows([]);
      push({
        kind: 'error',
        title: 'بارگذاری کاربران ناموفق',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [search, push]);

  const loadTemplates = useCallback(async () => {
    const { data } = await supabase.from('contract_templates').select('*').order('sort_order');
    setTemplates((data as ContractTemplate[]) ?? []);
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const assignRole = async () => {
    if (!roleTarget) return;
    try {
      await adminSetRole(roleTarget.id, role);
      push({ kind: 'success', title: 'نقش مدیر ثبت شد' });
      setRoleTarget(null);
      await loadUsers();
    } catch (err) {
      push({ kind: 'error', title: 'ثبت نقش ناموفق', description: err instanceof Error ? err.message : undefined });
    }
  };

  const saveLoginPhone = async () => {
    if (!phoneTarget) return;
    setSavingPhone(true);
    try {
      await adminSetLoginPhone(phoneTarget.id, phoneDraft);
      push({
        kind: 'success',
        title: phoneDraft.trim() ? 'شماره ورود مدیر ثبت شد' : 'شماره ورود حذف شد',
        description: phoneDraft.trim() ? 'این مدیر می‌تواند با شماره موبایل و رمز عبور وارد دروازه شود.' : undefined,
      });
      setPhoneTarget(null);
      await loadUsers();
    } catch (err) {
      push({ kind: 'error', title: 'ثبت شماره ورود ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setSavingPhone(false);
    }
  };

  const removeRole = async (row: Row) => {
    try {
      await adminSetRole(row.id, null);
      push({ kind: 'success', title: 'دسترسی مدیر حذف شد' });
      await loadUsers();
    } catch (err) {
      push({ kind: 'error', title: 'حذف دسترسی ناموفق', description: err instanceof Error ? err.message : undefined });
    }
  };

  const saveTemplate = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('contract_templates')
        .update({ title: draft.title, description: draft.description, category: draft.category, is_active: draft.is_active })
        .eq('id', editing.id);
      if (error) throw error;
      push({ kind: 'success', title: 'قالب به‌روزرسانی شد' });
      setEditing(null);
      await loadTemplates();
    } catch (err) {
      push({ kind: 'error', title: 'ذخیره ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setSaving(false);
    }
  };

  const toggleTemplate = async (tpl: ContractTemplate, active: boolean) => {
    const { error } = await supabase.from('contract_templates').update({ is_active: active }).eq('id', tpl.id);
    if (!error) {
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? { ...t, is_active: active } : t)));
      push({ kind: 'success', title: active ? 'قالب فعال شد' : 'قالب غیرفعال شد' });
    }
  };

  const isSuperAdmin = adminRole === 'super_admin';

  return (
    <div>
      <PageHeader title="کاربران و قالب‌ها" description="مدیریت دسترسی‌های مدیریتی و قالب‌های قرارداد." />

      <Tabs
        tabs={[
          { key: 'users', label: 'کاربران' },
          { key: 'templates', label: 'قالب‌ها' },
        ]}
        value={tab}
        onChange={(k) => setTab(k as 'users' | 'templates')}
        className="mb-4"
        size="sm"
      />

      {tab === 'users' && (
        <>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="sm:w-72">
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جست‌وجوی ایمیل یا نام" icon={<Search className="size-4" />} />
            </div>
            {!isSuperAdmin && <Badge tone="neutral">تغییر نقش فقط توسط مدیر ارشد</Badge>}
          </div>

          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Spinner />
            </div>
          ) : rows.length === 0 ? (
            <Card>
              <EmptyState icon={Users} title="کاربری یافت نشد" />
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-right">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[10px] text-ink-muted">
                      <th className="px-4 py-2.5 font-medium">کاربر</th>
                      <th className="px-4 py-2.5 font-medium">موبایل</th>
                      <th className="px-4 py-2.5 font-medium">احراز هویت</th>
                      <th className="px-4 py-2.5 font-medium">نقش مدیریتی</th>
                      <th className="px-4 py-2.5 font-medium">عضویت</th>
                      <th className="px-4 py-2.5 font-medium" />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const adminRow = row.admin_roles?.[0]?.role;
                      return (
                        <tr key={row.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]">
                          <td className="px-4 py-2.5">
                            <p className="text-[12px] text-ink">{[row.first_name, row.last_name].filter(Boolean).join(' ') || 'بدون نام'}</p>
                            <p className="text-[10px] text-ink-muted" dir="ltr">{row.email}</p>
                          </td>
                          <td className="px-4 py-2.5">
                            <p className="text-[10px] text-ink-secondary num" dir="ltr">{prettyPhone(row.login_phone ?? row.phone)}</p>
                            {row.login_phone && (
                              <span className="mt-1 inline-flex items-center gap-1 text-[9px] text-ok">
                                <Smartphone className="size-2.5" /> ورود مدیر
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            <Badge tone={row.identity_status === 'approved' ? 'success' : 'neutral'}>{row.identity_status}</Badge>
                          </td>
                          <td className="px-4 py-2.5">
                            {adminRow ? <Badge tone="accent">{ADMIN_ROLE_LABELS[adminRow] ?? adminRow}</Badge> : <span className="text-[10px] text-ink-muted">—</span>}
                          </td>
                          <td className="px-4 py-2.5 text-[10px] text-ink-muted">{faDate(row.created_at)}</td>
                          <td className="px-4 py-2.5">
                            {isSuperAdmin && (
                              <div className="flex gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  leftIcon={<UserCog className="size-3.5" />}
                                  onClick={() => {
                                    setRoleTarget(row);
                                    setRole(adminRow ?? 'verification_reviewer');
                                  }}
                                >
                                  نقش
                                </Button>
                                {adminRow && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    leftIcon={<Smartphone className="size-3.5" />}
                                    onClick={() => {
                                      setPhoneTarget(row);
                                      setPhoneDraft(row.login_phone ? prettyPhone(row.login_phone) : '');
                                    }}
                                  >
                                    شماره ورود
                                  </Button>
                                )}
                                {adminRow && (
                                  <Button size="sm" variant="ghost" onClick={() => removeRole(row)}>
                                    حذف
                                  </Button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

      {tab === 'templates' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((tpl) => (
            <Card key={tpl.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-ink">{tpl.title}</p>
                  <p className="mt-1 line-clamp-2 text-[10px] leading-5 text-ink-muted">{tpl.description}</p>
                </div>
                <Switch checked={tpl.is_active} onChange={(v) => toggleTemplate(tpl, v)} label="فعال" />
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Badge tone="neutral">{tpl.category}</Badge>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<LayoutTemplate className="size-3.5" />}
                  onClick={() => {
                    setEditing(tpl);
                    setDraft({ title: tpl.title, description: tpl.description, category: tpl.category, is_active: tpl.is_active });
                  }}
                >
                  ویرایش
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(roleTarget)}
        onClose={() => setRoleTarget(null)}
        title="تعیین نقش مدیریتی"
        description={roleTarget?.email}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRoleTarget(null)}>انصراف</Button>
            <Button onClick={assignRole} leftIcon={<ShieldCheck className="size-4" />}>ثبت نقش</Button>
          </>
        }
      >
        <Field label="نقش" hint="دسترسی‌ها توسط Supabase و سیاست‌های RLS اعمال می‌شوند">
          <Select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="super_admin">مدیر ارشد</option>
            <option value="verification_reviewer">کارشناس احراز هویت</option>
            <option value="support_admin">پشتیبانی</option>
          </Select>
        </Field>
      </Modal>

      <Modal
        open={Boolean(phoneTarget)}
        onClose={() => setPhoneTarget(null)}
        title="شماره ورود به پنل مدیریت"
        description={phoneTarget ? [phoneTarget.first_name, phoneTarget.last_name].filter(Boolean).join(' ') || phoneTarget.email : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPhoneTarget(null)}>انصراف</Button>
            <Button loading={savingPhone} onClick={saveLoginPhone} leftIcon={<Smartphone className="size-4" />}>
              ذخیره شماره
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field
            label="شماره موبایل"
            hint="با ۰۹ یا +98 وارد کنید. برای حذف دسترسی ورود با شماره، فیلد را خالی بگذارید."
          >
            <Input
              dir="ltr"
              inputMode="tel"
              className="text-left num"
              placeholder="0912 123 4567"
              value={phoneDraft}
              onChange={(e) => setPhoneDraft(e.target.value)}
            />
          </Field>
          <p className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-[10px] leading-6 text-ink-muted">
            بعد از ثبت، این مدیر می‌تواند در دروازه مدیریت با همین شماره و همان رمز عبور حساب خود وارد شود. رمز
            عبور تغییر نمی‌کند و شماره فقط برای ورود استفاده می‌شود؛ بررسی رمز در سرور انجام می‌گیرد.
          </p>
        </div>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="ویرایش قالب قرارداد"
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>انصراف</Button>
            <Button loading={saving} onClick={saveTemplate}>ذخیره</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="عنوان" required>
            <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </Field>
          <Field label="دسته‌بندی">
            <Input value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} />
          </Field>
          <Field label="توضیح">
            <Textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </Field>
          <label className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2.5">
            <span className="text-[12px] text-ink-secondary">نمایش در لیست قالب‌ها</span>
            <Switch checked={draft.is_active} onChange={(v) => setDraft({ ...draft, is_active: v })} />
          </label>
          <p className="text-[10px] leading-5 text-ink-muted">
            بندهای حقوقی هر قالب در جدول contract_template_versions ذخیره می‌شوند و در گام «شروط قرارداد» برای
            کاربر نمایش داده می‌شوند.
          </p>
        </div>
      </Modal>
    </div>
  );
}
