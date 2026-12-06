'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, ChevronLeft, ChevronRight, Pause, Play, UserRound } from 'lucide-react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react';
import { SectionHeading, sectionActionClass } from '@/src/components/home/landing/LandingUI';
import type { InstitutionStar } from '@/src/features/content/api/content.api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { safeWebsiteUrl } from '@/src/lib/website-url';
import { toBanglaDigits } from '@/src/utils/butphs-notice-utils';

const arrows = [
  { step: -1, label: 'আগের প্রোফাইল', Icon: ChevronLeft, placement: 'left-0' },
  { step: 1, label: 'পরের প্রোফাইল', Icon: ChevronRight, placement: 'right-0' },
] as const;
const autoplayDelay = 4000;
const controlClass = 'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-primary/20 bg-surface text-primary shadow-sm transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

function wrap(index: number, count: number) {
  return ((index % count) + count) % count;
}

function distanceFromCenter(offset: number, count: number) {
  return count < 3 ? offset : wrap(offset + count / 2, count) - count / 2;
}

function SpotlightCard({
  star,
  index,
  count,
  active,
  position,
}: {
  star: InstitutionStar;
  index: number;
  count: number;
  active: boolean;
  position: MotionValue<number>;
}) {
  const offset = useTransform(position, (value) => distanceFromCenter(index - value, count));
  const transform = useTransform(offset, (value) => {
    const depth = Math.min(Math.abs(value), 2.5);
    const shift = Math.min(depth, 1) * 50 + Math.max(0, depth - 1) * 23;
    return 'translateX(' + Math.sign(value) * shift + '%) scale(' + (1 - depth * 0.17) + ')';
  });
  const zIndex = useTransform(offset, (value) => 100 - Math.round(Math.abs(value) * 20));
  const opacity = useTransform(offset, (value) => {
    const depth = Math.abs(value);
    const edge = count === 4 ? 2 : 2.5;
    return Math.max(0, Math.min(1, (edge - depth) * 2));
  });
  const shade = useTransform(offset, (value) => Math.min(0.52, Math.abs(value) * 0.24));
  const href = safeWebsiteUrl(star.profileUrl) || '/about/stars';

  return (
    <motion.article
      aria-hidden={!active}
      inert={!active}
      style={{ transform, zIndex, opacity }}
      className="absolute inset-y-0 left-[7%] w-[86%] overflow-hidden rounded-3xl border border-white/20 bg-navy text-white shadow-xl sm:left-[19%] sm:w-[62%] lg:left-[24%] lg:w-[52%]"
    >
      {star.photoUrl ? (
        <img
          src={resolveMediaUrl(star.photoUrl)}
          alt=""
          loading="lazy"
          draggable={false}
          className={`pointer-events-none absolute right-0 top-0 w-full object-cover object-[center_25%] ${
            active ? 'h-[78%] sm:h-full sm:w-[67%] sm:[mask-image:linear-gradient(to_right,transparent,black_23%)]' : 'h-full'
          }`}
        />
      ) : (
        <UserRound aria-hidden="true" className="absolute right-[12%] top-[14%] size-28 text-white/25 sm:size-40" />
      )}
      {active && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,var(--spotlight-ink)_20%,color-mix(in_srgb,var(--spotlight-ink)_88%,transparent)_37%,transparent_73%)] sm:bg-[linear-gradient(0deg,var(--spotlight-ink),color-mix(in_srgb,var(--spotlight-ink)_78%,transparent)_23%,transparent_64%),linear-gradient(90deg,var(--spotlight-ink)_4%,color-mix(in_srgb,var(--color-navy)_80%,transparent)_30%,transparent_75%)]"
          />
          {star.passingYear && (
            <span className="absolute left-4 top-4 rounded-full border border-white/25 bg-navy/90 px-3 py-1 text-xs font-semibold text-accent sm:left-6 sm:top-6 sm:text-sm">
              {toBanglaDigits(star.passingYear)}
          </span>
      )}
      <div className="absolute inset-x-0 bottom-0 space-y-2 p-4 sm:max-w-[78%] sm:space-y-2.5 sm:p-6 lg:p-8">
        <h3 className="line-clamp-2 break-words text-xl font-extrabold leading-snug sm:text-2xl lg:text-3xl">
          {star.nameBn}
        </h3>
        {star.profession && <p className="line-clamp-2 break-words text-sm font-medium leading-relaxed text-white/90">{star.profession}</p>}
        {star.achievement && (
          <div className="flex items-start gap-2 border-t border-white/20 pt-2 text-xs leading-relaxed text-white/85 sm:text-sm">
            <Award className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
            <p className="line-clamp-3 min-w-0 break-words">{star.achievement}</p>
          </div>
        )}
        <Link href={href} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-sm">
          {href === '/about/stars' ? 'তালিকায় দেখুন' : 'প্রোফাইল দেখুন'}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      </>
      )}
      <motion.div aria-hidden="true" style={{ opacity: shade }} className="pointer-events-none absolute inset-0 bg-(--spotlight-ink)" />
    </motion.article>
  );
}

