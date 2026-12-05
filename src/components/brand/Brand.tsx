import { cn } from '@/lib/utils';
import { LOGO_PATH, LOGO_VIEW_BOX } from './logo-data';

export function LogoMark({ size = 32, className, tone = 'accent' }: { size?: number; className?: string; tone?: 'accent' | 'white' | 'ink' }) {
  const fill = tone === 'accent' ? '#FF784D' : tone === 'white' ? '#FFFFFF' : '#F7F4F1';
  return (
    <svg
      viewBox={LOGO_VIEW_BOX}
      width={size}
      height={size * 1.02}
      className={cn('shrink-0', className)}
      role="img"
      aria-label="نشان پیمانو"
    >
      <path fill={fill} fillRule="evenodd" d={LOGO_PATH} />
    </svg>
  );
}

export function Brand({
  size = 'md',
  showWordmark = true,
  className,
  tone = 'accent',
}: {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
  tone?: 'accent' | 'white' | 'ink';
}) {
  const mark = size === 'lg' ? 44 : size === 'sm' ? 26 : 34;
  const word = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark size={mark} tone={tone} />
      {showWordmark && (
        <span className="leading-none">
          <span className={cn('block font-display font-black tracking-tight text-ink', word)}>پیمانو</span>
          <span className="mt-1 block font-sans text-[8px] font-medium tracking-[0.42em] text-ink-muted">PEYMANO</span>
        </span>
      )}
    </span>
  );
}
