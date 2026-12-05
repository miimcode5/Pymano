import React, { useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Logo } from '@/brand/Logo';
import { UserProfile } from '@/types';
import { Mail, Lock, User, CheckCircle2, ArrowRight } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    setTimeout(() => {
      setIsLoading(false);
      if (mode === 'forgot') {
        setMessage('لینک بازیابی رمز عبور به ایمیل شما ارسال شد.');
        return;
      }

      const user: UserProfile = {
        id: `usr-${Date.now()}`,
        email: email || 'user@peymano.ir',
        full_name: fullName || (mode === 'login' ? 'سروش کاویانی' : 'کاربر جدید پیمانو'),
        avatar_seed: `avatar-${Date.now()}`,
        role: 'user',
        created_at: new Date().toLocaleDateString('fa-IR'),
      };

      onLoginSuccess(user);
      onClose();
    }, 600);
  };

  const handleQuickLogin = (role: 'user' | 'super_admin') => {
    const user: UserProfile = {
      id: role === 'super_admin' ? 'usr-admin-master' : 'usr-9281-peymano-creator',
      email: role === 'super_admin' ? 'admin@peymano.ir' : 'designer@peymano.ir',
      full_name: role === 'super_admin' ? 'مدیر ارشد سامانه پیمانو' : 'سروش کاویانی (طراح)',
      avatar_seed: role === 'super_admin' ? 'admin-seed-999' : 'soroush-kaviani-seed-9281',
      role: role,
      created_at: '۱۴۰۵/۰۹/۰۱',
    };
    onLoginSuccess(user);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="sm">
      <div className="text-right space-y-5">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <Logo size={42} variant="orange" />
          </div>
          <h3 className="text-xl font-heading font-black text-[#F7F4F1]">
            {mode === 'login' && 'ورود به حساب کاربری پیمانو'}
            {mode === 'register' && 'ثبت‌نام و عضویت در پیمانو'}
            {mode === 'forgot' && 'بازیابی رمز عبور'}
          </h3>
          <p className="text-xs text-[#AAA19A]">
            {mode === 'login' && 'جهت دسترسی به قراردادها و پنل اختصاصی وارد شوید.'}
            {mode === 'register' && 'اطلاعات اولیه خود را وارد کرده و حساب کاربری بسازید.'}
            {mode === 'forgot' && 'ایمیل ثبت‌شده در سامانه را وارد نمایید.'}
          </p>
        </div>

        {/* Tab Switcher */}
        {mode !== 'forgot' && (
          <div className="flex rounded-xl bg-[#100F0E] p-1 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 rounded-lg font-bold transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-[#FF784D] text-[#100F0E]' : 'text-[#AAA19A]'
              }`}
            >
              ورود
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 py-2 rounded-lg font-bold transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-[#FF784D] text-[#100F0E]' : 'text-[#AAA19A]'
              }`}
            >
              ثبت‌نام جدید
            </button>
          </div>
        )}

        {message && (
          <div className="p-3 rounded-xl bg-[#35B982]/10 border border-[#35B982]/25 text-[#35B982] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1">نام و نام خانوادگی:</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: سروش کاویانی"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-3 py-2.5 text-xs text-[#F7F4F1] focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#AAA19A] mb-1">ایمیل یا نام کاربری:</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-3 py-2.5 text-xs text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#AAA19A]">رمز عبور:</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-[11px] text-[#FF784D] hover:underline"
                  >
                    فراموشی رمز؟
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-3 py-2.5 text-xs text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            isLoading={isLoading}
            className="w-full py-2.5 text-xs font-bold mt-2"
          >
            {mode === 'login' && 'ورود به سامانه'}
            {mode === 'register' && 'ایجاد حساب کاربری و شروع'}
            {mode === 'forgot' && 'ارسال لینک بازیابی'}
          </Button>
        </form>

        {mode === 'forgot' && (
          <button
            type="button"
            onClick={() => setMode('login')}
            className="text-xs text-[#AAA19A] hover:text-[#F7F4F1] flex items-center justify-center gap-1 w-full"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            بازگشت به صفحه ورود
          </button>
        )}

        {/* Quick Demo Login Switcher */}
        <div className="pt-3 border-t border-white/10 space-y-2 text-center">
          <span className="text-[10px] text-[#77706A] block">ورود سریع تستی (Demo Fast Login):</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleQuickLogin('user')}
              className="flex-1 py-1.5 px-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-[#AAA19A] hover:text-[#F7F4F1] transition-colors"
            >
              👤 ورود به عنوان طراح
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('super_admin')}
              className="flex-1 py-1.5 px-2 rounded-lg bg-[#FF784D]/10 hover:bg-[#FF784D]/20 border border-[#FF784D]/30 text-[11px] text-[#FF784D] font-bold transition-colors"
            >
              🛡️ ورود به عنوان مدیر ارشد
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
