import React, { useState, useRef, useEffect } from 'react';
import { Bell, Check, ExternalLink, ShieldCheck, FileText, UserPlus, Info } from 'lucide-react';
import { NotificationItem } from '@/types';
import { toPersianDigits } from '@/utils/formatters';

interface NotificationCenterProps {
  notifications: NotificationItem[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onNavigateToRecord?: (category: string, relatedId?: string) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onNavigateToRecord,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.isRead && !n.is_read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'verification':
        return <ShieldCheck className="w-4 h-4 text-[#35B982]" />;
      case 'contract':
        return <FileText className="w-4 h-4 text-[#FF784D]" />;
      case 'invitation':
        return <UserPlus className="w-4 h-4 text-blue-400" />;
      default:
        return <Info className="w-4 h-4 text-[#AAA19A]" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 rounded-xl bg-[#171513] hover:bg-[#201C19] border border-white/10 hover:border-white/20 text-[#AAA19A] hover:text-[#F7F4F1] transition-all cursor-pointer"
        aria-label="اعلان‌ها"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-[#FF784D] text-[#100F0E] text-[11px] font-black rounded-full flex items-center justify-center ring-2 ring-[#100F0E] animate-pulse font-mono">
            {toPersianDigits(unreadCount)}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-80 sm:w-96 bg-[#171513] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden text-right">
          {/* Header */}
          <div className="p-3.5 border-b border-white/10 flex items-center justify-between bg-[#201C19]/50">
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-sm text-[#F7F4F1]">اعلان‌های سیستم</span>
              {unreadCount > 0 && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FF784D]/15 text-[#FF784D] font-medium border border-[#FF784D]/25">
                  {toPersianDigits(unreadCount)} جدید
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={onMarkAllAsRead}
                className="text-xs text-[#FF784D] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                خواندن همه
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-[#77706A] text-xs">
                هیچ اعلانی ثبت نشده است.
              </div>
            ) : (
              notifications.map((item) => {
                const isRead = item.isRead || item.is_read;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      onMarkAsRead(item.id);
                      if (onNavigateToRecord && item.related_id) {
                        onNavigateToRecord(item.category, item.related_id);
                        setIsOpen(false);
                      }
                    }}
                    className={`p-3.5 transition-colors cursor-pointer flex items-start gap-3 hover:bg-white/[0.03] ${
                      !isRead ? 'bg-[#FF784D]/[0.04]' : ''
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-white/5 shrink-0 mt-0.5">
                      {getCategoryIcon(item.category)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold text-[#F7F4F1] truncate">{item.title}</h4>
                        {!isRead && <span className="w-2 h-2 rounded-full bg-[#FF784D] shrink-0" />}
                      </div>
                      <p className="text-xs text-[#AAA19A] mt-1 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                      <div className="flex items-center justify-between mt-2 pt-1">
                        <span className="text-[10px] text-[#77706A]">{toPersianDigits(item.created_at)}</span>
                        {item.related_id && (
                          <span className="text-[10px] text-[#FF784D] flex items-center gap-0.5 hover:underline">
                            مشاهده جزئیات
                            <ExternalLink className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
