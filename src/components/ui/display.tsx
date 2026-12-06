import { motion } from 'framer-motion';
import { Check, Inbox, type LucideIcon } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { generateAvatar } from '@/lib/avatar';
import { CONTRACT_STATUS, VERIFICATION_STATUS } from '@/lib/constants';
import type { ContractStatus, VerificationStatus } from '@/lib/types';
import { cn, faNum } from '@/lib/utils';
import { Badge, type Tone } from './primitives';

/* ---------------------------- Pixel avatar ---------------------------- */
export function PixelAvatar({
  seed,
  size = 44,
  config,
  className,
  ring,
}: {
  seed: string;
  size?: number;
  config?: { palette?: number; accessories?: number; eyes?: number; mouth?: number } | null;
  className?: string;
  ring?: boolean;
}) {
  const avatar = useMemo(() => generateAvatar(seed, config), [seed, config]);
  const cell = 10 / avatar.size;
  return (
    <svg
      viewBox="0 0 10 10"
      width={size}
      height={size}
      className={cn('shrink-0 rounded-2xl', ring && 'ring-2 ring-accent/40 ring-offset-2 ring-offset-bg', className)}
      style={{ background: avatar.palette[0] }}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {avatar.cells.map((row, y) =>
        row.map((v, x) =>
          v === 0 ? null : <rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell} height={cell} fill={avatar.palette[v] ?? avatar.palette[1]} />,
        ),
      )}
    </svg>
  );
}

/* ------------------------------ Status badges ------------------------------ */
export function ContractStatusBadge({ status, className }: { status: ContractStatus; className?: string }) {
  const conf = CONTRACT_STATUS[status];
  return (
    <Badge tone={conf.tone} dot className={className}>
      {conf.label}
    </Badge>
  );
}

export function VerificationStatusBadge({ status, className }: { status: VerificationStatus; className?: string }) {
  const conf = VERIFICATION_STATUS[status] ?? VERIFICATION_STATUS.not_started;
  return (
    <Badge tone={conf.tone} dot className={className}>
      {conf.label}
    </Badge>
  );
}

