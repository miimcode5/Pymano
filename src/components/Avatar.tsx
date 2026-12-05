import { avatarDataUrl } from '../lib/avatar'
import { cn } from './ui'

export function PixelAvatar({ seed, size = 40, className, ring }: { seed: string; size?: number; className?: string; ring?: boolean }) {
  return (
    <img
      src={avatarDataUrl(seed, size)}
      width={size}
      height={size}
      alt="آواتار پیکسلی"
      className={cn('rounded-xl border border-white/10 bg-[#0f0d0b] object-cover', ring && 'ring-2 ring-accent/30', className)}
      style={{ width: size, height: size }}
      draggable={false}
    />
  )
}
