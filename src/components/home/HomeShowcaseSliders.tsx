'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  GraduationCap,
  Landmark,
  Play,
  ScanLine,
  Smartphone,
} from 'lucide-react';
import { SCHOOL_INFO } from '@/src/config/school';
import { safeWebsiteUrl } from '@/src/lib/website-url';
import type { InstitutionStar, PublicStaffSummary } from '@/src/features/content/api/content.api';
import { StaffPortrait } from '@/src/features/about/components/PublicTeachersListPage';
import {
  buildYouTubeAutoplayEmbedUrl,
  extractYouTubeVideoId,
  isDirectVideoSource,
} from '@/src/features/community/utils/media';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { Reveal, SectionHeading, sectionActionClass } from '@/src/components/home/landing/LandingUI';

const WHY_STUDY_LINKS = [
  { label: 'ঐতিহ্য ও ইতিহাস', href: '/about/history', icon: Landmark },
  { label: 'শিক্ষক ও পাঠদান', href: '/about/teachers', icon: GraduationCap },
  { label: 'সহশিক্ষা ও ক্লাব', href: '/co-curricular', icon: Compass },
  { label: 'ডিজিটাল শিক্ষা', href: '/digital-learning', icon: BookOpen },
];

const ATTENDANCE_PREVIEW = [
  { label: 'কার্ড স্ক্যান', icon: ScanLine },
  { label: 'হাজিরা রেকর্ড', icon: ClipboardCheck },
  { label: 'অভিভাবকের SMS', icon: Smartphone },
];

export interface WhyStudyShowcaseSectionProps {
  motto?: string | null;
  videoUrl?: string | null;
  videoTitle?: string | null;
}

