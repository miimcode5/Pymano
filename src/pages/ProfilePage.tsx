import React, { useState } from 'react';
import { UserProfile, IdentityProfile } from '@/types';
import { PixelAvatar } from '@/components/common/PixelAvatar';
import { Button } from '@/components/common/Button';
import { PixelAvatarConfig } from '@/utils/avatarGenerator';
import { 
  User, 
  ShieldCheck, 
  Lock, 
  Save, 
  RotateCcw, 
  CheckCircle2, 
  Palette, 
  Sparkles,
  Mail,
  Phone,
  CreditCard,
  MapPin
} from 'lucide-react';

interface ProfilePageProps {
  currentUser: UserProfile;
  identityProfile: IdentityProfile;
  onUpdateUser: (updatedUser: UserProfile) => void;
  onUpdateIdentity: (updatedIdentity: IdentityProfile) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  currentUser,
  identityProfile,
  onUpdateUser,
  onUpdateIdentity,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'avatar' | 'security'>('profile');
  const [fullName, setFullName] = useState(currentUser.full_name);
  const [avatarSeed, setAvatarSeed] = useState(currentUser.avatar_seed);
  const [identityData, setIdentityData] = useState<IdentityProfile>(identityProfile);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Custom avatar live preview
  const [customAvatar, setCustomAvatar] = useState<Partial<PixelAvatarConfig>>({});

  const handleSaveProfile = () => {
    onUpdateUser({
      ...currentUser,
      full_name: fullName,
      avatar_seed: avatarSeed,
    });
    onUpdateIdentity(identityData);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const randomizeAvatar = () => {
    const newSeed = `avatar-seed-${Date.now()}`;
    setAvatarSeed(newSeed);
    setCustomAvatar({});
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 text-right font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-heading font-black text-[#F7F4F1]">
            تنظیمات حساب و پروفایل هویتی
          </h1>
          <p className="text-xs text-[#AAA19A] mt-1">
            مدیریت مشخصات حقوقی، آواتار اختصاصی پیکسلی و اعتبارسنجی مدارک
          </p>
        </div>

        {identityProfile.is_verified ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#35B982]/10 text-[#35B982] border border-[#35B982]/25 text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            هویت رسمی تایید شده است
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2B84B]/10 text-[#F2B84B] border border-[#F2B84B]/25 text-xs font-bold">
            در انتظار تکمیل احراز هویت
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl bg-[#171513] p-1 border border-white/10 text-xs max-w-md">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex-1 py-2 rounded-lg font-bold transition-colors cursor-pointer ${
            activeTab === 'profile' ? 'bg-[#FF784D] text-[#100F0E]' : 'text-[#AAA19A]'
          }`}
        >
          مشخصات قانونی
        </button>
        <button
          onClick={() => setActiveTab('avatar')}
          className={`flex-1 py-2 rounded-lg font-bold transition-colors cursor-pointer ${
            activeTab === 'avatar' ? 'bg-[#FF784D] text-[#100F0E]' : 'text-[#AAA19A]'
          }`}
        >
          سفارشی‌سازی آواتار پیکسلی
        </button>
      </div>

      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-[#35B982]/10 border border-[#35B982]/30 text-[#35B982] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>تغییرات با موفقیت ذخیره شد.</span>
        </div>
      )}

      {/* Tab 1: Profile & Legal Identity */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 space-y-4">
            <h3 className="font-heading font-bold text-base text-[#F7F4F1] pb-3 border-b border-white/10">
              اطلاعات عمومی حساب
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">نام نمایشی:</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">پست الکترونیک:</label>
                <input
                  type="email"
                  disabled
                  value={currentUser.email}
                  className="w-full bg-[#100F0E]/50 border border-white/5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#77706A] font-mono cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
                مشخصات حقوقی و هویتی
              </h3>
              {identityProfile.is_verified && (
                <div className="flex items-center gap-1 text-[11px] text-[#35B982]">
                  <Lock className="w-3.5 h-3.5" />
                  <span>قفل شده پس از احراز هویت</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">نام رسمی:</label>
                <input
                  type="text"
                  disabled={identityProfile.is_verified}
                  value={identityData.first_name}
                  onChange={(e) => setIdentityData({ ...identityData, first_name: e.target.value })}
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#F7F4F1] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:border-[#FF784D]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">نام خانوادگی رسمی:</label>
                <input
                  type="text"
                  disabled={identityProfile.is_verified}
                  value={identityData.last_name}
                  onChange={(e) => setIdentityData({ ...identityData, last_name: e.target.value })}
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#F7F4F1] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:border-[#FF784D]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">کد ملی ۱۰ رقمی:</label>
                <input
                  type="text"
                  disabled={identityProfile.is_verified}
                  maxLength={10}
                  value={identityData.national_id}
                  onChange={(e) => setIdentityData({ ...identityData, national_id: e.target.value })}
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:border-[#FF784D]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">تلفن همراه ثبت‌شده:</label>
                <input
                  type="tel"
                  disabled={identityProfile.is_verified}
                  value={identityData.phone}
                  onChange={(e) => setIdentityData({ ...identityData, phone: e.target.value })}
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:border-[#FF784D]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">نشانی محل سکونت / اقامتگاه قانونی:</label>
                <textarea
                  rows={2}
                  disabled={identityProfile.is_verified}
                  value={identityData.address || ''}
                  onChange={(e) => setIdentityData({ ...identityData, address: e.target.value })}
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl p-3 text-xs sm:text-sm text-[#F7F4F1] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:border-[#FF784D] resize-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              variant="primary"
              size="md"
              onClick={handleSaveProfile}
              icon={<Save className="w-4 h-4" />}
              className="px-8 shadow-glow"
            >
              ذخیره تغییرات پروفایل
            </Button>
          </div>
        </div>
      )}

      {/* Tab 2: Pixel Avatar Customization */}
      {activeTab === 'avatar' && (
        <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h3 className="font-heading font-bold text-lg text-[#F7F4F1]">
              سیستم تولید آواتار پیکسلی اختصاصی
            </h3>
            <p className="text-xs text-[#AAA19A]">
              این آواتار به شکل دترمینستیک با شناسه یکتای کاربری شما تولید می‌شود و در کنار قراردادها و پیام‌های شما نمایش می‌یابد.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-8 py-4">
            <div className="flex flex-col items-center gap-3">
              <PixelAvatar
                seed={avatarSeed}
                size={120}
                customConfig={customAvatar}
                className="border-2 border-[#FF784D]/40 shadow-glowLg"
              />
              <span className="text-[11px] font-mono text-[#AAA19A]">
                کد ژنتیک آواتار: {avatarSeed.slice(0, 14)}...
              </span>
            </div>

            <div className="flex-1 space-y-4 w-full">
              {/* Accessory picker */}
              <div>
                <label className="block text-xs font-bold text-[#AAA19A] mb-2">لوازم جانبی و سبک:</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'none', label: 'ساده' },
                    { id: 'glasses', label: 'عینک' },
                    { id: 'headband', label: 'هدبند' },
                    { id: 'beard', label: 'ریش' },
                  ].map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setCustomAvatar({ ...customAvatar, accessory: acc.id as any })}
                      className="p-2 rounded-xl bg-[#100F0E] border border-white/10 text-xs text-[#F7F4F1] hover:border-[#FF784D] transition-colors"
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={randomizeAvatar}
                  icon={<RotateCcw className="w-3.5 h-3.5" />}
                >
                  تولید تصادفی آواتار جدید
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSaveProfile}
                  icon={<Save className="w-3.5 h-3.5" />}
                >
                  تثبیت و ذخیره آواتار
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