function SpotlightCarousel({ stars }: { stars: InstitutionStar[] }) {
  const count = stars.length;
  const position = useMotionValue(0);
  const destination = useRef(0);
  const animation = useRef<ReturnType<typeof animate> | null>(null);
  const dragOrigin = useRef(0);
  const stage = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoplay, setAutoplay] = useState<boolean>();
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const autoplayEnabled = autoplay ?? !reduceMotion;
  const autoAdvance = count > 1 && autoplayEnabled && inView && pageVisible && !hovered && !dragging;

  useEffect(() => () => animation.current?.stop(), []);

  useEffect(() => {
    const target = stage.current;
    if (!target) return;

    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.5), { threshold: 0.5 });
    observer.observe(target);

    const updateVisibility = () => setPageVisible(!document.hidden);
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  function goTo(next: number) {
    const target = count < 3 ? Math.max(0, Math.min(count - 1, next)) : next;
    destination.current = target;
    setActiveIndex(wrap(target, count));
    animation.current?.stop();

    if (reduceMotion) {
      position.set(target);
    } else {
      animation.current = animate(position, target, { type: 'spring', stiffness: 205, damping: 28 });
    }
  }

  function move(step: number) {
    const next = count === 2 ? 1 - destination.current : destination.current + step;
    goTo(next);
  }

  const advance = useEffectEvent(() => move(1));

  useEffect(() => {
    if (!autoAdvance) return;
    const timer = window.setTimeout(() => advance(), autoplayDelay);
    return () => window.clearTimeout(timer);
  }, [activeIndex, autoAdvance]);

  return (
    <div
      className="overflow-hidden bg-tint-blue px-4 py-5 [--spotlight-ink:color-mix(in_srgb,var(--color-navy)_58%,black)] sm:px-6 sm:py-7 lg:px-8"
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') setHovered(false); }}
      onFocusCapture={(event) => { if (event.target.matches(':focus-visible')) setAutoplay(false); }}
    >
      <div className="relative mx-auto max-w-[76rem]">
        <motion.div
          ref={stage}
          id="stars-spotlight-cards"
          className="relative mx-auto h-[min(455px,115vw)] min-h-[365px] touch-pan-y select-none sm:h-[420px] lg:mx-14 lg:h-[440px]"
          onPanStart={count > 1 ? () => {
            setDragging(true);
            animation.current?.stop();
            dragOrigin.current = position.get();
          } : undefined}
          onPan={count > 1 && !reduceMotion ? (_, { offset }) => {
            const width = stage.current?.clientWidth ?? 400;
            const shift = Math.max(-1.2, Math.min(1.2, offset.x / (width * 0.28)));
            const next = dragOrigin.current - shift;
            position.set(count < 3 ? Math.max(0, Math.min(count - 1, next)) : next);
          } : undefined}
          onPanEnd={count > 1 ? (_, { offset, velocity }) => {
            setDragging(false);
            if (Math.abs(offset.x) > Math.abs(offset.y) && (Math.abs(offset.x) > 42 || (Math.abs(offset.x) > 16 && Math.abs(velocity.x) > 450))) {
              goTo(destination.current + (offset.x < 0 ? 1 : -1));
            } else {
              goTo(destination.current);
            }
          } : undefined}
        >
          {stars.map((star, index) => (
            <SpotlightCard key={star.id} star={star} index={index} count={count} active={index === activeIndex} position={position} />
          ))}
        </motion.div>

        {count > 1 && (
          <div
            role="group"
            aria-label="স্পটলাইট নেভিগেশন"
            className="relative z-[110] mx-auto mt-3 flex w-fit items-center justify-center gap-3 lg:static lg:mt-5"
            onKeyDown={(event) => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
              event.preventDefault();
              move(event.key === 'ArrowLeft' ? -1 : 1);
            }}
          >
            {arrows.map(({ step, label, Icon, placement }) => (
              <button
                key={step}
                type="button"
                aria-label={label}
                aria-controls="stars-spotlight-cards"
                onClick={() => move(step)}
                className={controlClass + ' lg:absolute lg:top-[220px] lg:z-[110] lg:-translate-y-1/2 ' + placement + (step > 0 ? ' order-last lg:order-none' : '')}
              >
                <Icon className="size-5" aria-hidden="true" />
              </button>
            ))}
            <div role="group" aria-label="প্রোফাইল নির্বাচন" className="flex max-w-[min(38vw,20rem)] flex-wrap items-center justify-center sm:max-w-md">
              {stars.map((star, index) => (
                <button
                  key={star.id}
                  type="button"
                  aria-current={index === activeIndex ? 'true' : undefined}
                  aria-label={star.nameBn}
                  aria-controls="stars-spotlight-cards"
                  onClick={() => goTo(destination.current + distanceFromCenter(index - activeIndex, count))}
                  className="group flex size-6 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span aria-hidden="true" className={index === activeIndex ? 'h-2 w-4 rounded-full bg-primary' : 'size-2 rounded-full bg-primary/40 group-hover:bg-primary'} />
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label={autoplayEnabled ? 'স্বয়ংক্রিয় স্লাইড বন্ধ করুন' : 'স্বয়ংক্রিয় স্লাইড চালু করুন'}
              aria-controls="stars-spotlight-cards"
              onClick={() => setAutoplay((enabled) => !(enabled ?? !reduceMotion))}
              className={controlClass + ' order-last'}
            >
              {autoplayEnabled ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
            </button>
            <p role="status" aria-live={autoAdvance ? 'off' : 'polite'} className="sr-only">
              {stars[activeIndex].nameBn} · {toBanglaDigits(activeIndex + 1)} / {toBanglaDigits(count)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function SpotlightWave({ edge }: { edge: 'top' | 'bottom' }) {
  const top = edge === 'top';

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 56"
      preserveAspectRatio="none"
      className={`pointer-events-none block h-[clamp(2rem,5vw,4.5rem)] w-full fill-tint-blue ${top ? '-mb-px' : '-mt-px'}`}
    >
      <path d={top ? 'M0 46 C520 53 890 1 1440 8 V56 H0Z' : 'M0 48 C540 55 950 5 1440 12 V0 H0Z'} />
    </svg>
  );
}

export function InstitutionStarsSpotlight({ stars }: { stars: InstitutionStar[] }) {
  if (!stars.length) return null;

  return (
    <section id="our-stars" aria-labelledby="our-stars-title" className="relative left-1/2 w-[100cqw] -translate-x-1/2 scroll-mt-24">
      <SpotlightWave edge="top" />
      <div className="bg-tint-blue">
        <div className="mx-auto max-w-[1440px] px-4 pt-3 sm:px-6 sm:pt-5 lg:px-8">
          <SectionHeading
            id="our-stars-title"
            eyebrow="কৃতি শিক্ষার্থী ও অ্যালামনাই স্পটলাইট"
            title="আমাদের প্রতিষ্ঠানের গর্বিত নক্ষত্রবৃন্দ"
            action={
              <Link href="/about/stars" className={sectionActionClass}>
                <span>সকল নক্ষত্র দেখুন</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            }
          />
        </div>
        <SpotlightCarousel key={JSON.stringify(stars.map((star) => star.id))} stars={stars} />
      </div>
      <SpotlightWave edge="bottom" />
    </section>
  );
}
