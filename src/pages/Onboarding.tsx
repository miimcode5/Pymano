import { motion } from 'framer-motion';
import { ArrowLeft, IdCard, Sparkles, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brand } from '@/components/brand/Brand';
import { Callout, useToast } from '@/components/ui/feedback';
import { PixelAvatar } from '@/components/ui/display';
import { Button, Checkbox, Field, Input, Progress, Select } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { upsertIdentity, updateProfile } from '@/lib/api';
import { CONSENT_VERSION } from '@/lib/constants';
import { digitsOnly } from '@/lib/utils';

const steps = [
  { key: 'basic', title: 'اطلاعات پایه', icon: UserRound },
  { key: 'identity', title: 'اطلاعات هویتی', icon: IdCard },
];

export default function Onboarding() {
  const { user, profile, session, displayName, refresh } = useAuth();
  const navigate = useNavigate();
  const { push } = useToast();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);

  const [firstName, setFirstName] = useState(profile?.first_name ?? '');
  const [lastName, setLastName] = useState(profile?.last_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [city, setCity] = useState(profile?.city ?? '');

  const [legalFirst, setLegalFirst] = useState('');
  const [legalLast, setLegalLast] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [idType, setIdType] = useState<'national_id' | 'passport' | 'other'>('national_id');
  const [idNumber, setIdNumber] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const advanced = () => {
    setError(null);
    if (!firstName.trim() || !lastName.trim()) {
      setError('نام و نام خانوادگی را کامل کنید.');
      return;
    }
    if (phone && digitsOnly(phone).length < 10) {
      setError('شماره موبایل معتبر نیست.');
      return;
    }
    setStep(1);
  };

  const finish = async () => {
    if (!user) return;
    setError(null);
    if (!legalFirst.trim() || !legalLast.trim()) {
      setError('نام حقوقی کامل خود را وارد کنید.');
      return;
    }
    if (!birthDate) {
      setError('تاریخ تولد الزامی است.');
      return;
    }
    if (nationalId && digitsOnly(nationalId).length !== 10) {
      setError('کد ملی باید ۱۰ رقم باشد.');
      return;
    }
    if (!consent) {
      setError('برای ادامه باید رضایت خود را برای پردازش اطلاعات هویتی اعلام کنید.');
      return;
    }
    setLoading(true);
    try {
      await updateProfile(user.id, {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone ? digitsOnly(phone) : null,
        city: city.trim() || null,
        avatar_seed: profile?.avatar_seed ?? user.id,
        onboarding_completed: true,
      });
      await upsertIdentity(user.id, {
        legal_first_name: legalFirst.trim(),
        legal_last_name: legalLast.trim(),
        birth_date: birthDate,
        national_id: nationalId ? digitsOnly(nationalId) : null,
        id_type: idType,
        id_number: idNumber.trim() || null,
        address: address.trim() || null,
        postal_code: postalCode ? digitsOnly(postalCode) : null,
        phone: phone ? digitsOnly(phone) : null,
        consent_version: CONSENT_VERSION,
        consent_at: new Date().toISOString(),
      });
      await refresh();
      push({ kind: 'success', title: 'پروفایل شما آماده است', description: 'اکنون می‌توانید قرارداد بسازید.' });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره اطلاعات ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-white/[0.06]">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          <Brand size="sm" />
          <button onClick={() => navigate('/dashboard')} className="text-2xs text-ink-muted transition hover:text-ink">
            بعداً تکمیل می‌کنم
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <p className="mb-2 text-2xs font-medium text-accent-soft">خوش آمدید {displayName}</p>
          <h1 className="font-display text-2xl font-bold text-ink">بیایید پروفایل شما را آماده کنیم</h1>
          <p className="mt-2 text-[13px] leading-7 text-ink-secondary">
            این اطلاعات برای ساخت قرارداد و احراز هویت استفاده می‌شود. اطلاعات هویتی شما از پروفایل عمومی جدا
            نگهداری می‌شود و فقط کارشناسان مجاز به آن دسترسی دارند.
          </p>
        </motion.div>

        <div className="mb-6 flex items-center gap-3">
          {steps.map((s, i) => (
            <div key={s.key} className="flex flex-1 items-center gap-2">
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-xl border ${
                  i <= step ? 'border-accent/40 bg-accent/15 text-accent-soft' : 'border-white/10 bg-white/[0.03] text-ink-muted'
                }`}
              >
                <s.icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-[12px] ${i <= step ? 'text-ink' : 'text-ink-muted'}`}>{s.title}</p>
                <Progress value={i < step ? 100 : i === step ? 50 : 0} className="mt-1.5" />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-3xl border border-white/[0.07] bg-card/80 p-5 shadow-card md:p-7">
          {step === 0 ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3">
                <PixelAvatar seed={profile?.avatar_seed ?? user?.id ?? 'peymano'} config={profile?.avatar_config} size={52} ring />
                <div>
                  <p className="text-[13px] font-medium text-ink">آواتار پیکسلی اختصاصی شما</p>
                  <p className="mt-0.5 text-2xs leading-5 text-ink-muted">
                    این آواتار به‌صورت قطعی از شناسه حساب شما ساخته می‌شود و صرفاً تزئینی است.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="نام" required>
                  <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="نام" />
                </Field>
                <Field label="نام خانوادگی" required>
                  <Input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="نام خانوادگی" />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="شماره موبایل" hint="برای هماهنگی قرارداد">
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09120000000" inputMode="tel" dir="ltr" className="text-left" />
                </Field>
                <Field label="شهر">
                  <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="مثلاً تهران" />
                </Field>
              </div>

              <Field label="ایمیل حساب">
                <Input value={session?.user.email ?? ''} readOnly dir="ltr" className="text-left opacity-70" />
              </Field>

              {error && <Callout tone="danger">{error}</Callout>}

              <div className="flex justify-end pt-2">
                <Button onClick={advanced} rightIcon={<ArrowLeft className="size-4" />}>
                  ادامه
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <Callout tone="info" title="چرا این اطلاعات را می‌گیریم؟">
                نام حقوقی، تاریخ تولد و شماره شناسایی برای تطبیق هویت شما با مدرک بارگذاری‌شده استفاده می‌شود.
                فقط کارشناس احراز هویت پیمانو به این اطلاعات دسترسی دارد و طرف دیگر قرارداد آن را نمی‌بیند.
              </Callout>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="نام (مطابق مدرک)" required>
                  <Input value={legalFirst} onChange={(e) => setLegalFirst(e.target.value)} placeholder="نام حقوقی" />
                </Field>
                <Field label="نام خانوادگی (مطابق مدرک)" required>
                  <Input value={legalLast} onChange={(e) => setLegalLast(e.target.value)} placeholder="نام خانوادگی حقوقی" />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="تاریخ تولد" required hint="میلادی">
                  <Input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} dir="ltr" className="text-left" />
                </Field>
                <Field label="کد ملی" hint="۱۰ رقم">
                  <Input value={nationalId} onChange={(e) => setNationalId(e.target.value)} placeholder="0012345678" inputMode="numeric" dir="ltr" className="text-left num" />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="نوع مدرک شناسایی" required>
                  <Select value={idType} onChange={(e) => setIdType(e.target.value as typeof idType)}>
                    <option value="national_id">کارت ملی</option>
                    <option value="passport">گذرنامه</option>
                    <option value="other">سایر مدارک عکس‌دار</option>
                  </Select>
                </Field>
                <Field label="شماره مدرک">
                  <Input value={idNumber} onChange={(e) => setIdNumber(e.target.value)} placeholder="شماره مدرک" dir="ltr" className="text-left num" />
                </Field>
              </div>

              <Field label="نشانی">
                <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="نشانی محل سکونت" />
              </Field>
              <Field label="کد پستی">
                <Input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="۱۰ رقم" inputMode="numeric" dir="ltr" className="text-left num" />
              </Field>

              <Checkbox
                checked={consent}
                onChange={setConsent}
                label={`رضایت می‌دهم اطلاعات هویتی من برای بررسی احراز هویت پردازش شود (نسخه ${CONSENT_VERSION}).`}
                description="می‌توانید بعداً درخواست حذف اطلاعات را ثبت کنید؛ در صورت وجود الزام قانونی، حذف با محدودیت انجام می‌شود."
              />

              {error && <Callout tone="danger">{error}</Callout>}

              <div className="flex items-center justify-between pt-2">
                <Button variant="ghost" onClick={() => setStep(0)}>
                  بازگشت
                </Button>
                <Button onClick={finish} loading={loading} leftIcon={<Sparkles className="size-4" />}>
                  ذخیره و ادامه
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
