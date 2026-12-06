import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useReducedMotion,
  useSpring,
  type Variants,
} from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { cn, faNum } from '@/lib/utils';

/**
 * PEYMANO motion primitives.
 *
 * Rules of the house: transform + opacity only (GPU friendly), one shared
 * easing curve, and every effect stands down when the visitor asks for
 * reduced motion.
 */

export const softEase = [0.22, 1, 0.36, 1] as const;

/* -------------------------------- reveal --------------------------------- */

export function Reveal({
  children,
  className,
  delay = 0,
  y = 18,
  blur = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  blur?: boolean;
}) {
  const reduce = useReducedMotion();

  if (reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: blur ? 'blur(10px)' : 'blur(0px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-70px 0px -60px' }}
      transition={{ duration: 0.7, ease: softEase, delay }}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------- stagger -------------------------------- */

const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.075, delayChildren: 0.04 } },
};

const staggerChild: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.62, ease: softEase } },
};

export function Stagger({
  children,
  className,
  amount = 0.15,
}: {
  children: ReactNode;
  className?: string;
  amount?: number;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      variants={staggerParent}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} variants={staggerChild}>
      {children}
    </motion.div>
  );
}

/* --------------------------------- aurora -------------------------------- */

/** Ambient brand field: drifting light, film grain and a pointer-lit halo. */
export function Aurora() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;

    const onMove = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const el = ref.current;
        if (!el) return;
        el.style.setProperty('--px', `${event.clientX}px`);
        el.style.setProperty('--py', `${event.clientY}px`);
      });
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="aurora" aria-hidden="true">
      <div className="aurora__blob aurora__blob--a" />
      <div className="aurora__blob aurora__blob--b" />
      <div className="aurora__blob aurora__blob--c" />
      <div className="aurora__pointer" />
      <div className="aurora__grain" />
      <div className="aurora__veil" />
    </div>
  );
}

/* ---------------------------------- tilt --------------------------------- */

export function Tilt({
  children,
  className,
  max = 6,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
}) {
  const reduce = useReducedMotion();
  const rotateX = useSpring(0, { stiffness: 150, damping: 18, mass: 0.4 });
  const rotateY = useSpring(0, { stiffness: 150, damping: 18, mass: 0.4 });

  return (
    <motion.div
      className={cn('[transform-style:preserve-3d]', className)}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      onPointerMove={(event) => {
        if (reduce) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        rotateY.set(px * max * 2);
        rotateX.set(-py * max * 2);
      }}
      onPointerLeave={() => {
        rotateX.set(0);
        rotateY.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------- page flow ------------------------------- */

export function PageTransition({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const { pathname } = useLocation();

  if (reduce) return <div className="page-frame">{children}</div>;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        className="page-frame"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22, ease: softEase }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/* ------------------------------ number ticker ---------------------------- */

export function NumberTicker({
  value,
  className,
  duration = 1.1,
  suffix,
}: {
  value: number;
  className?: string;
  duration?: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setShown(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: softEase,
      onUpdate: (latest) => setShown(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, value, duration, reduce]);

  return (
    <span ref={ref} className={cn('tabular', className)}>
      {faNum(shown)}
      {suffix}
    </span>
  );
}

/* --------------------------------- stamp --------------------------------- */

/** The seal that lands on a fully approved contract. */
export function Stamp({ label = 'تأیید شد', className }: { label?: string; className?: string }) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={cn('pointer-events-none select-none', className)}
      initial={reduce ? undefined : { scale: 1.55, rotate: -26, opacity: 0 }}
      animate={{ scale: 1, rotate: -11, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 190, damping: 15, mass: 0.9, delay: 0.15 }}
    >
      <div className="relative rounded-xl border-2 border-ok/70 px-3.5 py-1.5 text-ok">
        <span className="font-display text-[11px] font-black tracking-[0.18em]">{label}</span>
        <motion.span
          className="absolute inset-0 rounded-xl ring-2 ring-ok/40"
          initial={reduce ? undefined : { opacity: 0.9, scale: 0.9 }}
          animate={{ opacity: 0, scale: 1.35 }}
          transition={{ duration: 0.9, ease: softEase, delay: 0.35 }}
        />
      </div>
    </motion.div>
  );
}

/* ----------------------------- dual progress ----------------------------- */

function PartyNode({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <motion.span
        className={cn(
          'flex size-7 items-center justify-center rounded-full border text-[10px] font-bold',
          done ? 'border-ok/50 bg-ok/15 text-ok' : 'border-white/15 bg-white/[0.03] text-ink-muted',
        )}
        initial={false}
        animate={done ? { scale: [1, 1.22, 1] } : { scale: 1 }}
        transition={{ duration: 0.5, ease: softEase }}
      >
        {done ? '✓' : '·'}
      </motion.span>
      <span className={cn('whitespace-nowrap text-[9px]', done ? 'text-ok' : 'text-ink-muted')}>{label}</span>
    </div>
  );
}

/** Two-party signature rail: fills as each side confirms the same version. */
export function DualProgress({ first, second, className }: { first: boolean; second: boolean; className?: string }) {
  const pct = ((Number(first) + Number(second)) / 2) * 100;

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <PartyNode done={first} label="طرف اول" />
      <div className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.08]">
        <motion.span
          className="absolute inset-y-0 right-0 rounded-full bg-gradient-to-l from-accent to-accent-soft"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: softEase, delay: 0.2 }}
        />
        <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/10" />
      </div>
      <PartyNode done={second} label="طرف دوم" />
    </div>
  );
}

/* -------------------------------- stat ring ------------------------------ */

export function StatRing({
  value,
  max = 100,
  size = 92,
  thickness = 7,
  children,
}: {
  value: number;
  max?: number;
  size?: number;
  thickness?: number;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, max === 0 ? 0 : value / max));
  const gradientId = `ring-${Math.round(size)}-${Math.round(ratio * 100)}`;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FF784D" />
            <stop offset="100%" stopColor="#FFA06D" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={thickness} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={reduce ? false : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - ratio) }}
          transition={{ duration: 1.25, ease: softEase, delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/* ------------------------------- spark bars ------------------------------ */

export function SparkBars({ data, className }: { data: { label: string; value: number }[]; className?: string }) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className={cn('flex gap-1.5', className)}>
      {data.map((point, index) => (
        <div key={`${point.label}-${index}`} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <div className="flex w-full flex-1 items-end">
            <motion.div
              className="w-full rounded-t-md bg-gradient-to-t from-accent/20 to-accent-soft/90"
              style={{ height: `${Math.max(6, (point.value / max) * 100)}%`, transformOrigin: 'bottom' }}
              initial={reduce ? undefined : { scaleY: 0, opacity: 0 }}
              whileInView={{ scaleY: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.55, ease: softEase, delay: 0.05 * index }}
            />
          </div>
          <span className="text-[9px] text-ink-muted">{point.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ route progress --------------------------- */

/** A hairline of brand light that sweeps across the top on every navigation. */
export function RouteProgress() {
  const reduce = useReducedMotion();
  const { pathname } = useLocation();

  if (reduce) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={pathname}
        className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px] origin-right bg-gradient-to-l from-accent via-accent-soft to-transparent"
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4, ease: softEase }}
      />
    </AnimatePresence>
  );
}
