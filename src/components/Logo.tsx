import { asset } from '../lib/config'
import { cn } from './ui'

type Variant = 'orange' | 'white' | 'dark' | 'master'

export function LogoMark({ variant = 'orange', className, alt = 'پیمانو' }: { variant?: Variant; className?: string; alt?: string }) {
  return (
    <img
      src={asset(`logo/peymano-logo-${variant}.svg`)}
      alt={alt}
      className={cn('block h-9 w-auto select-none', className)}
      draggable={false}
    />
  )
}

export function LogoLockup({
  variant = 'orange',
  size = 'md',
  tagline,
  className,
}: {
  variant?: Variant
  size?: 'sm' | 'md' | 'lg'
  tagline?: string
  className?: string
}) {
  const mark = size === 'sm' ? 'h-7' : size === 'lg' ? 'h-11' : 'h-9'
  const text = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl'
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark variant={variant} className={mark} />
      <span className="flex flex-col leading-none">
        <span className={cn('font-display font-extrabold tracking-tight text-ink', text)}>پیمانو</span>
        {tagline ? <span className="mt-1 text-[10.5px] tracking-[0.18em] text-muted">{tagline}</span> : null}
      </span>
    </span>
  )
}
