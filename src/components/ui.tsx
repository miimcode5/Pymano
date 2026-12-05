import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Loader2,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { useApp } from '../lib/app'
import { CONTRACT_STATUS_LABEL, STATUS_TONE, VERIFICATION_STATUS_LABEL } from '../lib/flow'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/* ---------------------------------------------------------------- Button */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'md' | 'sm'
  loading?: boolean
  icon?: LucideIcon
}

export function Button({ variant = 'primary', size = 'md', loading, icon: Icon, className, children, ...rest }: ButtonProps) {
  const variantClass = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    ghost: 'btn-ghost',
    danger: 'btn-danger',
  }[variant]
  return (
    <button
      className={cn(variantClass, size === 'sm' && 'btn-sm', className)}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon ? <Icon className="size-4" /> : null}
      {children}
    </button>
  )
}

/* ---------------------------------------------------------------- Fields */

export function Field({
  label,
  error,
  hint,
  required,
  children,
  className,
}: {
  label?: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('w-full', className)}>
      {label ? (
        <label className="label">
          {label}
          {required ? <span className="mr-1 text-accent">*</span> : null}
        </label>
      ) : null}
      {children}
      {hint && !error ? <p className="mt-1.5 text-[12px] text-muted">{hint}</p> : null}
      {error ? <p className="mt-1.5 text-[12.5px] text-danger">{error}</p> : null}
    </div>
  )
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('input', rest['aria-invalid'] ? 'input-error' : '', className)} {...rest} />
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('input min-h-[110px] resize-y leading-8', className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn('input appearance-none bg-[#141210] pl-4 pr-10', className)} {...rest}>
      {children}
    </select>
  )
}

/* ---------------------------------------------------------------- Badges */

type Tone = 'neutral' | 'pending' | 'ok' | 'danger' | 'warn' | 'accent'

const TONE_CLASS: Record<Tone, string> = {
  neutral: 'bg-white/[0.06] text-ink-2 border-white/10',
  pending: 'bg-[#6FA8FF]/12 text-[#9CC2FF] border-[#6FA8FF]/25',
  ok: 'bg-ok/12 text-[#7BE0B4] border-ok/25',
  danger: 'bg-danger/12 text-[#FFA6A1] border-danger/25',
  warn: 'bg-warn/12 text-[#FFD48A] border-warn/25',
  accent: 'bg-accent/12 text-accent-2 border-accent/30',
}

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn('badge border', TONE_CLASS[tone], className)}>{children}</span>
}

export function StatusBadge({ status }: { status: string }) {
  const label = CONTRACT_STATUS_LABEL[status as keyof typeof CONTRACT_STATUS_LABEL] ?? VERIFICATION_STATUS_LABEL[status as keyof typeof VERIFICATION_STATUS_LABEL] ?? status
  const tone = (STATUS_TONE[status] ?? 'neutral') as Tone
  return <Badge tone={tone}>{label}</Badge>
}

/* ---------------------------------------------------------------- Layout */

export function Card({ className, children, as: Tag = 'div' }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' }) {
  return <Tag className={cn('card p-5 sm:p-6', className)}>{children}</Tag>
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? <p className="mb-1.5 text-[12.5px] font-medium tracking-wide text-accent">{eyebrow}</p> : null}
        <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
        {description ? <p className="mt-1.5 max-w-2xl text-[13.5px] leading-7 text-ink-2">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'neutral',
}: {
  label: string
  value: ReactNode
  hint?: string
  icon: LucideIcon
  tone?: Tone
}) {
  return (
    <div className="card flex items-center justify-between gap-3 p-4">
      <div>
        <p className="text-[12.5px] text-muted">{label}</p>
        <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
        {hint ? <p className="mt-0.5 text-[11.5px] text-muted">{hint}</p> : null}
      </div>
      <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-2xl border', TONE_CLASS[tone])}>
        <Icon className="size-5" />
      </span>
    </div>
  )
}

/* ---------------------------------------------------------------- Stepper */

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="scroll-x flex items-center gap-2">
      {steps.map((step, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={step} className="flex shrink-0 items-center gap-2">
            <span
              className={cn(
                'flex size-7 items-center justify-center rounded-full border text-[12px] font-semibold transition-colors',
                done && 'border-accent/40 bg-accent/15 text-accent-2',
                active && 'border-accent bg-brand-line text-[#1a0d06]',
                !done && !active && 'border-white/[0.12] bg-white/[0.03] text-muted',
              )}
            >
              {done ? <Check className="size-3.5" /> : i + 1}
            </span>
            <span className={cn('text-[12.5px] whitespace-nowrap', active ? 'text-ink' : done ? 'text-ink-2' : 'text-muted')}>
              {step}
            </span>
            {i < steps.length - 1 ? <span className="h-px w-5 bg-white/[0.12]" /> : null}
          </li>
        )
      })}
    </ol>
  )
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
      <div className="h-full rounded-full bg-brand-line transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}

