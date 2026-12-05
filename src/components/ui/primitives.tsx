import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ------------------------------- Button ------------------------------- */
type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'subtle';
type Size = 'sm' | 'md' | 'lg' | 'icon';

const variants: Record<Variant, string> = {
  primary:
    'sheen bg-gradient-to-l from-accent to-accent-soft text-[#1B0E07] font-semibold shadow-glow hover:brightness-[1.06] active:brightness-95',
  secondary:
    'bg-elevated text-ink border border-white/10 hover:bg-[#312a25] hover:border-white/[0.14]',
  outline: 'bg-transparent text-ink border border-white/[0.14] hover:bg-white/[0.05]',
  ghost: 'bg-transparent text-ink-secondary hover:text-ink hover:bg-white/[0.05]',
  destructive: 'bg-danger/90 text-white hover:bg-danger border border-danger/40',
  subtle: 'sheen bg-accent/12 text-accent-soft border border-accent/20 hover:bg-accent/18',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px] rounded-xl gap-1.5',
  md: 'h-11 px-5 text-sm rounded-2xl gap-2',
  lg: 'h-[52px] px-7 text-[15px] rounded-2xl gap-2.5',
  icon: 'h-10 w-10 rounded-xl justify-center',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', loading, fullWidth, leftIcon, rightIcon, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap font-sans transition-all duration-200 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-45',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
});

/* -------------------------------- Field -------------------------------- */
export function Label({ children, required, htmlFor, hint }: { children: ReactNode; required?: boolean; htmlFor?: string; hint?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary">
      {children}
      {required && <span className="text-accent">*</span>}
      {hint && <span className="text-2xs font-normal text-ink-muted">{hint}</span>}
    </label>
  );
}

export function Field({
  label,
  required,
  error,
  hint,
  htmlFor,
  children,
  className,
  counter,
}: {
  label?: string;
  required?: boolean;
  error?: string | null;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
  counter?: string;
}) {
  return (
    <div className={cn('w-full', className)}>
      {label && (
        <div className="flex items-baseline justify-between">
          <Label required={required} htmlFor={htmlFor}>
            {label}
          </Label>
          {counter && <span className="mb-2 text-2xs text-ink-muted num">{counter}</span>}
        </div>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-2xs text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-2xs leading-5 text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

const controlBase =
  'w-full rounded-xl border bg-[#1B1815] px-3.5 text-sm text-ink placeholder:text-ink-muted/70 transition-all duration-150 border-white/[0.09] hover:border-white/[0.14] focus:border-accent/70 focus:bg-[#1F1B18] focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:opacity-50';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; icon?: ReactNode }>(
  function Input({ className, invalid, icon, ...props }, ref) {
    if (icon) {
      return (
        <div className="relative">
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted">{icon}</span>
          <input ref={ref} className={cn(controlBase, 'h-11 pr-10', invalid && 'border-danger/60', className)} {...props} />
        </div>
      );
    }
    return <input ref={ref} className={cn(controlBase, 'h-11', invalid && 'border-danger/60', className)} {...props} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ className, invalid, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(controlBase, 'min-h-[110px] resize-y py-3 leading-7', invalid && 'border-danger/60', className)}
        {...props}
      />
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  function Select({ className, invalid, children, ...props }, ref) {
    return (
      <div className="relative">
        <select
          ref={ref}
          className={cn(controlBase, 'h-11 appearance-none pl-9', invalid && 'border-danger/60', className)}
          {...props}
        >
          {children}
        </select>
        <svg className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  },
);

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  error,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  error?: string | null;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className={cn('flex cursor-pointer items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5 transition hover:border-white/[0.14]', disabled && 'opacity-60')}>
        <span
          className={cn(
            'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition',
            checked ? 'border-accent bg-accent text-[#1B0E07]' : 'border-white/20 bg-transparent',
          )}
        >
          {checked && (
            <svg viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.6">
              <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
        <input type="checkbox" className="sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className="text-[13px] leading-6 text-ink-secondary">
          <span className="text-ink">{label}</span>
          {description && <span className="mt-1 block text-2xs leading-5 text-ink-muted">{description}</span>}
        </span>
      </label>
      {error && <p className="mt-1.5 text-2xs text-danger">{error}</p>}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn('relative inline-flex h-6 w-11 items-center rounded-full transition-colors', checked ? 'bg-accent' : 'bg-white/15')}
    >
      <span className={cn('absolute size-[18px] rounded-full bg-white transition-all', checked ? 'right-1' : 'right-[26px]')} />
      {label && <span className="sr-only">{label}</span>}
    </button>
  );
}

/* -------------------------------- Badge -------------------------------- */
const tones = {
  neutral: 'bg-white/[0.06] text-ink-secondary border-white/[0.1]',
  info: 'bg-[#57B8E4]/12 text-[#8FD6F6] border-[#57B8E4]/25',
  success: 'bg-ok/12 text-[#6FE0B5] border-ok/25',
  warning: 'bg-warn/12 text-[#F6D287] border-warn/25',
  danger: 'bg-danger/12 text-[#F49A96] border-danger/25',
  accent: 'bg-accent/12 text-accent-soft border-accent/25',
};
export type Tone = keyof typeof tones;

export function Badge({ tone = 'neutral', children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-2xs font-medium', tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function Card({ className, children, onPointerMove, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'spotlight lift rounded-3xl border border-white/[0.07] bg-card/80 shadow-card backdrop-blur-[1px]',
        className,
      )}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
        onPointerMove?.(event);
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('size-5 animate-spin text-accent', className)} />;
}

export function Progress({ value, className, tone = 'accent' }: { value: number; className?: string; tone?: 'accent' | 'success' }) {
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]', className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-500', tone === 'accent' ? 'bg-gradient-to-l from-accent to-accent-soft' : 'bg-ok')}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Separator({ className }: { className?: string }) {
  return <div className={cn('h-px w-full bg-white/[0.07]', className)} />;
}