function CampusVideo({ url, title }: { url: string; title: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [allowAutoplay, setAllowAutoplay] = useState(false);
  const [started, setStarted] = useState(false);
  const youtubeId = extractYouTubeVideoId(url);
  const directVideo = isDirectVideoSource(url);
  const play = started || (inView && allowAutoplay);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setAllowAutoplay(!preference.matches);
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setInView(true);
      observer.disconnect();
    }, { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const embed = youtubeId && play
    ? buildYouTubeAutoplayEmbedUrl(url, { muted: !started })
    : null;
  const poster = SCHOOL_INFO.assets.classroomStudy;

  return (
    <div ref={stage} className="relative aspect-video w-full overflow-hidden rounded-2xl bg-navy">
      {embed ? (
        <iframe
          src={embed}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="size-full border-0"
        />
      ) : directVideo ? (
        <video
          src={resolveMediaUrl(url)}
          poster={poster}
          aria-label={title}
          preload="none"
          autoPlay={play}
          muted
          loop
          playsInline
          controls
          className="size-full object-contain"
        />
      ) : youtubeId ? (
        <button
          type="button"
          onClick={() => setStarted(true)}
          aria-label={title + ' — ভিডিও চালান'}
          className="group relative grid size-full cursor-pointer place-items-center overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
        >
          <img
            src={'https://i.ytimg.com/vi/' + youtubeId + '/hqdefault.jpg'}
            alt=""
            loading="lazy"
            onError={(event) => {
              const image = event.currentTarget;
              if (image.getAttribute('src') !== poster) image.src = poster;
            }}
            className="absolute inset-0 size-full object-cover"
          />
          <span className="absolute inset-0 bg-navy/30" aria-hidden="true" />
          <span className="relative grid size-14 place-items-center rounded-full bg-white text-navy shadow-lg">
            <Play className="ml-0.5 size-6 fill-current" aria-hidden="true" />
          </span>
        </button>
      ) : (
        <img src={poster} alt={title} loading="lazy" className="size-full object-cover" />
      )}
    </div>
  );
}

export function WhyStudyShowcaseSection({ motto, videoUrl, videoTitle }: WhyStudyShowcaseSectionProps) {
  const url = videoUrl?.trim() || SCHOOL_INFO.homeVideoUrl;
  const title = videoTitle?.trim() || SCHOOL_INFO.homeVideoTitle;

  return (
    <Reveal as="section" id="why-study-butphs" ariaLabelledby="why-study-title" className="scroll-mt-24 space-y-5 sm:space-y-6">
      <SectionHeading
        id="why-study-title"
        title="কেন বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়ে পড়বেন?"
        description="৬ষ্ঠ থেকে ১০ম শ্রেণি পর্যন্ত জাতীয় শিক্ষাক্রম, নিয়মিত মূল্যায়ন ও সহশিক্ষার সুযোগ।"
        action={
          <Link href="/academics" className="group inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:self-auto sm:px-5">
            <span>একাডেমিক প্রোগ্রাম দেখুন</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_18px_42px_-32px_rgba(16,42,120,0.42)]">
        <div className="grid gap-3 p-3 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <figure className="flex min-w-0 flex-col">
            <CampusVideo key={url} url={url} title={title} />
            <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 pt-2 text-sm">
              <span className="font-semibold text-secondary">{motto?.trim() || SCHOOL_INFO.mottoBn}</span>
              <Link href="/about/mission-vision" className="inline-flex min-h-10 items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                লক্ষ্য ও উদ্দেশ্য <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </figcaption>
          </figure>

          <article className="flex min-w-0 flex-col justify-center gap-5 rounded-2xl bg-linear-to-br from-navy to-[#081642] p-5 text-white sm:gap-7 sm:p-7 xl:p-9">
            <div className="space-y-2.5">
              <h3 className="text-2xl font-bold leading-snug sm:text-[1.75rem]">ডিজিটাল হাজিরা</h3>
              <p className="max-w-sm text-sm leading-relaxed text-white/80 sm:text-base">
                RFID কার্ডে হাজিরা নথিভুক্ত হয়, আর অভিভাবক পোর্টালে উপস্থিতি দেখতে পারেন।
              </p>
            </div>
            <ol aria-label="হাজিরার সংক্ষিপ্ত ধাপ" className="relative grid grid-cols-3 gap-2 before:absolute before:inset-x-[16.67%] before:top-5 before:h-px before:bg-white/30 before:content-['']">
              {ATTENDANCE_PREVIEW.map(({ label, icon: Icon }, index) => (
                <li key={label} className="relative flex min-w-0 flex-col items-center gap-2 text-center text-xs font-semibold leading-relaxed text-white/90 sm:text-sm">
                  <span className="grid size-10 place-items-center rounded-xl border border-white/25 bg-navy text-[#F0D580]">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  {label}
                  {index < ATTENDANCE_PREVIEW.length - 1 && (
                    <ArrowRight className="absolute -right-2 top-3.5 size-3.5 text-white/70" aria-hidden="true" />
                  )}
                </li>
              ))}
            </ol>
            <Link href="/about/digital-attendance" className="group inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              <span>হাজিরার ডেমো দেখুন</span>
              <ArrowRight className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </article>
        </div>

        <ul aria-label="বিদ্যালয় সম্পর্কে আরও জানুন" className="grid grid-cols-2 gap-px border-t border-border bg-border lg:grid-cols-4">
          {WHY_STUDY_LINKS.map(({ label, href, icon: Icon }) => (
            <li key={href}>
              <Link href={href} className="group flex h-full min-h-14 items-center gap-2.5 bg-surface px-3 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-tint-blue focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-muted text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span>{label}</span>
                <ArrowRight className="ml-auto hidden size-3.5 shrink-0 sm:block" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}

const PEOPLE_PREVIEW_LIMIT = 4;

const PEOPLE_GROUPS = [
  { id: 'teachers', label: 'শিক্ষকমণ্ডলী', href: '/about/teachers', linkLabel: 'সকল শিক্ষকের তালিকা', icon: GraduationCap },
  { id: 'staff', label: 'কর্মকর্তা-কর্মচারী', href: '/about/staff', linkLabel: 'সকল কর্মকর্তা-কর্মচারীর তালিকা', icon: Briefcase },
] as const;

export function FacultyStaffPreviewSection({
  teachers,
  staff,
}: {
  teachers: PublicStaffSummary[];
  staff: PublicStaffSummary[];
}) {
  const [groupId, setGroupId] = useState<(typeof PEOPLE_GROUPS)[number]['id']>('teachers');
  const isTeachers = groupId === 'teachers';
  const group = isTeachers ? PEOPLE_GROUPS[0] : PEOPLE_GROUPS[1];
  const members = [...(isTeachers ? teachers : staff)]
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .slice(0, PEOPLE_PREVIEW_LIMIT);

  return (
    <Reveal as="section" id="faculty-staff" ariaLabelledby="faculty-staff-title" className="scroll-mt-24 space-y-8">
      <SectionHeading
        id="faculty-staff-title"
        eyebrow="আমাদের মানুষ"
        title="শিক্ষকমণ্ডলী ও কর্মকর্তা-কর্মচারীবৃন্দ"
        action={
          <Link href={group.href} className={sectionActionClass}>
            {group.linkLabel}
            <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        }
      />

      <div role="group" aria-label="প্রোফাইলের বিভাগ" className="inline-flex flex-wrap gap-1 rounded-full bg-primary/[0.06] p-1 ring-1 ring-primary/10 dark:bg-white/[0.06] dark:ring-white/10">
        {PEOPLE_GROUPS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={groupId === id}
            onClick={() => setGroupId(id)}
            className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
              groupId === id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-primary'
            }`}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {members.length === 0 ? (
        <p className="lp-glass rounded-3xl px-4 py-8 text-center text-sm text-muted-foreground">
          {isTeachers ? 'কোনো শিক্ষকের তথ্য প্রকাশিত নেই।' : 'কোনো কর্মকর্তা-কর্মচারীর তথ্য প্রকাশিত নেই।'}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {members.map((member) => {
            const name = member.nameBn || member.name;
            return (
              <li key={member.id}>
                <Link
                  href={group.href + '/' + member.id}
                  className="lp-glass group flex h-full flex-col items-center rounded-3xl px-3 py-5 text-center transition-all duration-300 sm:p-6 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="rounded-full bg-gradient-to-br from-[#102A78] via-[#0074D9] to-[#0E7A43] p-[3px] shadow-[0_12px_28px_-12px_rgba(16,42,120,0.6)]">
                    <div className="size-20 overflow-hidden rounded-full bg-surface-muted ring-4 ring-surface sm:size-24">
                      <StaffPortrait key={member.photo} photo={member.photo} name={name} compact />
                    </div>
                  </div>
                  <h3 className="mt-4 break-words text-sm font-bold sm:mt-5 sm:text-base leading-snug text-foreground transition-colors group-hover:text-primary">{name}</h3>
                  <p className="mt-1 break-words text-sm leading-relaxed text-muted-foreground">{member.designation}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-primary sm:pt-5 transition-colors group-hover:text-secondary">
                    প্রোফাইল দেখুন
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Reveal>
  );
}


export function InstitutionStarsSliderSection({ stars, directory = false }: { stars: InstitutionStar[]; directory?: boolean }) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollButtons = () => {
    const el = railRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateScrollButtons();
  }, [stars.length]);

  const scrollRail = (direction: 'prev' | 'next') => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.78));
    el.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  const navButtonClass =
    'flex size-10 items-center justify-center rounded-full border border-primary/15 bg-surface/70 text-primary backdrop-blur-sm transition-colors hover:border-secondary/40 hover:bg-secondary hover:text-secondary-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface/70 disabled:hover:text-primary cursor-pointer';

  return (
    <section id="our-stars" aria-labelledby={directory ? undefined : 'our-stars-title'} className="scroll-mt-24 space-y-8">
      {!directory && (
        <SectionHeading
          id="our-stars-title"
          eyebrow="কৃতি শিক্ষার্থী ও অ্যালামনাই স্পটলাইট"
          title="আমাদের প্রতিষ্ঠানের গর্বিত নক্ষত্রবৃন্দ (কৃতি প্রাক্তন শিক্ষার্থী)"
          action={
            <>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollRail('prev')}
                  disabled={!canScrollLeft}
                  aria-label="পূর্ববর্তী কৃতি প্রাক্তন শিক্ষার্থী দেখুন"
                  className={navButtonClass}
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRail('next')}
                  disabled={!canScrollRight}
                  aria-label="পরবর্তী কৃতি প্রাক্তন শিক্ষার্থী দেখুন"
                  className={navButtonClass}
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
              <Link href="/about/stars" className={sectionActionClass}>
                <span>সকল নক্ষত্র দেখুন</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </>
          }
        />
      )}

      <div
        ref={railRef}
        onScroll={updateScrollButtons}
        className={directory
          ? 'grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3'
          : '-mx-1 flex gap-5 overflow-x-auto snap-x snap-mandatory px-1 pb-4 pt-1 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'}
      >
        {stars.map((star) => {
          const href = safeWebsiteUrl(star.profileUrl) || (directory ? '' : '/about/stars');
          const Heading = directory ? 'h2' : 'h3';
          return (
            <article
              key={star.id}
              className={`group relative flex flex-col overflow-hidden ${
                directory
                  ? 'rounded-2xl border border-border bg-surface'
                  : 'lp-glass w-[264px] shrink-0 snap-start rounded-3xl sm:w-[280px] lg:w-[300px]'
              } ${href ? 'transition-all duration-300 hover:-translate-y-1 hover:shadow-xl' : ''} ${href && directory ? 'hover:border-secondary' : ''}`}
            >
              <div className={`relative flex items-center justify-center overflow-hidden ${directory ? 'h-36 bg-surface-muted/50 sm:h-56 sm:p-2' : 'm-2.5 mb-0 h-60 rounded-[1.25rem] bg-gradient-to-b from-primary/[0.06] to-secondary/[0.06]'}`}>
                <img
                  src={resolveMediaUrl(star.photoUrl)}
                  alt={star.nameBn}
                  loading="lazy"
                  className={`h-full w-full transition-transform duration-500 ${directory ? 'object-contain object-center sm:group-hover:scale-[1.04]' : 'object-cover object-[center_22%] group-hover:scale-[1.04]'}`}
                />
                {star.passingYear && (
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#081642]/85 px-2.5 py-0.5 text-xs font-semibold text-[#F0D580] tabular-nums shadow-xs backdrop-blur-sm">
                    {star.passingYear}
                  </span>
                )}
              </div>

              <div className={`flex flex-1 flex-col justify-between gap-3 ${directory ? 'p-2.5 sm:p-5' : 'p-5'}`}>
                <div className="space-y-1">
                  <Heading className={`text-base font-bold leading-snug text-primary transition-colors group-hover:text-secondary ${directory ? 'wrap-break-word sm:truncate' : 'truncate'}`}>
                    {star.nameBn}
                  </Heading>
                  <p className="truncate text-sm font-medium text-foreground/85">{star.profession}</p>
                  {star.nameEn && <p className="truncate text-sm text-muted-foreground">{star.nameEn}</p>}
                </div>
                <div className="flex items-start gap-1.5 border-t border-border pt-3 text-sm text-muted-foreground">
                  <Award className="mt-0.5 size-3.5 shrink-0 text-[#C4A449]" aria-hidden="true" />
                  <span className={directory ? 'leading-relaxed' : 'line-clamp-2 leading-relaxed'}>{star.achievement}</span>
                </div>
              </div>
              {href && <Link href={href} aria-label={star.nameBn} className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2" />}
            </article>
          );
        })}
      </div>
    </section>
  );
}