/* ---------------------------------------------------------------- States */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl2 border border-dashed border-white/10 px-6 py-14 text-center">
      <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-white/[0.04] text-accent">
        <Icon className="size-6" />
      </span>
      <p className="font-display text-lg font-semibold">{title}</p>
      {description ? <p className="mt-1.5 max-w-md text-[13.5px] leading-7 text-ink-2">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-ink-2">
      <Loader2 className="size-5 animate-spin text-accent" />
      {label ? <span className="text-[13px]">{label}</span> : null}
    </div>
  )
}

export function SkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-16 w-full" />
      ))}
    </div>
  )
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-danger/25 bg-danger/10 p-3.5 text-[13px] leading-6 text-[#FFC3BF]">
      <XCircle className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  )
}

export function InfoNote({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'ok' }) {
  const Icon = tone === 'warn' ? AlertTriangle : tone === 'ok' ? CheckCircle2 : Info
  const styles =
    tone === 'warn'
      ? 'border-warn/25 bg-warn/10 text-[#FFDCA6]'
      : tone === 'ok'
        ? 'border-ok/25 bg-ok/10 text-[#A7E8CD]'
        : 'border-white/10 bg-white/[0.04] text-ink-2'
  return (
    <div className={cn('flex items-start gap-2.5 rounded-2xl border p-3.5 text-[13px] leading-6', styles)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  )
}

/* ---------------------------------------------------------------- Modal */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  size?: 'md' | 'lg'
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div
        className={cn(
          'max-h-[92vh] w-full overflow-y-auto rounded-t-xl3 border border-white/10 bg-[#1b1815] p-5 shadow-soft sm:rounded-xl3 sm:p-6',
          size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md',
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold">{title}</h3>
            {description ? <p className="mt-1 text-[13px] leading-6 text-ink-2">{description}</p> : null}
          </div>
          <button onClick={onClose} aria-label="بستن" className="rounded-xl p-1.5 text-muted hover:bg-white/5 hover:text-ink">
            <X className="size-4" />
          </button>
        </div>
        {children}
        {footer ? <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div> : null}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- Tabs */

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="scroll-x flex gap-1.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-1.5">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            'shrink-0 rounded-xl px-3.5 py-2 text-[13px] transition-colors',
            value === tab.id ? 'bg-white/[0.08] text-ink' : 'text-muted hover:text-ink-2',
          )}
        >
          {tab.label}
          {typeof tab.count === 'number' ? <span className="mr-1.5 text-[11px] text-muted">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- Copy */

export function CopyButton({ value, label = 'کپی', className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={cn('btn-secondary btn-sm', className)}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
        } catch {
          const el = document.createElement('textarea')
          el.value = value
          document.body.appendChild(el)
          el.select()
          document.execCommand('copy')
          el.remove()
        }
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1800)
      }}
    >
      {copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
      {copied ? 'کپی شد' : label}
    </button>
  )
}

/* ---------------------------------------------------------------- Toaster */

export function Toaster() {
  const { toasts, dismissToast } = useApp()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto flex w-full max-w-md items-center gap-2.5 rounded-2xl border px-4 py-3 text-[13.5px] shadow-soft backdrop-blur',
            t.tone === 'ok'
              ? 'border-ok/30 bg-[#16241d]/95 text-[#A7E8CD]'
              : t.tone === 'error'
                ? 'border-danger/30 bg-[#2a1716]/95 text-[#FFC3BF]'
                : 'border-white/[0.12] bg-[#1d1a17]/95 text-ink',
          )}
        >
          {t.tone === 'ok' ? <CheckCircle2 className="size-4 shrink-0" /> : t.tone === 'error' ? <XCircle className="size-4 shrink-0" /> : <Info className="size-4 shrink-0" />}
          <span className="flex-1">{t.message}</span>
          <button onClick={() => dismissToast(t.id)} aria-label="بستن" className="opacity-60 hover:opacity-100">
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- Toast ctx (optional isolated usage) */

export const FieldGroupContext = createContext<{ dense?: boolean }>({})
export const useFieldGroup = () => useContext(FieldGroupContext)
