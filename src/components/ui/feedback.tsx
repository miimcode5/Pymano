import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn, randomId } from '@/lib/utils';
import { Button } from './primitives';

/* -------------------------------- Toasts -------------------------------- */
type ToastKind = 'success' | 'error' | 'info' | 'warning';
interface ToastItem {
  id: string;
  kind: ToastKind;
  title: string;
  description?: string;
}

const ToastContext = createContext<{ push: (t: Omit<ToastItem, 'id'>) => void }>({ push: () => {} });

const icons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: TriangleAlert,
};
const toneOf: Record<ToastKind, string> = {
  success: 'text-ok',
  error: 'text-danger',
  info: 'text-[#8FD6F6]',
  warning: 'text-warn',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((t: Omit<ToastItem, 'id'>) => {
    const id = randomId();
    setItems((prev) => [...prev.slice(-2), { ...t, id }]);
    setTimeout(() => setItems((prev) => prev.filter((i) => i.id !== id)), 5200);
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex flex-col items-center gap-2 px-4 md:bottom-6 md:left-6 md:right-auto md:items-start">
        <AnimatePresence initial={false}>
          {items.map((item) => {
            const Icon = icons[item.kind];
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-white/10 bg-elevated/95 p-3.5 shadow-soft backdrop-blur"
              >
                <Icon className={cn('mt-0.5 size-[18px] shrink-0', toneOf[item.kind])} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-ink">{item.title}</p>
                  {item.description && <p className="mt-0.5 text-2xs leading-5 text-ink-secondary">{item.description}</p>}
                </div>
                <button
                  onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
                  className="text-ink-muted transition hover:text-ink"
                  aria-label="بستن"
                >
                  <X className="size-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

/* -------------------------------- Modal -------------------------------- */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const content = (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div
            className="absolute inset-0 bg-black/65 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 34, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26, mass: 0.85 }}
            className={cn(
              'relative z-10 w-full overflow-hidden rounded-t-3xl border border-white/10 bg-surface shadow-2xl sm:rounded-3xl',
              size === 'sm' ? 'sm:max-w-md' : size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-xl',
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] p-5">
              <div>
                <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
                {description && <p className="mt-1 text-[13px] leading-6 text-ink-secondary">{description}</p>}
              </div>
              <button onClick={onClose} className="rounded-lg p-1 text-ink-muted transition hover:bg-white/5 hover:text-ink" aria-label="بستن">
                <X className="size-5" />
              </button>
            </div>
            {children && <div className="max-h-[70vh] overflow-y-auto p-5">{children}</div>}
            {footer && <div className="flex items-center justify-end gap-2 border-t border-white/[0.07] bg-black/20 p-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  // Rendering into <body> keeps `position: fixed` honest: page transitions and
  // card lifts create transform/filter ancestors that would otherwise trap it.
  return typeof document === 'undefined' ? content : createPortal(content, document.body);
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'تأیید',
  loading,
  destructive,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  loading?: boolean;
  destructive?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            انصراف
          </Button>
          <Button variant={destructive ? 'destructive' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}

/* ------------------------------ Callout -------------------------------- */
export function Callout({
  tone = 'info',
  title,
  children,
  icon,
  className,
}: {
  tone?: 'info' | 'success' | 'warning' | 'danger' | 'neutral' | 'accent';
  title?: string;
  children?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  const map = {
    info: 'border-[#57B8E4]/25 bg-[#57B8E4]/[0.07] text-[#A7DDF6]',
    success: 'border-ok/25 bg-ok/[0.07] text-[#8CE7C3]',
    warning: 'border-warn/25 bg-warn/[0.07] text-[#F6D287]',
    danger: 'border-danger/25 bg-danger/[0.07] text-[#F4A7A3]',
    neutral: 'border-white/10 bg-white/[0.03] text-ink-secondary',
    accent: 'border-accent/25 bg-accent/[0.07] text-accent-soft',
  } as const;
  return (
    <div className={cn('flex items-start gap-3 rounded-2xl border p-4 text-[13px] leading-6', map[tone], className)}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0">
        {title && <p className="mb-0.5 font-medium text-ink">{title}</p>}
        <div className="text-ink-secondary">{children}</div>
      </div>
    </div>
  );
}
