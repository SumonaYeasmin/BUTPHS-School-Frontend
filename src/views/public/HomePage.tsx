'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import Link from 'next/link';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  FlaskConical,
  Globe,
  Layers,
  Library,
  MonitorPlay,
  Quote,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useGetPublicStarsQuery } from '@/src/features/content/api/content.api';
import { safeWebsiteUrl } from '@/src/lib/website-url';
import { CAMPUS_PHOTOS } from '@/src/components/shared/Feedback';
import {
  FacultyStaffPreviewSection,
  InstitutionStarsSliderSection,
  WhyStudyShowcaseSection,
} from '@/src/components/home/HomeShowcaseSliders';
import { Reveal, RiverWaves, SectionHeading, sectionActionClass } from '@/src/components/home/landing/LandingUI';
import { HomeAdmissionBanner } from '@/src/features/home/components/HomeAdmissionBanner';
import { HomeCampusLifeSection } from '@/src/features/home/components/HomeCampusLifeSection';
import { HomeContactMapSection } from '@/src/features/home/components/HomeContactMapSection';
import { HomeNewsSection } from '@/src/features/home/components/HomeNewsSection';
import { NoticeDocumentViewer } from '@/src/components/shared/NoticeDocumentViewer';
import { useGetPublicNoticesQuery } from '@/src/features/notices/api/notices.api';
import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { toBanglaDigits } from '@/src/utils/butphs-notice-utils';
import type { Notice } from '@/src/types/entities';
import { NoticeStatus, StaffType } from '@/src/types/enums';
import { isDemoSeedTeacher } from '@/src/features/about/components/PublicTeachersListPage';

const facilityTypeMeta = {
  LAB: { icon: FlaskConical, label: 'গবেষণাগার' },
  LIBRARY: { icon: Library, label: 'পাঠাগার' },
  PLAYGROUND: { icon: Trophy, label: 'খেলাধুলা' },
  MULTIMEDIA: { icon: MonitorPlay, label: 'মাল্টিমিডিয়া' },
  OTHER: { icon: Building2, label: 'অবকাঠামো' },
} as const;

const quickLinkIcons = {
  'clipboard-check': ClipboardCheck,
  award: Award,
  calendar: Calendar,
  book: BookOpen,
  globe: Globe,
  'external-link': ArrowUpRight,
  download: Download,
};

const BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];

const SLIDE_INTERVAL_MS = 6000;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

function HomeSectionState({ loading, error, label, empty, retry, skeleton }: {
  loading: boolean;
  error: boolean;
  label: string;
  empty: string;
  retry: () => void;
  skeleton: React.ReactNode;
}) {
  if (loading) {
    return (
      <div role="status" aria-label={`${label} লোড হচ্ছে`} aria-busy="true">
        <div aria-hidden="true" className="motion-safe:animate-pulse">{skeleton}</div>
      </div>
    );
  }
  return (
    <div role={error ? 'alert' : undefined} className="lp-glass rounded-2xl p-5 text-sm text-muted-foreground">
      <p>{error ? `${label} লোড করা যায়নি।` : empty}</p>
      {error && <button type="button" onClick={retry} className="mt-2 font-semibold text-primary underline underline-offset-4 cursor-pointer">পুনরায় চেষ্টা করুন</button>}
    </div>
  );
}

const heroHeight = 'min-h-[640px] lg:min-h-[calc(100svh-68px)]';

type HomeNoticeTab = 'all' | 'urgent';

const NOTICE_TABS: Array<{ id: HomeNoticeTab; labelBn: string }> = [
  { id: 'all', labelBn: 'সব বিজ্ঞপ্তি' },
  { id: 'urgent', labelBn: 'জরুরি' },
];

