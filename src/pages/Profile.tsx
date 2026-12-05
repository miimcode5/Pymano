import { KeyRound, LogOut, Lock, Palette, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLink } from '@/components/layout/AppShell';
import { Callout, ConfirmDialog, useToast } from '@/components/ui/feedback';
import { PageHeader, PixelAvatar, VerificationStatusBadge } from '@/components/ui/display';
import { Badge, Button, Card, Field, Input, Separator } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { getIdentity, updateProfile, upsertIdentity } from '@/lib/api';
import { requestOtp, verifyOtp } from '@/lib/sms';
import { supabase } from '@/lib/supabase';
import type { IdentityProfile } from '@/lib/types';
import { faDate, faDateTime, normalizePhone } from '@/lib/utils';

export default function Profile() {
  const { user, profile, verification, displayName, isAdmin, signOut, refresh } = useAuth();
  const { push } = useToast();

  const [firstName, setFirstName] = useState(profile?.first_name ?? '');
  const [lastName, setLastName] = useState(profile?.last_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [city, setCity] = useState(profile?.city ?? '');
  const [identity, setIdentity] = useState<IdentityProfile | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingIdentity, setSavingIdentity] = useState(false);
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [paletteIndex, setPaletteIndex] = useState(profile?.avatar_config?.palette ?? 0);
  const [deleting, setDeleting] = useState(false);
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState('');
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!user) return;
    getIdentity(user.id).then(setIdentity);
  }, [user]);

  useEffect(() => {
    setFirstName(profile?.first_name ?? '');
    setLastName(profile?.last_name ?? '');
    setPhone(profile?.phone ?? '');
    setCity(profile?.city ?? '');
    setPaletteIndex(profile?.avatar_config?.palette ?? 0);
  }, [profile]);

  const status = verification?.status ?? profile?.identity_status ?? 'not_started';
  const identityLocked = Boolean(identity?.consent_at) || status === 'approved' || ['submitted', 'under_review'].includes(status);

  const saveProfile = async () => {
    if (!user) return;
    setSavingProfile(true);
    try {
      await updateProfile(user.id, {
        first_name: firstName.trim() || null,
        last_name: lastName.trim() || null,
        phone: phone.trim() || null,
        city: city.trim() || null,
        avatar_config: { palette: paletteIndex, accessories: 0, eyes: 0, mouth: 0 },
      });
      await refresh();
      push({ kind: 'success', title: 'پروفایل به‌روزرسانی شد' });
    } catch (err) {
      push({ kind: 'error', title: 'ذخیره ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setSavingProfile(false);
    }
  };

  const startPhoneVerification = async () => {
    if (!user) return;
    setPhoneBusy(true);
    try {
      const normalized = normalizePhone(phone);
      if (!normalized) throw new Error('شماره موبایل معتبر نیست. نمونه درست: ۰۹۱۲۱۲۳۴۵۶۷');
      await requestOtp(phone, 'verify_phone');
      setPhoneOtpSent(true);
      setPhoneOtp('');
      push({ kind: 'success', title: 'کد تأیید ارسال شد', description: 'کد ۶ رقمی پیامک‌شده را وارد کنید.' });
    } catch (err) {
      push({ kind: 'error', title: 'ارسال کد ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setPhoneBusy(false);
    }
  };

  const confirmPhoneVerification = async () => {
    if (!user) return;
    setPhoneBusy(true);
    try {
      await verifyOtp(phone, 'verify_phone', phoneOtp.trim());
      setPhoneOtpSent(false);
      setPhoneOtp('');
      await refresh();
      push({ kind: 'success', title: 'شماره موبایل تأیید شد' });
    } catch (err) {
      push({ kind: 'error', title: 'تأیید ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setPhoneBusy(false);
    }
  };

  const saveIdentity = async () => {
    if (!user || !identity) return;
    setSavingIdentity(true);
    try {
      await upsertIdentity(user.id, {
        legal_first_name: identity.legal_first_name,
        legal_last_name: identity.legal_last_name,
        birth_date: identity.birth_date,
        national_id: identity.national_id,
        id_type: identity.id_type,
        id_number: identity.id_number,
        address: identity.address,
        postal_code: identity.postal_code,
      });
      push({ kind: 'success', title: 'اطلاعات هویتی ذخیره شد' });
      await refresh();
    } catch (err) {
      push({ kind: 'error', title: 'ذخیره ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setSavingIdentity(false);
    }
  };

  const changePassword = async () => {
    if (password.length < 8) {
      push({ kind: 'error', title: 'رمز عبور کوتاه است', description: 'حداقل ۸ کاراکتر لازم است.' });
      return;
    }
    if (password !== password2) {
      push({ kind: 'error', title: 'تکرار رمز مطابقت ندارد' });
      return;
    }
    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSavingPassword(false);
    if (error) {
      push({ kind: 'error', title: 'تغییر رمز ناموفق', description: error.message });
    } else {
      setPassword('');
      setPassword2('');
      push({ kind: 'success', title: 'رمز عبور تغییر کرد' });
    }
  };

  const requestDeletion = async () => {
    if (!user) return;
    setDeleting(true);
    try {
      const { error } = await supabase.rpc('request_data_deletion');
      if (error) throw error;
      push({
        kind: 'success',
        title: 'درخواست حذف ثبت شد',
        description: 'درخواست شما برای بررسی به مدیران ارسال شد. تا زمان بررسی، داده‌ها حفظ می‌شوند.',
      });
      setConfirmDelete(false);
    } catch (err) {
      push({ kind: 'error', title: 'ثبت درخواست ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="پروفایل"
        description="اطلاعات پایه، اطلاعات هویتی و امنیت حساب خود را مدیریت کنید."
        actions={isAdmin ? <AdminLink /> : undefined}
      />

      <div className="space-y-4">
        {/* Identity card */}
        <Card className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <PixelAvatar seed={profile?.avatar_seed ?? user?.id ?? 'peymano'} config={{ palette: paletteIndex }} size={60} ring />
              <div>
                <p className="font-display text-base font-bold text-ink">{displayName}</p>
                <p className="text-[11px] text-ink-muted" dir="ltr">{profile?.email ?? user?.email}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <VerificationStatusBadge status={status} />
                  {isAdmin && <Badge tone="accent">مدیر پیمانو</Badge>}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPaletteIndex((paletteIndex + 1) % 6)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-2xs text-ink-secondary transition hover:border-white/20 hover:text-ink"
              >
                <Palette className="size-3.5" /> تغییر رنگ آواتار
              </button>
              <Link to="/verification">
                <Button size="sm" variant="secondary" leftIcon={<ShieldCheck className="size-3.5" />}>
                  احراز هویت
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        {/* Basic info */}
        <Card className="p-5">
          <h2 className="mb-4 font-display text-[15px] font-bold text-ink">اطلاعات پایه</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="نام">
              <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </Field>
            <Field label="نام خانوادگی">
              <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </Field>
            <Field
              label="شماره موبایل"
              hint={
                profile?.phone_verified_at
                  ? undefined
                  : 'برای دریافت اطلاع‌رسانی قراردادها و ورود پیامکی، شماره را تأیید کنید.'
              }
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" className="text-left num" />
                  {profile?.phone_verified_at ? (
                    <Badge tone="success" dot>
                      تأییدشده
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      type="button"
                      loading={phoneBusy && !phoneOtpSent}
                      onClick={startPhoneVerification}
                      className="shrink-0"
                    >
                      تأیید با پیامک
                    </Button>
                  )}
                </div>
                {phoneOtpSent && !profile?.phone_verified_at && (
                  <div className="flex items-center gap-2">
                    <Input
                      value={phoneOtp}
                      onChange={(e) => setPhoneOtp(e.target.value.replace(/[^0-9۰-۹]/g, ''))}
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="کد ۶ رقمی"
                      className="text-center num tracking-[0.4em]"
                    />
                    <Button
                      size="sm"
                      type="button"
                      loading={phoneBusy && phoneOtpSent}
                      onClick={confirmPhoneVerification}
                      className="shrink-0"
                    >
                      تأیید کد
                    </Button>
                  </div>
                )}
              </div>
            </Field>
            <Field label="شهر">
              <Input value={city} onChange={(e) => setCity(e.target.value)} />
            </Field>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-[10px] text-ink-muted">آخرین به‌روزرسانی: {faDate(profile?.updated_at)}</p>
            <Button size="sm" loading={savingProfile} onClick={saveProfile}>
              ذخیره تغییرات
            </Button>
          </div>
        </Card>

        {/* Identity */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[15px] font-bold text-ink">اطلاعات هویتی</h2>
            {identityLocked && (
              <span className="inline-flex items-center gap-1 text-[10px] text-ink-muted">
                <Lock className="size-3" /> قفل شده پس از ارسال
              </span>
            )}
          </div>
          {identityLocked && (
            <Callout tone="info" className="mb-4">
              این اطلاعات پس از ارسال درخواست احراز هویت قابل ویرایش نیست. در صورت نیاز به اصلاح، از طریق
              پشتیبانی درخواست ارسال مجدد ثبت کنید.
            </Callout>
          )}
          {identity ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="نام حقوقی">
                  <Input value={identity.legal_first_name ?? ''} disabled={identityLocked} onChange={(e) => setIdentity({ ...identity, legal_first_name: e.target.value })} />
                </Field>
                <Field label="نام خانوادگی حقوقی">
                  <Input value={identity.legal_last_name ?? ''} disabled={identityLocked} onChange={(e) => setIdentity({ ...identity, legal_last_name: e.target.value })} />
                </Field>
                <Field label="تاریخ تولد">
                  <Input type="date" dir="ltr" className="text-left" value={identity.birth_date ?? ''} disabled={identityLocked} onChange={(e) => setIdentity({ ...identity, birth_date: e.target.value })} />
                </Field>
                <Field label="کد ملی">
                  <Input value={identity.national_id ?? ''} dir="ltr" className="text-left num" disabled={identityLocked} onChange={(e) => setIdentity({ ...identity, national_id: e.target.value })} />
                </Field>
                <Field label="شماره مدرک">
                  <Input value={identity.id_number ?? ''} dir="ltr" className="text-left num" disabled={identityLocked} onChange={(e) => setIdentity({ ...identity, id_number: e.target.value })} />
                </Field>
                <Field label="نشانی">
                  <Input value={identity.address ?? ''} disabled={identityLocked} onChange={(e) => setIdentity({ ...identity, address: e.target.value })} />
                </Field>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <p className="text-[10px] text-ink-muted">
                  {identity.consent_at ? `رضایت ثبت‌شده در ${faDateTime(identity.consent_at)}` : 'رضایت ثبت نشده'}
                </p>
                <Button size="sm" variant="secondary" loading={savingIdentity} disabled={identityLocked} onClick={saveIdentity}>
                  ذخیره اطلاعات هویتی
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center">
              <p className="text-[12px] text-ink-muted">اطلاعات هویتی شما هنوز ثبت نشده است.</p>
              <Button className="mt-3" size="sm" onClick={() => window.location.assign('/onboarding')}>
                تکمیل اطلاعات هویتی
              </Button>
            </div>
          )}
        </Card>

        {/* Security */}
        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-2 font-display text-[15px] font-bold text-ink">
            <KeyRound className="size-4 text-ink-muted" /> امنیت حساب
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="رمز عبور جدید">
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="حداقل ۸ کاراکتر" />
            </Field>
            <Field label="تکرار رمز جدید">
              <Input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} placeholder="تکرار رمز" />
            </Field>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-[10px] text-ink-muted">نشست شما با توکن امن و قابل تمدید مدیریت می‌شود.</p>
            <Button size="sm" loading={savingPassword} onClick={changePassword}>
              تغییر رمز
            </Button>
          </div>
        </Card>

        {/* Privacy / data */}
        <Card className="p-5">
          <h2 className="mb-2 font-display text-[15px] font-bold text-ink">حریم خصوصی و داده‌ها</h2>
          <p className="text-[12px] leading-6 text-ink-secondary">
            مدارک هویتی و ویدیوهای شما در فضای خصوصی ذخیره می‌شوند و فقط کارشناسان مجاز احراز هویت به آن‌ها
            دسترسی دارند. مدت نگهداری پیش‌فرض ۱۸۰ روز پس از پایان فرآیند بررسی است، مگر الزام قانونی (Legal Hold)
            وجود داشته باشد.
          </p>
          <Separator className="my-4" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[12px] text-ink">درخواست حذف داده‌های هویتی</p>
              <p className="text-[10px] text-ink-muted">درخواست شما توسط مدیر بررسی و در سوابق ثبت می‌شود.</p>
            </div>
            <Button size="sm" variant="outline" leftIcon={<Trash2 className="size-3.5" />} onClick={() => setConfirmDelete(true)}>
              ثبت درخواست
            </Button>
          </div>
        </Card>

        <div className="flex justify-end pb-4">
          <Button variant="ghost" leftIcon={<LogOut className="size-4" />} onClick={signOut}>
            خروج از حساب
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={requestDeletion}
        title="درخواست حذف داده‌های هویتی"
        description="این درخواست بلافاصله حذف نمی‌کند؛ ابتدا توسط مدیر بررسی می‌شود. اگر الزام قانونی وجود داشته باشد، حذف به تعویق می‌افتد."
        confirmLabel="ثبت درخواست"
        loading={deleting}
        destructive
      />
    </div>
  );
}
