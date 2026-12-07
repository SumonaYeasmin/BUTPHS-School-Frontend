'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'motion/react';
import { cn } from '@/src/lib/utils/cn';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * Layered, slowly drifting river waves (a nod to the Padma at Naria).
 * `fills` are painted back-to-front; the last layer should match the
 * surface the waves flow into so the edge blends seamlessly.
 */
export function RiverWaves({
  fills,
  className,
}: {
  fills: [string, string, string, string];
  className?: string;
}) {
  const rawId = useId();
  const waveId = `lp-wave-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={cn('block w-full', className)}
      viewBox="0 24 150 28"
      preserveAspectRatio="none"
      shapeRendering="auto"
    >
      <defs>
        <path
          id={waveId}
          d="M-160 44c30 0 58-18 88-18s58 18 88 18 58-18 88-18 58 18 88 18v44h-352z"
        />
      </defs>
      <g className="lp-waves">
        <use href={`#${waveId}`} x="48" y="0" style={{ fill: fills[0] }} />
        <use href={`#${waveId}`} x="48" y="3" style={{ fill: fills[1] }} />
        <use href={`#${waveId}`} x="48" y="5" style={{ fill: fills[2] }} />
        <use href={`#${waveId}`} x="48" y="7" style={{ fill: fills[3] }} />
      </g>
    </svg>
  );
}

/** Consistent section header: title, optional description and action. */
export function SectionHeading({
  id,
  title,
  description,
  action,
  className,
}: {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0 space-y-2.5">
        <h2 id={id} className="text-2xl font-bold leading-snug tracking-tight text-primary text-balance sm:text-3xl lg:text-[2rem]">
          {title}
        </h2>
        {description && (
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-3">{action}</div>}
    </div>
  );
}

/**
 * Counts up to `value` once when scrolled into view. Renders the final value
 * immediately for reduced-motion users and before hydration/in-view.
 */
export function CountUp({
  value,
  format = (n: number) => String(n),
  duration = 1.4,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!inView || reduced) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: EASE_OUT,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, reduced, value, duration]);

  return <span ref={ref}>{format(display)}</span>;
}

/** Secondary action link styling used by section headers. */
export const sectionActionClass =
  'group inline-flex min-h-11 items-center gap-2 rounded-sm text-base font-semibold text-primary underline-offset-4 transition-colors hover:text-secondary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4';

/** Fade-and-rise reveal when a block scrolls into view (honours reduced motion via MotionConfig). */
export function Reveal({
  children,
  className,
  delay = 0,
  as = 'div',
  id,
  ariaLabelledby,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: 'div' | 'section';
  id?: string;
  ariaLabelledby?: string;
}) {
  const Comp = as === 'section' ? motion.section : motion.div;
  return (
    <Comp
      id={id}
      aria-labelledby={ariaLabelledby}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.6, ease: EASE_OUT, delay }}
      className={className}
    >
      {children}
    </Comp>
  );
}
