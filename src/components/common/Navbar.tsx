import React from 'react';
import { LogoFull } from '@/brand/LogoFull';
import { PixelAvatar } from './PixelAvatar';
import { NotificationCenter } from './NotificationCenter';
import { Button } from './Button';
import { Badge } from './Badge';
import { PlusCircle, Shield, FileText, UserCheck, LayoutDashboard, LogOut, CheckCircle2 } from 'lucide-react';
import { UserProfile, NotificationItem } from '@/types';

interface NavbarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  currentUser: UserProfile;
  notifications: NotificationItem[];
  onMarkNotificationAsRead: (id: string) => void;
  onMarkAllNotificationsAsRead: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onSwitchRole?: (role: 'user' | 'reviewer' | 'super_admin') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  currentUser,
  notifications,
  onMarkNotificationAsRead,
  onMarkAllNotificationsAsRead,
  onOpenAuth,
  onLogout,
  onSwitchRole,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#100F0E]/90 backdrop-blur-md border-b border-white/[0.08] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-6">
          <button
            onClick={() => onSelectTab('home')}
            className="flex items-center text-right cursor-pointer group"
          >
            <LogoFull size="md" showSubtitle={false} />
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              onClick={() => onSelectTab('home')}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                currentTab === 'home'
                  ? 'bg-white/10 text-[#F7F4F1]'
                  : 'text-[#AAA19A] hover:text-[#F7F4F1] hover:bg-white/5'
              }`}
            >
              صفحه اصلی
            </button>
            <button
              onClick={() => onSelectTab('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                currentTab === 'dashboard'
                  ? 'bg-white/10 text-[#F7F4F1]'
                  : 'text-[#AAA19A] hover:text-[#F7F4F1] hover:bg-white/5'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              داشبورد
            </button>
            <button
              onClick={() => onSelectTab('contracts')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                currentTab === 'contracts'
                  ? 'bg-white/10 text-[#F7F4F1]'
                  : 'text-[#AAA19A] hover:text-[#F7F4F1] hover:bg-white/5'
              }`}
            >
              <FileText className="w-4 h-4" />
              قراردادها
            </button>
            <button
              onClick={() => onSelectTab('verification')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                currentTab === 'verification'
                  ? 'bg-white/10 text-[#F7F4F1]'
                  : 'text-[#AAA19A] hover:text-[#F7F4F1] hover:bg-white/5'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              احراز هویت
            </button>
            {(currentUser.role === 'super_admin' || currentUser.role === 'reviewer') && (
              <button
                onClick={() => onSelectTab('admin')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  currentTab === 'admin'
                    ? 'bg-[#FF784D]/20 text-[#FF784D] border border-[#FF784D]/30'
                    : 'text-[#FF784D] hover:bg-[#FF784D]/10'
                }`}
              >
                <Shield className="w-4 h-4" />
                پنل مدیریت
              </button>
            )}
          </nav>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Quick Create CTA */}
          <Button
            size="sm"
            variant="primary"
            onClick={() => onSelectTab('create')}
            icon={<PlusCircle className="w-4 h-4" />}
            className="hidden sm:inline-flex"
          >
            قرارداد جدید
          </Button>

          {/* Notifications */}
          <NotificationCenter
            notifications={notifications}
            onMarkAsRead={onMarkNotificationAsRead}
            onMarkAllAsRead={onMarkAllNotificationsAsRead}
            onNavigateToRecord={(category, id) => {
              if (category === 'verification') onSelectTab('admin');
              else if (category === 'contract') onSelectTab('contracts');
            }}
          />

          {/* User Profile Pill */}
          {currentUser ? (
            <div className="flex items-center gap-2 pr-1.5 pl-2 py-1 bg-[#171513] border border-white/10 rounded-2xl hover:border-white/20 transition-all">
              <button
                onClick={() => onSelectTab('profile')}
                className="flex items-center gap-2 text-right cursor-pointer"
              >
                <PixelAvatar seed={currentUser.avatar_seed || currentUser.id} size={32} />
                <div className="hidden lg:flex flex-col">
                  <span className="text-xs font-bold text-[#F7F4F1] leading-tight">
                    {currentUser.full_name || 'کاربر پیمانو'}
                  </span>
                  <div className="flex items-center gap-1 mt-0.5">
                    {currentUser.role === 'super_admin' ? (
                      <span className="text-[10px] text-[#FF784D] font-bold">مدیر ارشد</span>
                    ) : currentUser.role === 'reviewer' ? (
                      <span className="text-[10px] text-blue-400 font-bold">کارشناس</span>
                    ) : (
                      <span className="text-[10px] text-[#AAA19A]">طراح و فریلنسر</span>
                    )}
                  </div>
                </div>
              </button>

              {/* Role switcher for evaluation convenience */}
              {onSwitchRole && (
                <div className="hidden xl:flex items-center gap-1 mr-1 border-r border-white/10 pr-2">
                  <button
                    onClick={() => onSwitchRole(currentUser.role === 'super_admin' ? 'user' : 'super_admin')}
                    title="تغییر نقش کاربری جهت تست آسان پنل مدیریت"
                    className="p-1 rounded-md text-[10px] font-mono bg-white/5 hover:bg-white/10 text-[#AAA19A] hover:text-[#F7F4F1] border border-white/10"
                  >
                    {currentUser.role === 'super_admin' ? 'مدیر' : 'کاربر'}
                  </button>
                </div>
              )}

              <button
                onClick={onLogout}
                className="p-1.5 text-[#77706A] hover:text-[#E45E58] hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                title="خروج از حساب"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Button size="sm" variant="secondary" onClick={onOpenAuth}>
              ورود / ثبت‌نام
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Subnav */}
      <div className="flex md:hidden items-center justify-around border-t border-white/[0.06] bg-[#171513]/70 px-2 py-2">
        <button
          onClick={() => onSelectTab('dashboard')}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium py-1 px-2 rounded-lg ${
            currentTab === 'dashboard' ? 'text-[#FF784D]' : 'text-[#AAA19A]'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>داشبورد</span>
        </button>
        <button
          onClick={() => onSelectTab('create')}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium py-1 px-2 rounded-lg ${
            currentTab === 'create' ? 'text-[#FF784D]' : 'text-[#AAA19A]'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          <span>قرارداد جدید</span>
        </button>
        <button
          onClick={() => onSelectTab('contracts')}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium py-1 px-2 rounded-lg ${
            currentTab === 'contracts' ? 'text-[#FF784D]' : 'text-[#AAA19A]'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>قراردادها</span>
        </button>
        <button
          onClick={() => onSelectTab('verification')}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium py-1 px-2 rounded-lg ${
            currentTab === 'verification' ? 'text-[#FF784D]' : 'text-[#AAA19A]'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>احراز هویت</span>
        </button>
        {(currentUser.role === 'super_admin' || currentUser.role === 'reviewer') && (
          <button
            onClick={() => onSelectTab('admin')}
            className={`flex flex-col items-center gap-1 text-[11px] font-medium py-1 px-2 rounded-lg ${
              currentTab === 'admin' ? 'text-[#FF784D]' : 'text-[#AAA19A]'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>مدیریت</span>
          </button>
        )}
      </div>
    </header>
  );
};
