'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  CreditCard,
  FlaskConical,
  GraduationCap,
  MonitorSmartphone,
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
import { compareStaffByRank } from '@/src/lib/staff-order';

const WHY_STUDY_HIGHLIGHTS = [
  { title: 'জাতীয় শিক্ষাক্রম ও নিয়মিত মূল্যায়ন', detail: 'ষষ্ঠ থেকে দশম শ্রেণি, ধারাবাহিক পরীক্ষা ও ফলাফল', icon: BookOpen, href: '/academics' },
  { title: 'বিজ্ঞান ও আইসিটি চর্চা', detail: 'ব্যবহারিক ক্লাস, কম্পিউটার ও বিজ্ঞানাগার', icon: FlaskConical, href: '/about/facilities' },
  { title: 'সহশিক্ষা ও ক্লাব', detail: 'ক্রীড়া, বিতর্ক, সাংস্কৃতিক ও বিজ্ঞান মেলা', icon: Compass, href: '/co-curricular' },
  { title: 'অনলাইন সেবা', detail: 'ফলাফল, রুটিন, ভর্তি ও নোটিশ এক জায়গায়', icon: MonitorSmartphone, href: '/#quick-links' },
];

export interface WhyStudyShowcaseSectionProps {
  videoUrl?: string | null;
  videoTitle?: string | null;
  description?: string | null;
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
        <>
          <img
            src={'https://i.ytimg.com/vi/' + youtubeId + '/hqdefault.jpg'}
            alt=""
            aria-hidden="true"
            onError={(event) => {
              const image = event.currentTarget;
              if (image.getAttribute('src') !== poster) image.src = poster;
            }}
            className="absolute inset-0 size-full animate-pulse object-cover"
          />
          <iframe
            src={embed}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="relative size-full border-0"
          />
        </>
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

function AttendanceFlow() {
  const stepBox = 'relative grid size-[4.25rem] place-items-center rounded-2xl border-2 border-white/25 bg-navy text-[#F0D580] sm:size-[4.75rem]';
  const stepClass = 'relative grid min-w-0 row-span-3 grid-rows-subgrid items-start justify-items-center gap-2.5 px-1 text-center sm:flex sm:flex-col sm:items-center';
  return (
    <ol aria-label="ডিজিটাল হাজিরার ধাপ" className="att-flow grid grid-cols-3">
      {/* 1. RFID scan */}
      <li className={stepClass}>
        <span className={stepBox + ' att-step'}>
          <span className="att-ring absolute inset-0 rounded-2xl border-2 border-[#F0D580]" aria-hidden="true" />
          <ScanLine className="size-7 sm:size-8" aria-hidden="true" />
          <span className="att-card absolute -left-3 -top-3 grid size-8 place-items-center rounded-lg bg-[#F0D580] text-navy shadow-lg" aria-hidden="true">
            <CreditCard className="size-4" />
          </span>
        </span>
        <span className="text-sm font-bold text-white sm:text-base">কার্ড স্ক্যান</span>
        <span className="text-xs leading-snug text-white/80 sm:text-sm">RFID কার্ড ছোঁয়ালেই হাজিরা</span>
        <span className="absolute left-[calc(50%+2.5rem)] right-[calc(-50%+2.5rem)] top-[2.125rem] h-px bg-white/25 sm:top-[2.375rem] sm:left-[calc(50%+2.75rem)] sm:right-[calc(-50%+2.75rem)]" aria-hidden="true">
          <span className="att-dot-a absolute -top-[2.5px] size-1.5 rounded-full bg-[#F0D580]" />
        </span>
      </li>

      {/* 2. Record */}
      <li className={stepClass}>
        <span className={stepBox + ' att-step att-step-2'}>
          <ClipboardCheck className="size-7 sm:size-8" aria-hidden="true" />
          <span className="att-pop absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-school-green-light text-white shadow-md" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
        </span>
        <span className="text-sm font-bold text-white sm:text-base">হাজিরা রেকর্ড</span>
        <span className="text-xs leading-snug text-white/80 sm:text-sm">স্বয়ংক্রিয়ভাবে সংরক্ষিত</span>
        <span className="absolute left-[calc(50%+2.5rem)] right-[calc(-50%+2.5rem)] top-[2.125rem] h-px bg-white/25 sm:top-[2.375rem] sm:left-[calc(50%+2.75rem)] sm:right-[calc(-50%+2.75rem)]" aria-hidden="true">
          <span className="att-dot-b absolute -top-[2.5px] size-1.5 rounded-full bg-[#F0D580]" />
        </span>
      </li>

      {/* 3. Guardian SMS */}
      <li className={stepClass}>
        <span className={stepBox + ' att-step att-step-3'}>
          <Smartphone className="size-7 sm:size-8" aria-hidden="true" />
          <span className="att-badge absolute -right-2.5 -top-2.5 grid size-7 place-items-center rounded-full bg-[#D62828] text-white shadow-md" aria-hidden="true">
            <Bell className="att-bell size-3.5" />
          </span>
        </span>
        <span className="text-sm font-bold text-white sm:text-base">অভিভাবকের SMS</span>
        <span className="text-xs leading-snug text-white/80 sm:text-sm">অনুপস্থিত বা দেরিতে এলে তাৎক্ষণিক বার্তা</span>
      </li>
    </ol>
  );
}

export function WhyStudyShowcaseSection({ videoUrl, videoTitle, description }: WhyStudyShowcaseSectionProps) {
  const url = videoUrl?.trim() || SCHOOL_INFO.homeVideoUrl;
  const title = videoTitle?.trim() || SCHOOL_INFO.homeVideoTitle;
  const summary = description?.trim();

  return (
    <Reveal as="section" id="why-study-butphs" ariaLabelledby="why-study-title" className="scroll-mt-24 space-y-5 sm:space-y-6">
      <SectionHeading
        id="why-study-title"
        title="কেন বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়ে পড়বেন?"
        description="ঐতিহ্য, মানসম্মত পাঠদান ও আধুনিক ডিজিটাল সেবা — এক নজরে।"
      />

      <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_18px_42px_-32px_rgba(16,42,120,0.42)]">
        <div className="grid gap-4 p-3 sm:gap-6 sm:p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="min-w-0 self-start">
            <CampusVideo key={url} url={url} title={title} />
          </div>

          <div className="flex min-w-0 flex-col justify-between gap-4">
            {summary && (
              <p className="line-clamp-5 text-base leading-relaxed text-foreground/85 sm:line-clamp-4 lg:line-clamp-5">{summary}</p>
            )}
            <ul className="grid flex-1 grid-cols-2 gap-2 sm:gap-2.5">
              {WHY_STUDY_HIGHLIGHTS.map(({ title: itemTitle, detail, icon: Icon, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group flex h-full flex-col items-start gap-2 rounded-2xl border border-border bg-surface-muted/60 p-3 transition-colors hover:border-primary/30 hover:bg-tint-blue/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex-row sm:gap-3"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-tint-blue text-primary">
                      <Icon className="size-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-bold leading-snug text-primary">
                        {itemTitle}
                        <ArrowRight className="ml-1 inline size-3.5 align-middle transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                      <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-border p-3 sm:p-5">
          <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-navy to-[#081642] p-5 text-white sm:p-7">
            <div className="grid items-center gap-7 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-10">
              <div className="space-y-3">
                <h3 className="text-2xl font-bold leading-snug sm:text-[1.75rem]">ডিজিটাল হাজিরা</h3>
                <p className="max-w-md text-base leading-relaxed text-white/90">
                  RFID কার্ডে হাজিরা নথিভুক্ত হয়, আর অভিভাবক পোর্টাল ও SMS-এ উপস্থিতির তথ্য পান।
                </p>
                <Link href="/about/digital-attendance" className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  <span>হাজিরার ডেমো দেখুন</span>
                  <ArrowRight className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </div>
              <AttendanceFlow />
            </div>
          </div>
        </div>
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
    .sort(compareStaffByRank)
    .slice(0, PEOPLE_PREVIEW_LIMIT);

  return (
    <Reveal as="section" id="faculty-staff" ariaLabelledby="faculty-staff-title" className="scroll-mt-24 space-y-8">
      <SectionHeading
        id="faculty-staff-title"
        title="শিক্ষকমণ্ডলী ও কর্মকর্তা-কর্মচারীবৃন্দ"
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="প্রোফাইলের বিভাগ" className="inline-flex flex-wrap gap-1 self-start rounded-full bg-primary/[0.06] p-1 ring-1 ring-primary/10">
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
        <Link href={group.href} className={`${sectionActionClass} self-end sm:self-auto`}>
          {group.linkLabel}
          <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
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
                  className="group flex h-full flex-col items-center rounded-xl border border-border bg-surface px-3 py-5 text-center transition-colors sm:p-6 hover:border-primary/40"
                >
                  <div className="aspect-[7/9] w-20 overflow-hidden rounded-lg bg-surface-muted ring-1 ring-border sm:w-24">
                    <StaffPortrait key={member.photo} photo={member.photo} name={name} className="h-full w-full object-contain" compact />
                  </div>
                  <h3 className="mt-4 break-words text-base font-bold sm:mt-5 leading-snug text-foreground transition-colors group-hover:text-primary">{name}</h3>
                  <p className="mt-1 break-words text-sm leading-relaxed text-muted-foreground">{member.designation}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-base font-semibold text-primary sm:pt-5 transition-colors group-hover:text-secondary">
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