/* --------------------------------- Tabs --------------------------------- */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
  size = 'md',
}: {
  tabs: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (key: T) => void;
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div className={cn('no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-white/[0.07] bg-surface/70 p-1', className)} role="tablist">
      {tabs.map((tab) => {
        const active = tab.key === value;
        return (
          <button
            key={tab.key}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={cn(
              'relative flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 font-medium transition-colors',
              size === 'sm' ? 'h-8 text-2xs' : 'h-9 text-[13px]',
              active ? 'text-ink' : 'text-ink-muted hover:text-ink-secondary',
            )}
          >
            {active && (
              <motion.span
                layoutId={`tab-${tabs.map((t) => t.key).join('-')}`}
                className="absolute inset-0 rounded-xl border border-white/10 bg-elevated"
                transition={{ type: 'spring', duration: 0.4, bounce: 0.15 }}
              />
            )}
            <span className="relative">{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className={cn('relative rounded-md px-1 text-2xs num', active ? 'bg-accent/15 text-accent-soft' : 'bg-white/5 text-ink-muted')}>
                {faNum(tab.count)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------ Empty state ------------------------------ */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  compact,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center', compact ? 'py-8' : 'py-14')}>
      <div className="relative mb-5 flex size-16 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-accent/10 blur-xl" aria-hidden />
        <span className="absolute inset-0 rounded-full border border-white/[0.07]" aria-hidden />
        <span className="absolute -inset-2 rounded-full border border-white/[0.04]" aria-hidden />
        <span className="relative flex size-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04] backdrop-blur">
          <Icon className="size-5 text-accent-soft" />
        </span>
      </div>
      <p className="font-display text-base font-bold text-ink">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-[13px] leading-6 text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* -------------------------------- Stepper -------------------------------- */
export function Stepper({
  steps,
  current,
  onSelect,
  maxReached,
}: {
  steps: { key: string; label: string }[];
  current: number;
  onSelect?: (index: number) => void;
  maxReached?: number;
}) {
  const limit = maxReached ?? current;
  return (
    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-1">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        const reachable = index <= limit && Boolean(onSelect);
        return (
          <div key={step.key} className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!reachable}
              onClick={() => reachable && onSelect?.(index)}
              className={cn(
                'flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-2xs transition',
                active ? 'bg-accent/12 text-accent-soft' : done ? 'text-ink-secondary hover:bg-white/[0.04]' : 'text-ink-muted',
                reachable ? 'cursor-pointer' : 'cursor-default',
              )}
            >
              <span
                className={cn(
                  'flex size-5 items-center justify-center rounded-md border text-[10px] font-semibold',
                  active
                    ? 'border-accent bg-accent text-[#1B0E07]'
                    : done
                      ? 'border-ok/40 bg-ok/15 text-ok'
                      : 'border-white/10 bg-white/[0.03] text-ink-muted',
                )}
              >
                {done ? <Check className="size-3" strokeWidth={3} /> : faNum(index + 1)}
              </span>
              <span className="whitespace-nowrap">{step.label}</span>
            </button>
            {index < steps.length - 1 && (
              <span className={cn('h-px w-4 shrink-0 rounded', done ? 'bg-ok/40' : 'bg-white/10')} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------ Page header ------------------------------ */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
  className?: string;
}) {
  return (
    <div className={cn('mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        {eyebrow && <p className="mb-1 text-2xs font-medium tracking-wide text-accent-soft">{eyebrow}</p>}
        <h1 className="font-display text-[22px] font-bold leading-tight text-ink sm:text-2xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[13px] leading-6 text-ink-secondary">{description}</p>}
      </motion.div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* -------------------------------- Stat card -------------------------------- */
export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'neutral',
  hint,
}: {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  tone?: Tone;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-card/70 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-2xs text-ink-muted">{label}</p>
        {Icon && (
          <span className="flex size-7 items-center justify-center rounded-lg bg-white/[0.04] text-ink-muted">
            <Icon className="size-3.5" />
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-xl font-bold text-ink num">{value}</p>
      {hint && <p className="mt-0.5 text-2xs text-ink-muted">{hint}</p>}
      {tone === 'danger' && <span className="sr-only">هشدار</span>}
    </div>
  );
}

/* ------------------------------- Copy button ------------------------------- */
export function CopyButton({
  value,
  label = 'کپی',
  className,
  size = 'sm',
}: {
  value: string;
  label?: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          const el = document.createElement('textarea');
          el.value = value;
          document.body.appendChild(el);
          el.select();
          document.execCommand('copy');
          el.remove();
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] font-medium text-ink-secondary transition hover:border-white/20 hover:text-ink',
        size === 'sm' ? 'h-8 px-2.5 text-2xs' : 'h-10 px-3.5 text-[13px]',
        className,
      )}
    >
      {copied ? <Check className="size-3.5 text-ok" /> : (
        <svg viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="7" y="7" width="9" height="9" rx="2" />
          <path d="M13 5H6a2 2 0 0 0-2 2v7" />
        </svg>
      )}
      {copied ? 'کپی شد' : label}
    </button>
  );
}

/* -------------------------------- Pagination -------------------------------- */
export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-1.5 pt-4">
      <button
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="h-8 rounded-lg border border-white/10 px-2.5 text-2xs text-ink-secondary disabled:opacity-40"
      >
        قبلی
      </button>
      {Array.from({ length: pages }).map((_, i) => (
        <button
          key={i}
          onClick={() => onChange(i + 1)}
          className={cn(
            'size-8 rounded-lg border text-2xs num',
            i + 1 === page ? 'border-accent/40 bg-accent/15 text-accent-soft' : 'border-white/10 text-ink-muted hover:text-ink',
          )}
        >
          {faNum(i + 1)}
        </button>
      ))}
      <button
        onClick={() => onChange(Math.min(pages, page + 1))}
        disabled={page === pages}
        className="h-8 rounded-lg border border-white/10 px-2.5 text-2xs text-ink-secondary disabled:opacity-40"
      >
        بعدی
      </button>
    </div>
  );
}