export function HomePage() {
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const [sliderFocused, setSliderFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [noticeTab, setNoticeTab] = useState<HomeNoticeTab>('all');
  const [noticeQuery, setNoticeQuery] = useState('');
  const [debouncedNoticeQuery, setDebouncedNoticeQuery] = useState('');
  const [viewerNotice, setViewerNotice] = useState<Notice | null>(null);
  const swipeStartX = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedNoticeQuery(noticeQuery.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [noticeQuery]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  const { data: tickerNoticePage, isError: tickerError } = useGetPublicNoticesQuery({ limit: 6 });
  const {
    data: noticePage,
    isLoading: noticesLoading,
    isFetching: noticesFetching,
    isError: noticesError,
    refetch: refetchNotices,
  } = useGetPublicNoticesQuery({
    limit: 5,
    urgent: noticeTab === 'urgent' ? true : undefined,
    search: debouncedNoticeQuery || undefined,
  });
  const { data: homeData, isLoading: homeLoading, isError: homeError, refetch: refetchHome } = useGetPublicWebsiteHomeQuery(undefined, { refetchOnMountOrArgChange: true });
  const profile = homeData?.schoolProfile;
  const academicYear = homeData?.stats?.academicYearName;
  const classLevels = homeData?.stats?.activeClassLevels ?? [];
  const firstClass = classLevels[0];
  const lastClass = classLevels.at(-1);
  const classRange = classLevels.length > 1 && lastClass === firstClass + classLevels.length - 1
    ? toBanglaDigits(firstClass) + '–' + toBanglaDigits(lastClass)
    : null;
  const featuredFacilities = (homeData?.facilities ?? [])
    .filter((facility) => facility.isActive && facility.showOnHome)
    .sort((a, b) => (a.homeSortOrder ?? 0) - (b.homeSortOrder ?? 0))
    .slice(0, 4);
  const schoolMetrics = [
    { label: 'শ্রেণি', value: classRange ?? homeData?.stats?.totalClasses, icon: Layers },
    {
      label: academicYear ? 'শিক্ষার্থী (৬–১০) · ' + toBanglaDigits(academicYear) : 'শিক্ষার্থী (৬–১০)',
      value: profile?.publishStudentCount && academicYear ? homeData?.stats?.totalStudents : undefined,
      icon: Users,
    },
    { label: 'শিক্ষকমণ্ডলী', value: homeData?.stats?.totalTeachers, icon: BookOpen },
  ].filter((metric): metric is typeof metric & { value: string | number } =>
    typeof metric.value === 'string' || (typeof metric.value === 'number' && metric.value > 0)
  );
  const contactInfo = homeData?.contactInfo;

  const { data: stars, isLoading: starsLoading, isError: starsError, refetch: refetchStars } = useGetPublicStarsQuery(undefined, { refetchOnMountOrArgChange: true });
  const heroSlides = (homeError ? [] : homeData?.banners ?? []).flatMap((banner) => {
    const preset = Object.hasOwn(CAMPUS_PHOTOS, banner.image) ? CAMPUS_PHOTOS[banner.image] : undefined;
    const image = safeWebsiteUrl(preset?.src ?? resolveMediaUrl(banner.image));
    return banner.isActive && image ? [{ ...banner, image, ctaHref: safeWebsiteUrl(banner.link) }] : [];
  });
  const admission = !homeError && homeData?.admissionContent?.isPublished ? homeData.admissionContent : null;
  const quickLinks = (homeError ? [] : homeData?.quickLinks ?? []).flatMap((link) => {
    const href = safeWebsiteUrl(link.url);
    const icon = link.icon;
    if (!link.isActive || !link.title.trim() || !href || (icon && !Object.hasOwn(quickLinkIcons, icon))) return [];
    const closedAdmissionLink = href === '/others/online-admission' && admission?.admissionStatus !== 'OPEN';
    return [{ ...link, title: closedAdmissionLink ? 'ভর্তি তথ্য' : link.title, href: closedAdmissionLink ? '/admission' : href, Icon: icon ? quickLinkIcons[icon as keyof typeof quickLinkIcons] : null }];
  }).slice(0, 5);

  const autoplayActive = !sliderPaused && !sliderFocused && heroSlides.length > 1 && !reducedMotion;

  useEffect(() => {
    if (!autoplayActive) return;
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [autoplayActive, heroSlides.length, activeSlideIdx]);

  const latestNotices = useMemo(() => noticePage?.items ?? [], [noticePage?.items]);

  const marqueeNotices = tickerError ? [] : (tickerNoticePage?.items ?? [])
    .filter((notice) => notice.status === NoticeStatus.PUBLISHED);

  const allStaff = useMemo(
    () => (homeData?.staff ?? []).filter((s) => !isDemoSeedTeacher(s)),
    [homeData?.staff]
  );

  const activeTeachers = useMemo(
    () => allStaff.filter((s) => s.staffType === StaffType.TEACHER),
    [allStaff]
  );

  const activeStaff = useMemo(
    () => allStaff.filter((s) => s.staffType === StaffType.OFFICER || s.staffType === StaffType.EMPLOYEE),
    [allStaff]
  );

  const messages = homeError ? [] : homeData?.leadershipMessages ?? [];
  const leadership = ['CHAIRMAN', 'PRINCIPAL'].flatMap((type) => {
    const message = messages.find((item) => item.type === type && item.isPublished);
    return message ? [message] : [];
  });
  const slideIndex = heroSlides.length ? activeSlideIdx % heroSlides.length : 0;
  const activeSlide = heroSlides[slideIndex];
  const heroEyebrow = [
    profile?.establishedYear ? `স্থাপিত ${toBanglaDigits(profile.establishedYear)}` : null,
    profile?.motto?.trim() || null,
  ].filter(Boolean).join(' · ');

  const handlePrevSlide = () => {
    setActiveSlideIdx((prev) => ((prev % heroSlides.length) - 1 + heroSlides.length) % heroSlides.length);
  };

  const handleNextSlide = () => {
    setActiveSlideIdx((prev) => (prev + 1) % heroSlides.length);
  };

  const handleSlideTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const total = heroSlides.length;
    const nextIndex = ({
      ArrowLeft: (index + total - 1) % total,
      ArrowRight: (index + 1) % total,
      Home: 0,
      End: total - 1,
    } as Record<string, number | undefined>)[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    setActiveSlideIdx(nextIndex);
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus();
  };

  // Touch swipe for the hero slider (mouse drags are ignored so text stays selectable)
  const handleHeroPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' || heroSlides.length <= 1) return;
    swipeStartX.current = event.clientX;
  };
  const handleHeroPointerUp = (event: PointerEvent<HTMLElement>) => {
    const startX = swipeStartX.current;
    swipeStartX.current = null;
    if (startX === null) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) handleNextSlide();
    else handlePrevSlide();
  };

  const renderNoticeRow = (notice: Notice, keyPrefix: string) => {
    const pubDate = new Date(notice.publishedAt ?? notice.createdAt);
    const isRecent = Date.now() - pubDate.getTime() < 14 * 24 * 60 * 60 * 1000;
    const showNewBadge = notice.isUrgent || isRecent;
    const day = String(pubDate.getDate()).padStart(2, '0');
    const month = String(pubDate.getMonth() + 1).padStart(2, '0');
    const year = pubDate.getFullYear();
    const formattedDate = toBanglaDigits(`${day}-${month}-${year}`);

    return (
      <Link
        key={`${keyPrefix}-${notice.id}`}
        href={`/notices/${notice.id}`}
        className="group flex items-center gap-4 rounded-2xl px-3 py-3 transition-colors hover:bg-primary/[0.04] dark:hover:bg-white/[0.04] sm:px-4"
      >
        <span
          aria-hidden="true"
          className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-primary/10 bg-gradient-to-b from-primary/[0.07] to-secondary/[0.07] py-2 dark:border-white/10"
        >
          <span className="text-lg font-bold leading-none text-primary tabular-nums">{toBanglaDigits(day)}</span>
          <span className="mt-1 text-[0.7rem] font-semibold leading-none text-secondary">{BN_MONTHS[pubDate.getMonth()]}</span>
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="line-clamp-2 text-base font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
            {notice.title}
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="sr-only">প্রকাশের তারিখ: </span>
            <span className="tabular-nums">{formattedDate}</span>
            {showNewBadge && (
              <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-bold leading-none text-white">
                {'নতুন'}
              </span>
            )}
            <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold leading-none ${notice.isUrgent ? 'border-destructive/30 bg-destructive/10 text-destructive' : 'border-border bg-surface-muted text-foreground/80'}`}>
              {notice.isUrgent ? 'জরুরি' : 'সাধারণ'}
            </span>
            {notice.memoNo && (
              <span className="font-mono text-xs text-muted-foreground">
                {notice.memoNo}
              </span>
            )}
          </div>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-all group-hover:border-secondary/40 group-hover:bg-secondary group-hover:text-secondary-foreground">
          <ChevronRight className="size-4" aria-hidden="true" />
        </span>
      </Link>
    );
  };

  const renderQuickLinks = (onDark: boolean) => (
    <nav
      aria-label="দ্রুত প্রবেশ লিংক"
      className={`grid grid-cols-2 gap-3 sm:gap-4 ${quickLinks.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}
    >
      {quickLinks.map((item, idx) => {
        const { Icon } = item;
        const isBoardResult = /^https:\/\/(www\.)?educationboardresults\.gov\.bd\/v2\/home(?:[?#]|$)/.test(item.href);
        const spanLast = quickLinks.length % 2 === 1 && idx === quickLinks.length - 1 ? 'col-span-2 lg:col-span-1' : '';
        return (
          <motion.div
            key={item.id}
            className={spanLast}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.15 + idx * 0.07 }}
          >
            <Link
              href={item.href}
              target={item.openInNewTab ? '_blank' : undefined}
              rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
              className={`group flex h-full flex-col justify-between gap-4 rounded-2xl p-4 transition-all duration-300 hover:-translate-y-1 sm:p-5 ${
                onDark
                  ? 'lp-glass-dark text-white hover:bg-white/[0.16]'
                  : 'lp-glass hover:shadow-xl'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                {Icon && (
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    onDark
                      ? 'bg-white/15 text-white ring-1 ring-white/25 group-hover:bg-school-green group-hover:ring-school-green-light/60'
                      : 'bg-secondary/10 text-secondary ring-1 ring-secondary/20 group-hover:bg-secondary group-hover:text-secondary-foreground'
                  }`}>
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                )}
                <ArrowUpRight
                  className={`size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${onDark ? 'text-white/70' : 'text-muted-foreground group-hover:text-secondary'}`}
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <h2 className={`text-sm font-semibold leading-snug sm:text-base ${onDark ? 'text-white' : 'text-primary'}`}>
                  {item.title}
                </h2>
                {isBoardResult && profile?.eiin && (
                  <p className={`mt-1 text-xs ${onDark ? 'text-white/75' : 'text-muted-foreground'}`}>
                    প্রতিষ্ঠানভিত্তিক ফল · EIIN {profile.eiin}
                  </p>
                )}
              </div>
            </Link>
          </motion.div>
        );
      })}
    </nav>
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="bg-background text-foreground">
      {/* TOP SCROLLING LATEST NOTICE MARQUEE */}
      {marqueeNotices.length > 0 && <div className="bg-[#081642] text-white border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C4A449]/15 px-2.5 py-0.5 text-xs font-semibold text-[#F0D580] ring-1 ring-[#C4A449]/30 shrink-0 whitespace-nowrap sm:text-sm">
            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            <span>সাম্প্রতিক নোটিশ</span>
          </span>

          <div className="flex-1 overflow-hidden relative [mask-image:linear-gradient(90deg,transparent,#000_4%,#000_96%,transparent)]" aria-label="সাম্প্রতিক বিজ্ঞপ্তি স্ক্রল">
            <div className="butphs-ticker-track items-center gap-8 text-sm">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex items-center gap-8 shrink-0 pr-8">
                  {marqueeNotices.map((notice) => (
                    <button
                      key={notice.id}
                      type="button"
                      tabIndex={dupIdx ? -1 : undefined}
                      aria-hidden={dupIdx ? true : undefined}
                      onClick={() => setViewerNotice(notice)}
                      className="inline-flex items-center gap-2 text-white/90 hover:text-[#F0D580] transition-colors whitespace-nowrap cursor-pointer font-medium"
                    >
                      <span className="size-1.5 rounded-full bg-school-green-light" aria-hidden="true" />
                      {notice.title}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <a
            href="#notice-board"
            className="hidden sm:inline-flex items-center gap-1 text-sm font-medium text-[#F0D580] hover:underline underline-offset-4 shrink-0 whitespace-nowrap"
          >
            <span>সব নোটিশ</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>}

      {/* HERO: cinematic campus photography, glass controls, river waves */}
      {!activeSlide && homeLoading && (
        <div
          role="status"
          aria-label="প্রধান ব্যানার লোড হচ্ছে"
          aria-busy="true"
          className={`relative flex items-center overflow-hidden bg-gradient-to-br from-[#081642] via-[#0B1E59] to-[#102A78] ${heroHeight}`}
        >
          <div aria-hidden="true" className="mx-auto w-full max-w-[1440px] space-y-5 px-4 motion-safe:animate-pulse sm:px-6 lg:px-8">
            <div className="h-7 w-56 rounded-full bg-white/10" />
            <div className="h-12 w-3/4 max-w-2xl rounded-xl bg-white/15" />
            <div className="h-5 w-2/3 max-w-lg rounded bg-white/10" />
            <div className="h-12 w-44 rounded-full bg-white/15" />
          </div>
          <RiverWaves
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 sm:h-20 lg:h-24"
            fills={['rgba(255,255,255,0.07)', 'rgba(46,184,114,0.22)', 'rgba(255,255,255,0.13)', 'var(--background)']}
          />
        </div>
      )}
      {!activeSlide && !homeLoading && (
        <div className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-8">
          <HomeSectionState loading={false} error={homeError} label="প্রধান ব্যানার"
            empty="বর্তমানে কোনো ব্যানার প্রকাশিত নেই।" retry={refetchHome} skeleton={null} />
        </div>
      )}
      {activeSlide && (
        <section
          aria-roledescription="carousel"
          aria-label="প্রধান ব্যানার"
          className={`relative isolate flex flex-col overflow-hidden bg-[#081642] text-white ${heroHeight}`}
          onMouseEnter={() => setSliderPaused(true)}
          onMouseLeave={() => setSliderPaused(false)}
          onFocusCapture={() => setSliderFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setSliderFocused(false);
          }}
          onPointerDown={handleHeroPointerDown}
          onPointerUp={handleHeroPointerUp}
          onPointerCancel={() => { swipeStartX.current = null; }}
        >
          {/* Photographs */}
          <div className="absolute inset-0 -z-20" aria-hidden="true">
            {heroSlides.map((slide, idx) => (
              <div
                key={slide.id}
                className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 ease-out ${
                  idx === slideIndex ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <img
                  key={idx === slideIndex ? `active-${slide.id}-${activeSlideIdx}` : slide.id}
                  src={slide.image}
                  alt=""
                  fetchPriority={idx === 0 ? 'high' : undefined}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  className={`h-full w-full object-cover object-center ${idx === slideIndex ? 'lp-kenburns' : ''}`}
                />
              </div>
            ))}
          </div>

          {/* Readability layers + brand light */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#081642]/95 via-[#0B1E59]/70 to-[#081642]/20" aria-hidden="true" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#081642] via-[#081642]/20 to-[#081642]/40" aria-hidden="true" />
          <div className="pointer-events-none absolute -left-40 bottom-10 -z-10 size-[34rem] rounded-full bg-[radial-gradient(circle,rgba(14,122,67,0.45),transparent_65%)]" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-32 -top-40 -z-10 size-[30rem] rounded-full bg-[radial-gradient(circle,rgba(0,116,217,0.28),transparent_65%)]" aria-hidden="true" />

          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 pb-24 pt-12 sm:px-6 sm:pb-28 sm:pt-16 lg:px-8 lg:pb-32 lg:pt-20">
            <div className="flex flex-1 flex-col justify-center">
              <div className="max-w-3xl">
                {heroEyebrow && (
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: EASE_OUT }}
                    className="lp-glass-dark mb-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-white/90 sm:text-sm"
                  >
                    <Sparkles className="size-3.5 text-[#F0D580]" aria-hidden="true" />
                    {heroEyebrow}
                  </motion.p>
                )}

                <div aria-live={autoplayActive ? 'off' : 'polite'}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeSlide.id}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.5, ease: EASE_OUT }}
                      className="space-y-4"
                    >
                      <h1 className="text-[2rem] font-extrabold leading-[1.18] tracking-tight text-white text-balance drop-shadow-[0_2px_18px_rgba(4,10,32,0.45)] sm:text-5xl lg:text-6xl">
                        {activeSlide.title}
                      </h1>
                      {activeSlide.subtitle && (
                        <p className="max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
                          {activeSlide.subtitle}
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {activeSlide.ctaHref && activeSlide.ctaLabel && <Link
                    href={activeSlide.ctaHref}
                    className="group inline-flex h-12 items-center gap-2 rounded-full bg-school-green px-6 text-base font-semibold text-white shadow-[0_12px_32px_-10px_rgba(14,122,67,0.85)] ring-1 ring-white/20 transition-all hover:bg-[#0B6B3A] hover:shadow-[0_16px_40px_-10px_rgba(14,122,67,0.95)]"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>}
                  {activeSlide.ctaHref !== '/notices' && (
                    <a
                      href="#notice-board"
                      className="lp-glass-dark inline-flex h-12 items-center gap-2 rounded-full px-6 text-base font-semibold text-white transition-colors hover:bg-white/20"
                    >
                      <Bell className="size-4" aria-hidden="true" />
                      <span>নোটিশ বোর্ড</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            {heroSlides.length > 1 && (
              <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div
                  role="tablist"
                  aria-label="হিরো ব্যানার স্লাইড নির্বাচন"
                  className="grid grid-cols-2 gap-x-4 gap-y-3 sm:flex sm:flex-wrap sm:gap-6"
                >
                  {heroSlides.map((slide, idx) => {
                    const isActive = idx === slideIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        tabIndex={isActive ? 0 : -1}
                        onKeyDown={(event) => handleSlideTabKey(event, idx)}
                        onClick={() => setActiveSlideIdx(idx)}
                        className={`group w-full text-left transition-colors cursor-pointer sm:w-44 ${
                          isActive ? 'text-white' : 'text-white/60 hover:text-white/90'
                        }`}
                      >
                        <span className="relative block h-[3px] overflow-hidden rounded-full bg-white/20">
                          {isActive && (
                            <span
                              key={`${slide.id}-${activeSlideIdx}-${autoplayActive ? 'run' : 'hold'}`}
                              className={`absolute inset-0 rounded-full bg-gradient-to-r from-school-green-light to-[#F0D580] ${autoplayActive ? 'lp-progress' : ''}`}
                            />
                          )}
                        </span>
                        <span className="mt-2 flex items-start gap-2 text-xs font-medium sm:text-sm">
                          <span className="shrink-0 tabular-nums text-[#F0D580]">
                            ০{toBanglaDigits(idx + 1)}
                          </span>
                          <span className="line-clamp-1">{slide.title}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    aria-label="পূর্ববর্তী স্লাইড"
                    className="lp-glass-dark flex size-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/20 cursor-pointer"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="পরবর্তী স্লাইড"
                    className="lp-glass-dark flex size-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/20 cursor-pointer"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </div>
              </div>
            )}

            {quickLinks.length > 0 && <div className="mt-8 sm:mt-10">{renderQuickLinks(true)}</div>}
          </div>

          <RiverWaves
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 sm:h-20 lg:h-24"
            fills={['rgba(255,255,255,0.07)', 'rgba(46,184,114,0.22)', 'rgba(255,255,255,0.13)', 'var(--background)']}
          />
        </section>
      )}

      {/* Quick links when no hero banner is available */}
      {!activeSlide && (
        <div className="relative z-20 mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-8">
          {quickLinks.length > 0 ? renderQuickLinks(false) : (
            <HomeSectionState loading={homeLoading} error={homeError} label="দ্রুত প্রবেশ লিংক"
              empty="বর্তমানে সক্রিয় কোনো দ্রুত লিংক নেই।" retry={refetchHome}
              skeleton={<div className="grid grid-cols-2 gap-4 lg:grid-cols-5">{Array.from({ length: 5 }, (_, index) => <div key={index} className="h-32 rounded-2xl border border-border bg-surface" />)}</div>} />
          )}
        </div>
      )}
      {activeSlide && quickLinks.length === 0 && (
        <div className="relative z-20 mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-8">
          <HomeSectionState loading={false} error={homeError} label="দ্রুত প্রবেশ লিংক"
            empty="বর্তমানে সক্রিয় কোনো দ্রুত লিংক নেই।" retry={refetchHome} skeleton={null} />
        </div>
      )}

      {/* MAIN HOMEPAGE CONTENT SECTIONS on an ambient navy/green canvas */}
      <div className="relative isolate">
        <div className="lp-ambient pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-20 sm:space-y-24">
        {/* SECTION 1: NOTICE BOARD + CHAIRMAN & HEAD TEACHER MESSAGES */}
        <Reveal as="section" id="notice-board" ariaLabelledby="notice-board-title" className="scroll-mt-24 space-y-8">
          <SectionHeading
            id="notice-board-title"
            eyebrow="সর্বশেষ বিজ্ঞপ্তি ও বাণী"
            title="ডিজিটাল নোটিশ বোর্ড"
            action={
              <Link href="/notices" className={sectionActionClass}>
                <span>সকল নোটিশ</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start lg:items-stretch">
            <div className="lg:col-span-8 lp-glass rounded-3xl overflow-hidden flex flex-col">
              <div className="flex flex-col gap-3 border-b border-primary/10 px-4 py-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-center gap-3">
                  <div role="tablist" aria-label="নোটিশ বিভাগ" className="inline-flex rounded-full bg-primary/[0.06] p-1 ring-1 ring-primary/10 dark:bg-white/[0.06] dark:ring-white/10">
                    {NOTICE_TABS.map((tab) => {
                      const active = noticeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setNoticeTab(tab.id)}
                          className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-primary text-primary-foreground shadow-sm'
                              : 'text-muted-foreground hover:text-primary'
                          }`}
                        >
                          {tab.labelBn}
                        </button>
                      );
                    })}
                  </div>
                  {!noticesLoading && !noticesError && (
                    <span className="rounded-full bg-secondary/10 px-2.5 py-0.5 text-sm font-semibold text-secondary tabular-nums ring-1 ring-secondary/20">
                      {toBanglaDigits(latestNotices.length)}
                    </span>
                  )}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    id="home-notice-search"
                    name="noticeSearch"
                    type="text"
                    value={noticeQuery}
                    onChange={(e) => setNoticeQuery(e.target.value)}
                    placeholder="স্মারক বা বিষয় খুঁজুন..."
                    aria-label="স্মারক বা বিষয় খুঁজুন"
                    className="h-10 w-full rounded-full border border-primary/10 bg-surface/80 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25 dark:border-white/10"
                  />
                </div>
              </div>

              {noticesLoading || (noticesFetching && latestNotices.length === 0) ? (
                <div role="status" aria-label="ডিজিটাল নোটিশ বোর্ড লোড হচ্ছে" aria-busy="true" className="p-5 space-y-3">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <div key={idx} className="h-16 rounded-2xl bg-primary/[0.05] animate-pulse dark:bg-white/[0.05]" />
                  ))}
                </div>
              ) : noticesError ? (
                <div className="min-h-[300px] flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <p className="text-sm font-medium text-destructive">
                    {'সার্ভার থেকে নোটিশ লোড করতে সমস্যা হয়েছে।'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void refetchNotices()}
                    className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-school-green hover:text-white cursor-pointer"
                  >
                    {'পুনরায় চেষ্টা করুন'}
                  </button>
                </div>
              ) : latestNotices.length === 0 ? (
                <div className="min-h-[300px] flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary/10 text-secondary ring-1 ring-secondary/20">
                    <Bell className="size-6" aria-hidden="true" />
                  </span>
                  <p className="text-sm text-muted-foreground">
                    {noticeTab === 'urgent'
                      ? 'বর্তমানে কোনো জরুরি বিজ্ঞপ্তি প্রকাশিত নেই।'
                      : 'বর্তমানে কোনো প্রকাশিত বিজ্ঞপ্তি নেই।'}
                  </p>
                </div>
              ) : (
                <div className="flex flex-1 flex-col">
                  <div className={`space-y-1 p-2 sm:p-3 ${noticesFetching ? 'opacity-70 transition-opacity' : ''}`}>
                    {latestNotices.slice(0, 5).map((n) => renderNoticeRow(n, 'latest'))}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 bg-gradient-to-r from-primary/[0.04] via-secondary/[0.04] to-transparent px-4 py-3.5 dark:border-white/10 sm:px-5">
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Bell className="size-4 text-secondary" aria-hidden="true" />
                      <span>
                        {`সর্বশেষ ${toBanglaDigits(Math.min(latestNotices.length, 5))}টি বিজ্ঞপ্তি দেখানো হচ্ছে`}
                      </span>
                    </p>
                    <Link
                      href="/notices"
                      className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-secondary"
                    >
                      <span>{'নোটিশ আর্কাইভ'}</span>
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 flex flex-col gap-5">
            {leadership.length === 0 && (
              <HomeSectionState loading={homeLoading} error={homeError} label="নেতৃত্বের বাণী"
                empty="সভাপতি বা প্রধান শিক্ষকের কোনো বাণী প্রকাশিত নেই।" retry={refetchHome}
                skeleton={<div className="space-y-5">{[0, 1].map((index) => <div key={index} className="lp-glass flex min-h-44 gap-4 rounded-3xl p-5"><div className="h-24 w-20 shrink-0 rounded-2xl bg-surface-muted" /><div className="flex-1 space-y-3"><div className="h-4 w-2/3 rounded bg-surface-muted" /><div className="h-3 rounded bg-surface-muted" /><div className="h-3 w-4/5 rounded bg-surface-muted" /></div></div>)}</div>} />
            )}
            {leadership.map((entry) => (
              <article key={entry.id} className="lp-glass group relative flex-1 overflow-hidden rounded-3xl p-5">
                <Quote className="pointer-events-none absolute right-4 top-4 size-14 rotate-180 text-primary/[0.06] dark:text-white/[0.05]" aria-hidden="true" />
                <div className="relative flex items-start gap-4">
                  {entry.photo && (
                    <div className="w-[76px] shrink-0 overflow-hidden rounded-2xl bg-surface-muted ring-2 ring-white shadow-md dark:ring-white/10 sm:w-[88px]">
                      <img
                        src={resolveMediaUrl(entry.photo)}
                        alt={entry.personName}
                        width={88}
                        height={110}
                        loading="lazy"
                        className="block aspect-[4/5] w-full object-cover object-top"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-secondary sm:text-sm">{entry.type === 'CHAIRMAN' ? 'সভাপতির বাণী' : 'প্রধান শিক্ষকের বাণী'}</p>
                    <h3 className="mt-1 truncate text-base font-bold leading-snug text-primary">
                      {entry.personName}
                    </h3>
                    <p className="truncate text-sm text-muted-foreground">
                      {entry.designation}
                    </p>
                  </div>
                </div>
                <p className="relative mt-4 line-clamp-3 text-sm leading-relaxed text-foreground/85">
                  “{entry.message}”
                </p>
                <Link
                  href={`/about/leadership/${entry.id}`}
                  className="relative mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-secondary"
                >
                  <span>সম্পূর্ণ বাণী পড়ুন</span>
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </article>
            ))}
            </div>
          </div>
        </Reveal>

        {/* SECTION 2: WHY STUDY SHOWCASE */}
        <WhyStudyShowcaseSection motto={profile?.motto} />

        {/* SECTION 3: CAMPUS FACILITIES */}
        <Reveal as="section" id="structural-info" ariaLabelledby="structural-info-title" className="scroll-mt-24 space-y-8">
          <SectionHeading
            id="structural-info-title"
            eyebrow="অবকাঠামো ও শিক্ষা-পরিবেশ"
            title="ক্যাম্পাস সুবিধা"
            action={
              <Link href="/about/facilities" className={sectionActionClass}>
                <span>সব সুবিধা দেখুন</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            }
          />

          {homeLoading || homeError || featuredFacilities.length === 0 ? (
            <HomeSectionState loading={homeLoading} error={homeError} label="ক্যাম্পাস সুবিধা"
              empty="হোমপেজের জন্য কোনো সুবিধা নির্বাচন করা হয়নি।" retry={refetchHome}
              skeleton={<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((index) => <div key={index} className="h-80 rounded-3xl bg-surface-muted" />)}</div>} />
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featuredFacilities.map((facility) => {
                const meta = facilityTypeMeta[facility.type as keyof typeof facilityTypeMeta] ?? facilityTypeMeta.OTHER;
                const FacilityIcon = meta.icon;
                return (
                  <li key={facility.id} className="lp-glass group flex flex-col overflow-hidden rounded-3xl p-2.5 transition-shadow hover:shadow-[0_24px_50px_-28px_rgba(16,42,120,0.6)]">
                    <div className="relative aspect-[2/1] overflow-hidden rounded-[1.25rem] bg-gradient-to-br sm:aspect-[16/10] from-[#102A78] via-[#0E2469] to-[#081642]">
                      {facility.image ? (
                        <img src={resolveMediaUrl(facility.image)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
                      ) : (
                        <>
                          <div className="lp-dots absolute inset-0" aria-hidden="true" />
                          <div className="absolute -right-10 -top-12 size-40 rounded-full bg-[radial-gradient(circle,rgba(46,184,114,0.35),transparent_65%)]" aria-hidden="true" />
                          <FacilityIcon className="absolute -bottom-4 -right-3 size-28 text-white/[0.07]" aria-hidden="true" />
                          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                            <span className="inline-flex size-16 items-center justify-center rounded-2xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm transition-transform duration-500 group-hover:scale-110">
                              <FacilityIcon className="size-7" />
                            </span>
                          </span>
                        </>
                      )}
                      <span className="absolute left-3 top-3 rounded-full bg-[#081642]/55 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur-md">
                        {meta.label}
                      </span>
                    </div>
                    <div className="flex-1 space-y-1.5 px-3 pb-3 pt-4">
                      <h3 className="font-semibold leading-snug text-primary">{facility.name}</h3>
                      {facility.description && <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{facility.description}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Reveal>

        {/* SECTION 4: ACADEMIC & ENROLLMENT STATISTICS */}
        <Reveal
          as="section"
          id="school-calculation"
          ariaLabelledby="school-calculation-title"
          className="relative isolate scroll-mt-24 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#102A78] via-[#0B1E59] to-[#081642] px-5 py-10 text-white shadow-[0_30px_60px_-30px_rgba(16,42,120,0.75)] sm:px-10 sm:py-12"
        >
          <div className="lp-dots absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-24 -top-24 -z-10 size-80 rounded-full bg-[radial-gradient(circle,rgba(46,184,114,0.35),transparent_65%)]" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 -z-10 size-96 rounded-full bg-[radial-gradient(circle,rgba(0,116,217,0.3),transparent_65%)]" aria-hidden="true" />
          <RiverWaves
            className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-12 opacity-80 sm:h-16"
            fills={['rgba(255,255,255,0.03)', 'rgba(46,184,114,0.10)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.06)']}
          />

          <div className="grid gap-8 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,2fr)] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#F0D580] ring-1 ring-white/15 sm:text-sm">
                <span className="size-1.5 rounded-full bg-[#F0D580]" aria-hidden="true" />
                পরিসংখ্যান
              </span>
              <h2 id="school-calculation-title" className="mt-3 text-2xl font-bold leading-snug sm:text-3xl lg:text-[2rem]">
                বিদ্যালয় এক নজরে
              </h2>
              <Link
                href="/about/students"
                className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-[#F0D580] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F0D580]"
              >
                শ্রেণিভিত্তিক শিক্ষার্থী তথ্য
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>

            <div>
              {homeLoading ? (
                <div role="status" aria-label="একাডেমিক পরিসংখ্যান লোড হচ্ছে" className="grid grid-cols-2 gap-4">
                  {[0, 1].map((index) => (
                    <div key={index} aria-hidden="true" className="lp-glass-dark space-y-3 rounded-2xl p-5 motion-safe:animate-pulse">
                      <div className="h-3 w-20 max-w-full rounded bg-white/20" />
                      <div className="h-8 w-14 rounded bg-white/20" />
                    </div>
                  ))}
                </div>
              ) : homeError || schoolMetrics.length === 0 ? (
                <div role={homeError ? 'alert' : undefined} className="text-sm text-white/85">
                  <p>{homeError ? 'একাডেমিক পরিসংখ্যান লোড করা যায়নি।' : 'একাডেমিক পরিসংখ্যান এখনো প্রকাশিত হয়নি।'}</p>
                  {homeError && (
                    <button type="button" onClick={refetchHome} className="mt-2 min-h-10 font-semibold text-[#F0D580] underline underline-offset-4 cursor-pointer">
                      পুনরায় চেষ্টা করুন
                    </button>
                  )}
                </div>
              ) : (
                <dl className={`grid gap-3 sm:gap-4 ${schoolMetrics.length >= 3 ? 'grid-cols-1 min-[420px]:grid-cols-3' : 'grid-cols-2'}`}>
                  {schoolMetrics.map(({ label, value, icon: Icon }) => (
                    <div key={label} className="lp-glass-dark flex min-w-0 flex-col rounded-2xl p-4 sm:p-5">
                      <dt className="flex items-center gap-2 text-xs font-medium leading-snug text-white/80 sm:text-sm">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                          <Icon className="size-4 text-[#F0D580]" aria-hidden="true" />
                        </span>
                        <span>{label}</span>
                      </dt>
                      <dd className="mt-auto pt-4 text-3xl font-extrabold leading-none tracking-tight tabular-nums sm:text-4xl lg:text-5xl">
                        {toBanglaDigits(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </Reveal>

        {/* SECTION 5: FACULTY & STAFF PREVIEW */}
        {homeLoading || homeError ? (
          <section id="faculty-staff" className="scroll-mt-24 space-y-8">
            <SectionHeading eyebrow="আমাদের মানুষ" title="শিক্ষকমণ্ডলী ও কর্মকর্তা-কর্মচারীবৃন্দ" />
            <HomeSectionState loading={homeLoading} error={homeError} label="শিক্ষক ও কর্মচারীর তালিকা"
              empty="কোনো শিক্ষক বা কর্মচারীর তথ্য প্রকাশিত নেই।" retry={refetchHome}
              skeleton={<div className="grid grid-cols-1 gap-5 min-[420px]:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((index) => <div key={index} className="lp-glass rounded-3xl p-6"><div className="mx-auto size-24 rounded-full bg-surface-muted" /><div className="mx-auto mt-5 h-4 w-2/3 rounded bg-surface-muted" /><div className="mx-auto mt-3 h-3 w-1/2 rounded bg-surface-muted" /></div>)}</div>} />
          </section>
        ) : <FacultyStaffPreviewSection teachers={activeTeachers} staff={activeStaff} />}

        {/* SECTION 6: OUR STARS / NOTABLE ALUMNI SLIDER */}
        {starsLoading ? (
          <section id="our-stars" className="space-y-8">
            <SectionHeading eyebrow="কৃতি শিক্ষার্থী ও অ্যালামনাই" title="কৃতি শিক্ষার্থী ও অ্যালামনাই" />
            <HomeSectionState loading={true} error={false} label="অ্যালামনাই তালিকা"
              empty="" retry={refetchStars}
              skeleton={<div className="flex gap-5 overflow-hidden">{[0, 1, 2].map((index) => <div key={index} className="lp-glass w-64 shrink-0 rounded-3xl"><div className="h-40 rounded-t-3xl bg-surface-muted" /><div className="m-4 h-4 w-1/2 rounded bg-surface-muted" /><div className="m-4 h-3 w-3/4 rounded bg-surface-muted" /></div>)}</div>} />
          </section>
        ) : starsError ? (
          <section id="our-stars" className="space-y-8">
            <SectionHeading eyebrow="কৃতি শিক্ষার্থী ও অ্যালামনাই" title="কৃতি শিক্ষার্থী ও অ্যালামনাই" />
            <HomeSectionState loading={false} error={true} label="অ্যালামনাই তালিকা"
              empty="" retry={refetchStars} skeleton={null} />
          </section>
        ) : stars?.length ? (
          <InstitutionStarsSliderSection stars={stars} />
        ) : null}

        {/* SECTION 7: PUBLISHED ADMISSION CAMPAIGN BANNER */}
        {admission && <HomeAdmissionBanner admissionContent={admission} />}

        {/* SECTION 8: CAMPUS LIFE GALLERY */}
        {!homeLoading && !homeError && (
          <HomeCampusLifeSection
            galleries={homeData?.galleries ?? []}
            galleryMedia={homeData?.galleryMedia ?? []}
          />
        )}

        {/* SECTION 9: UNIFIED NEWS, EVENTS & ACHIEVEMENTS */}
        <HomeNewsSection
          news={homeData?.news ?? []}
          events={homeData?.events ?? []}
          eventCategories={homeData?.eventCategories ?? []}
          achievements={homeData?.achievements ?? []}
          loading={homeLoading}
          error={homeError}
          onRetry={refetchHome}
        />

        {/* SECTION 10: CONTACT & CAMPUS LOCATION MAP */}
        <div id="contact-location" className="scroll-mt-24">
          {homeLoading || homeError ? (
            <div className="lp-glass rounded-3xl p-6 sm:p-8">
              <HomeSectionState
                loading={homeLoading}
                error={homeError}
                label="যোগাযোগ ও বিদ্যালয় অবস্থান"
                empty=""
                retry={refetchHome}
                skeleton={
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-5 space-y-3">
                      <div className="h-4 w-1/2 rounded bg-surface-muted" />
                      <div className="h-7 w-3/4 rounded bg-surface-muted" />
                      <div className="h-4 w-full rounded bg-surface-muted" />
                      <div className="h-10 w-2/3 rounded bg-surface-muted mt-4" />
                    </div>
                    <div className="lg:col-span-7 h-72 rounded-2xl bg-surface-muted" />
                  </div>
                }
              />
            </div>
          ) : (
            <HomeContactMapSection
              schoolName={profile?.name || 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়'}
              contactInfo={{
                id: contactInfo?.id ?? 'contact-fallback',
                address: contactInfo?.address || profile?.address || '',
                phone: contactInfo?.phone || profile?.phone || null,
                email: contactInfo?.email || profile?.email || null,
                mapUrl: contactInfo?.mapUrl ?? null,
                createdAt: contactInfo?.createdAt ?? '',
                updatedAt: contactInfo?.updatedAt ?? '',
              }}
            />
          )}
        </div>
        </div>
      </div>

      {viewerNotice && (
        <div
          className="fixed inset-0 z-50 bg-[#040A20]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={viewerNotice.title}
        >
          <div className="lp-glass max-w-4xl w-full max-h-[90vh] overflow-y-auto rounded-3xl p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <h3 className="text-base font-semibold text-primary font-bn truncate">
                {viewerNotice.title}
              </h3>
              <button
                type="button"
                onClick={() => setViewerNotice(null)}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3.5 py-1.5 text-sm font-semibold text-foreground hover:bg-border cursor-pointer"
              >
                <X className="size-4" aria-hidden="true" />
                বন্ধ করুন
              </button>
            </div>
            <NoticeDocumentViewer notice={viewerNotice} showFullPageLink />
          </div>
        </div>
      )}
    </div>
    </MotionConfig>
  );
}
