'use client';

import { useId, type ReactNode } from 'react';
import { motion } from 'motion/react';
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

/** Consistent section header: eyebrow pill, title, optional description and action. */
export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  id?: string;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0 space-y-2.5">
        {eyebrow && (
          <span className="inline-flex items-center gap-2 rounded-full border border-secondary/20 bg-secondary/[0.08] px-3 py-1 text-xs font-semibold text-secondary sm:text-sm">
            <span className="size-1.5 rounded-full bg-secondary" aria-hidden="true" />
            {eyebrow}
          </span>
        )}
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

/** Pill-shaped secondary action link styling used by section headers. */
export const sectionActionClass =
  'group inline-flex min-h-10 items-center gap-1.5 rounded-full border border-primary/15 bg-surface/70 px-4 text-sm font-semibold text-primary backdrop-blur-sm transition-colors hover:border-secondary/40 hover:bg-secondary/10 hover:text-secondary whitespace-nowrap';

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
