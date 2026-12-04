'use client';

import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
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
  Globe,
  Layers,
  Users,
} from 'lucide-react';
import { publicLayoutIdentity } from '@/src/config/public-layout';
import { useGetPublicStarsQuery } from '@/src/features/content/api/content.api';
import { safeWebsiteUrl } from '@/src/lib/website-url';
import { CAMPUS_PHOTOS } from '@/src/components/shared/Feedback';
import {
  FacultyStaffSliderSection,
  InstitutionStarsSliderSection,
  WhyStudyShowcaseSection,
} from '@/src/components/home/HomeShowcaseSliders';
import { HomeAdmissionBanner } from '@/src/features/home/components/HomeAdmissionBanner';
import { HomeCampusLifeSection } from '@/src/features/home/components/HomeCampusLifeSection';
import { HomeContactMapSection } from '@/src/features/home/components/HomeContactMapSection';
import { HomeNewsSection } from '@/src/features/home/components/HomeNewsSection';
import { NoticeDocumentViewer } from '@/src/components/shared/NoticeDocumentViewer';
import { useGetPublicNoticesQuery } from '@/src/features/notices/api/notices.api';
import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import { useGetPublicAcademicEventsQuery } from '@/src/services/academic/academic-event.api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { formatBanglaCalendarTile, toBanglaDigits } from '@/src/utils/butphs-notice-utils';
import type { Notice } from '@/src/types/entities';
import { NoticeStatus, StaffType } from '@/src/types/enums';
import { isDemoSeedTeacher } from '@/src/features/about/components/PublicTeachersListPage';

const quickLinkIcons = {
  'clipboard-check': ClipboardCheck,
  award: Award,
  calendar: Calendar,
  book: BookOpen,
  globe: Globe,
  'external-link': ArrowUpRight,
  download: Download,
};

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
    <div role={error ? 'alert' : undefined} className="rounded-xl border border-border bg-surface p-4 text-sm text-muted-foreground">
      <p>{error ? `${label} লোড করা যায়নি।` : empty}</p>
      {error && <button type="button" onClick={retry} className="mt-2 font-semibold text-primary underline">পুনরায় চেষ্টা করুন</button>}
    </div>
  );
}

const heroHeight = 'min-h-[600px] lg:h-[calc(100vh-80px)] lg:min-h-[620px] lg:max-h-[780px]';

type HomeNoticeTab = 'all' | 'urgent';

const NOTICE_TABS: Array<{ id: HomeNoticeTab; labelBn: string }> = [
  { id: 'all', labelBn: 'সব' },
  { id: 'urgent', labelBn: 'জরুরি' },
];

export function HomePage() {
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const [sliderFocused, setSliderFocused] = useState(false);
  const [noticeTab, setNoticeTab] = useState<HomeNoticeTab>('all');
  const [noticeQuery, setNoticeQuery] = useState('');
  const [debouncedNoticeQuery, setDebouncedNoticeQuery] = useState('');
  const [viewerNotice, setViewerNotice] = useState<Notice | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedNoticeQuery(noticeQuery.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [noticeQuery]);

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
  const { data: academicEvents = [], isLoading: calendarLoading, isError: calendarError, refetch: refetchCalendar } = useGetPublicAcademicEventsQuery();
  const schoolMetrics = [
    { label: 'সক্রিয় শ্রেণি', value: homeData?.stats?.totalClasses, icon: Layers },
    { label: 'সক্রিয় শিক্ষার্থী', value: homeData?.stats?.totalStudents, icon: Users },
    { label: 'শিক্ষকমণ্ডলী', value: homeData?.stats?.totalTeachers, icon: BookOpen },
  ].filter((metric): metric is typeof metric & { value: number } =>
    typeof metric.value === 'number' && metric.value > 0
  );
  const profile = homeData?.schoolProfile;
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
  }).slice(0, 4);

  useEffect(() => {
    if (sliderPaused || sliderFocused || heroSlides.length <= 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [sliderPaused, sliderFocused, heroSlides.length]);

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
    () => allStaff.filter((s) => s.staffType !== StaffType.TEACHER),
    [allStaff]
  );

  const messages = homeError ? [] : homeData?.leadershipMessages ?? [];
  const leadership = ['CHAIRMAN', 'PRINCIPAL'].flatMap((type) => {
    const message = messages.find((item) => item.type === type && item.isPublished);
    return message ? [message] : [];
  });
  const slideIndex = heroSlides.length ? activeSlideIdx % heroSlides.length : 0;
  const activeSlide = heroSlides[slideIndex];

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
        className="group flex items-start gap-3.5 px-4 sm:px-5 py-3.5 border-b border-border last:border-b-0 hover:bg-surface-muted/60 transition-colors cursor-pointer"
      >
        <span className="w-2.5 h-2.5 rounded-full bg-[#102A78] shrink-0 mt-2" />
        <div className="flex-1 min-w-0 space-y-1.5">
          <h3 className="text-base font-normal text-foreground group-hover:text-[#102A78] transition-colors leading-snug line-clamp-2">
            {notice.title}
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1 tabular-nums font-medium">
              <Calendar className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>{formattedDate}</span>
            </span>
            {showNewBadge && (
              <span className="px-1.5 py-0.5 rounded-sm bg-[#D32F2F] text-white text-sm font-bold leading-none">
                {'নতুন'}
              </span>
            )}
            <span className="px-2 py-0.5 rounded-sm bg-surface-muted border border-border text-sm font-medium text-foreground">
              {notice.isUrgent ? 'জরুরি' : 'সাধারণ'}
            </span>
            {notice.memoNo && (
              <span className="text-sm text-muted-foreground font-mono">
                {notice.memoNo}
              </span>
            )}
          </div>
        </div>
        <div className="shrink-0 self-center pl-2 text-muted-foreground group-hover:text-[#102A78] group-hover:translate-x-0.5 transition-all">
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </div>
      </Link>
    );
  };

  return (
    <div className="bg-background text-foreground">
      {/* TOP SCROLLING LATEST NOTICE MARQUEE */}
      {marqueeNotices.length > 0 && <div className="bg-[#102A78] dark:bg-[#0B173D] text-white border-b border-[#C4A449]/30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E2C15A] shrink-0 whitespace-nowrap pr-3 border-r border-white/15">
            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            <span>সাম্প্রতিক নোটিশ</span>
          </span>

          <div className="flex-1 overflow-hidden relative" aria-label="সাম্প্রতিক বিজ্ঞপ্তি স্ক্রল">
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
                      className="text-white/95 hover:text-[#E2C15A] transition-colors whitespace-nowrap cursor-pointer font-medium"
                    >
                      {notice.title}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <a
            href="#notice-board"
            className="hidden sm:inline-flex items-center gap-1 text-sm font-medium text-[#E2C15A] hover:underline shrink-0 whitespace-nowrap pl-3 border-l border-white/15"
          >
            <span>সব নোটিশ</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>}

      {/* Hero banner and quick links */}
      <div className="relative">
        {!activeSlide && (
          <HomeSectionState loading={homeLoading} error={homeError} label="প্রধান ব্যানার"
            empty="বর্তমানে কোনো ব্যানার প্রকাশিত নেই।" retry={refetchHome}
            skeleton={<div className={`flex items-center bg-[#081642] ${heroHeight}`}><div className="mx-auto w-full max-w-[1440px] space-y-4 px-4 sm:px-6 lg:px-8"><div className="h-10 w-3/4 max-w-xl rounded bg-white/15" /><div className="h-5 w-2/3 max-w-md rounded bg-white/10" /><div className="h-12 w-36 rounded-xl bg-white/15" /></div></div>} />
        )}
        {activeSlide && <div
          className={`relative flex items-center overflow-hidden bg-[#081642] ${heroHeight}`}
          onMouseEnter={() => setSliderPaused(true)}
          onMouseLeave={() => setSliderPaused(false)}
          onFocusCapture={() => setSliderFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setSliderFocused(false);
          }}
        >
          {heroSlides.map((slide, idx) => (
            <div
              key={slide.id}
              aria-hidden={idx !== slideIndex}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                idx === slideIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <img
                src={slide.image}
                alt=""
                className="w-full h-full object-cover object-center"
              />
            </div>
          ))}

          <div
            className="absolute inset-0 bg-gradient-to-r from-[#081642]/80 via-[#102A78]/45 to-transparent"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#081642]/75 via-transparent to-[#081642]/15"
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:pt-12 sm:pb-24 lg:pt-14 lg:pb-28">
            <div className="max-w-2xl space-y-4">

              <div className="space-y-2.5">
                <h1 className="text-3xl font-bold leading-[1.2] text-white drop-shadow-sm sm:text-4xl lg:text-5xl">
                  {activeSlide.title}
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-white/95 drop-shadow-xs sm:text-lg">
                  {activeSlide.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {activeSlide.ctaHref && activeSlide.ctaLabel && <Link
                  href={activeSlide.ctaHref}
                  className="inline-flex items-center gap-2 px-5 py-3 text-base font-semibold text-white bg-[#0074D9] hover:bg-[#005EB3] rounded-xl transition-colors shadow-lg shadow-[#081642]/40 border border-white/15"
                >
                  <span>{activeSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>}
              </div>
            </div>

            {heroSlides.length > 1 && <div className="mt-8 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="হিরো ব্যানার স্লাইড নির্বাচন"
                className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-5"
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
                      className={`group text-left py-1 transition-colors cursor-pointer ${
                        isActive ? 'text-white' : 'text-white/65 hover:text-white/95'
                      }`}
                    >
                      <span className="flex items-start gap-2 text-sm font-medium">
                        <span className="shrink-0 tabular-nums text-[#E2C15A]">
                          ০{toBanglaDigits(idx + 1)}
                        </span>
                        <span>{slide.title}</span>
                      </span>
                      <span
                        className={`block h-0.5 mt-1 rounded-full transition-all duration-300 ${
                          isActive ? 'w-full bg-[#C4A449]' : 'w-8 bg-white/25 group-hover:bg-white/45'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  aria-label="পূর্ববর্তী স্লাইড"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  aria-label="পরবর্তী স্লাইড"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>}
          </div>
        </div>}

        {/* 4 Floating Elevated Quick Links */}
        {quickLinks.length > 0 && <div className={`relative z-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 ${activeSlide ? "-mt-12 sm:-mt-14" : "pt-6"}`}>
          <nav
            aria-label="দ্রুত প্রবেশ লিংক"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4"
          >
            {quickLinks.map((item) => {
              const { Icon } = item;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="group bg-surface rounded-2xl border border-border hover:border-secondary shadow-md shadow-[#102A78]/5 hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 p-4 sm:p-5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {Icon && <span className="w-10 h-10 rounded-xl bg-[#0074D9]/10 border border-[#0074D9]/25 text-secondary group-hover:bg-[#102A78] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>}
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-primary group-hover:text-secondary transition-colors leading-snug">
                        {item.title}
                      </h2>
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-border flex items-center justify-between text-sm font-semibold text-secondary">
                    <span>প্রবেশ করুন</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>}
        {quickLinks.length === 0 && (
          <div className={`relative z-20 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 ${homeLoading ? '-mt-12 sm:-mt-14' : 'pt-6'}`}>
            <HomeSectionState loading={homeLoading} error={homeError} label="দ্রুত প্রবেশ লিংক"
              empty="বর্তমানে সক্রিয় কোনো দ্রুত লিংক নেই।" retry={refetchHome}
              skeleton={<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-28 rounded-2xl border border-border bg-surface p-4"><div className="h-9 w-9 rounded-lg bg-surface-muted" /><div className="mt-3 h-3 w-3/4 rounded bg-surface-muted" /></div>)}</div>} />
          </div>
        )}
      </div>

      {/* MAIN HOMEPAGE CONTENT SECTIONS */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10 sm:space-y-12">
        {/* SECTION 1: NOTICE BOARD + CHAIRMAN & HEAD TEACHER MESSAGES */}
        <section id="notice-board" className="scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-8 bg-surface border border-border rounded-2xl overflow-hidden flex flex-col shadow-xs">
              <div className="px-4 sm:px-5 py-3.5 border-b border-border flex items-center justify-between gap-3 bg-surface">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-secondary" aria-hidden="true" />
                  <h2 className="text-lg sm:text-xl font-bold text-primary">
                    ডিজিটাল নোটিশ বোর্ড
                  </h2>
                  {!noticesLoading && !noticesError && (
                    <span className="text-sm font-semibold text-[#102A78] bg-[#102A78]/10 border border-[#102A78]/20 px-2 py-0.5 rounded-full tabular-nums">
                      {toBanglaDigits(latestNotices.length)}
                    </span>
                  )}
                </div>

                <Link
                  href="/notices"
                  className="text-sm font-semibold text-primary hover:text-secondary inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>সকল নোটিশ</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="px-4 sm:px-5 py-2.5 bg-surface-muted/30 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div role="tablist" aria-label="নোটিশ বিভাগ" className="inline-flex bg-surface-muted p-0.5 rounded-lg self-start">
                  {NOTICE_TABS.map((tab) => {
                    const active = noticeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setNoticeTab(tab.id)}
                        className={`px-3 py-1.5 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#102A78] text-white shadow-xs'
                            : 'text-muted-foreground hover:text-primary'
                        }`}
                      >
                        {tab.id === 'all' ? 'সব বিজ্ঞপ্তি' : tab.labelBn}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-56">
                  <input
                    id="home-notice-search"
                    name="noticeSearch"
                    type="text"
                    value={noticeQuery}
                    onChange={(e) => setNoticeQuery(e.target.value)}
                    placeholder="স্মারক বা বিষয় খুঁজুন..."
                    aria-label="স্মারক বা বিষয় খুঁজুন"
                    className="w-full h-8 px-3 text-sm bg-surface border border-border rounded-md text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {noticesLoading || (noticesFetching && latestNotices.length === 0) ? (
                <div role="status" aria-label="ডিজিটাল নোটিশ বোর্ড লোড হচ্ছে" aria-busy="true" className="p-5 space-y-3">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <div key={idx} className="h-14 rounded-xl bg-surface-muted animate-pulse" />
                  ))}
                </div>
              ) : noticesError ? (
                <div className="min-h-[280px] flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <p className="text-sm font-medium text-destructive">
                    {'সার্ভার থেকে নোটিশ লোড করতে সমস্যা হয়েছে।'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void refetchNotices()}
                    className="px-3.5 py-1.5 rounded-lg text-sm font-semibold bg-[#102A78] text-white hover:bg-[#0074D9] transition-colors cursor-pointer"
                  >
                    {'পুনরায় চেষ্টা করুন'}
                  </button>
                </div>
              ) : latestNotices.length === 0 ? (
                <div className="min-h-[210px] flex items-center justify-center p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    {noticeTab === 'urgent'
                      ? 'বর্তমানে কোনো জরুরি বিজ্ঞপ্তি প্রকাশিত নেই।'
                      : 'বর্তমানে কোনো প্রকাশিত বিজ্ঞপ্তি নেই।'}
                  </p>
                </div>
              ) : (
                <div className={noticesFetching ? 'bg-surface opacity-70 transition-opacity' : 'bg-surface'}>
                  {latestNotices.slice(0, 5).map((n) => renderNoticeRow(n, 'latest'))}
                </div>
              )}
            </div>

            <div className="lg:col-span-4 flex flex-col gap-4">
            {leadership.length === 0 && (
              <HomeSectionState loading={homeLoading} error={homeError} label="নেতৃত্বের বাণী"
                empty="সভাপতি বা প্রধান শিক্ষকের কোনো বাণী প্রকাশিত নেই।" retry={refetchHome}
                skeleton={<div className="space-y-4">{[0, 1].map((index) => <div key={index} className="flex min-h-44 gap-4 rounded-2xl border border-border bg-surface p-5"><div className="h-24 w-20 shrink-0 rounded-xl bg-surface-muted" /><div className="flex-1 space-y-3"><div className="h-4 w-2/3 rounded bg-surface-muted" /><div className="h-3 rounded bg-surface-muted" /><div className="h-3 w-4/5 rounded bg-surface-muted" /></div></div>)}</div>} />
            )}
            {leadership.map((entry) => (
              <article key={entry.id} className="flex-1 bg-surface border border-border rounded-2xl p-4 sm:p-5 flex gap-4 items-start shadow-xs">
                {entry.photo && (
                  <div className="w-[76px] shrink-0 overflow-hidden rounded-xl border border-border bg-surface-muted sm:w-[96px]">
                    <img
                      src={resolveMediaUrl(entry.photo)}
                      alt={entry.personName}
                      width={80}
                      height={100}
                      loading="lazy"
                      className="block aspect-[4/5] w-full object-cover object-top"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0 flex flex-col justify-between h-full space-y-2">
                  <div>
                    <p className="text-sm font-semibold text-secondary">{entry.type === 'CHAIRMAN' ? 'সভাপতির বাণী' : 'প্রধান শিক্ষকের বাণী'}</p>
                    <h3 className="text-base font-semibold text-primary leading-snug truncate">
                      {entry.personName}
                    </h3>
                    <p className="text-sm text-muted-foreground truncate">
                      {entry.designation}
                    </p>
                  </div>
                  <p className="text-sm text-foreground/85 leading-relaxed line-clamp-3">
                    “{entry.message}”
                  </p>
                  <div className="pt-1">
                    <Link
                      href={`/about/leadership/${entry.id}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-secondary transition-colors"
                    >
                      <span>সম্পূর্ণ বাণী পড়ুন</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
            </div>
          </div>
        </section>

        {/* SECTION 2: WHY STUDY SHOWCASE */}
        <WhyStudyShowcaseSection motto={profile?.motto} />

        {/* SECTION 3: STRUCTURAL OVERVIEW BAR */}
        <section id="structural-info" className="scroll-mt-24">
          <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-primary leading-snug">
                  ক্যাম্পাস সুবিধা
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
                <Link
                  href="/about/facilities"
                  className="text-primary hover:text-secondary inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>সব সুবিধা ও ছবি দেখুন</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/academics/library"
                  className="text-secondary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>গ্রন্থাগার দেখুন</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {homeLoading || homeError || !homeData?.facilities?.some((facility) => facility.isActive) ? (
              <HomeSectionState loading={homeLoading} error={homeError} label="ক্যাম্পাস সুবিধা"
                empty="ক্যাম্পাস সুবিধার তথ্য এখনো প্রকাশিত হয়নি।" retry={refetchHome}
                skeleton={<div className="h-12 rounded-xl bg-surface-muted" />} />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {homeData.facilities.filter((facility) => facility.isActive).slice(0, 6).map((facility) => (
                  <li key={facility.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/50 p-3 text-sm font-semibold text-primary">
                    <Building2 className="size-4 shrink-0 text-secondary" aria-hidden="true" />
                    {facility.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* SECTION 4: ACADEMIC & ENROLLMENT STATISTICS */}
        <section id="school-calculation" className="scroll-mt-24 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-border">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-primary leading-snug">
                বিদ্যালয় এক নজরে
              </h2>
            </div>
            <Link
              href="/about/students"
              className="text-sm font-semibold text-secondary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>শ্রেণিভিত্তিক শিক্ষার্থী তথ্য</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
              <h3 className="text-base font-semibold text-primary">একাডেমিক পরিসংখ্যান</h3>
              {homeLoading || homeError || schoolMetrics.length === 0 ? (
                <HomeSectionState
                  loading={homeLoading}
                  error={homeError}
                  label="একাডেমিক পরিসংখ্যান"
                  empty="একাডেমিক পরিসংখ্যান এখনো প্রকাশিত হয়নি।"
                  retry={refetchHome}
                  skeleton={<div className="mt-4 grid grid-cols-2 gap-3">{[0, 1].map((index) => (
                    <div key={index} className="h-28 rounded-xl bg-surface-muted" />
                  ))}</div>}
                />
              ) : (
                <dl className="mt-4 flex flex-wrap gap-3">
                  {schoolMetrics.map(({ label, value, icon: Icon }) => (
                    <div key={label} className="min-w-32 flex-1 rounded-xl border border-border bg-surface-muted/40 p-3.5 sm:p-4">
                      <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                        <Icon className="size-4 shrink-0 text-secondary" aria-hidden="true" />
                        {label}
                      </dt>
                      <dd className="mt-2 text-3xl font-bold leading-none text-primary tabular-nums">
                        {toBanglaDigits(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
            <div className="flex flex-col items-start justify-center gap-3 rounded-2xl border border-[#C4A449]/40 bg-[#102A78] p-5 text-white sm:p-6">
              <div className="flex items-center gap-2.5">
                <Award className="size-5 text-[#E2C15A]" aria-hidden="true" />
                <h3 className="text-lg font-semibold">এসএসসি বোর্ড ফলাফল</h3>
              </div>
              <p className="text-sm leading-relaxed text-white/85">
                শিক্ষা বোর্ডের পোর্টালে ঢাকা বোর্ড, পরীক্ষার বছর ও EIIN {publicLayoutIdentity.eiin} দিয়ে প্রতিষ্ঠানভিত্তিক ফল দেখুন।
              </p>
              <a href="https://www.educationboardresults.gov.bd/v2/home" target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-white/10">
                বোর্ড ফলাফল দেখুন
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {/* SECTION 5: FACULTY & STAFF HORIZONTAL SLIDER */}
        {homeLoading || homeError ? (
          <section id="faculty-staff" className="space-y-4">
            <h2 className="text-2xl font-bold text-primary">শিক্ষকমণ্ডলী ও কর্মকর্তা-কর্মচারীবৃন্দ</h2>
            <HomeSectionState loading={homeLoading} error={homeError} label="শিক্ষক ও কর্মচারীর তালিকা"
              empty="কোনো শিক্ষক বা কর্মচারীর তথ্য প্রকাশিত নেই।" retry={refetchHome}
              skeleton={<div className="flex gap-4 overflow-hidden">{[0, 1, 2, 3].map((index) => <div key={index} className="w-64 shrink-0 rounded-2xl border border-border bg-surface"><div className="h-44 rounded-t-2xl bg-surface-muted" /><div className="m-4 h-4 w-2/3 rounded bg-surface-muted" /></div>)}</div>} />
          </section>
        ) : <FacultyStaffSliderSection teachers={activeTeachers} staff={activeStaff} />}

        {/* SECTION 6: EVENTS, ACHIEVEMENTS & ACADEMIC CALENDAR */}
        <section id="events-achievements" className="scroll-mt-24 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-border">
            <h2 className="text-2xl sm:text-3xl font-bold text-primary leading-snug">
              প্রাতিষ্ঠানিক অর্জন, সাম্প্রতিক অনুষ্ঠান ও একাডেমিক সূচি
            </h2>
            <Link
              href="/academics/calendar"
              className="text-sm font-semibold text-secondary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>সম্পূর্ণ ক্যালেন্ডার</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="min-w-0 space-y-3 rounded-xl border border-border bg-surface p-4 sm:p-5 flex flex-col justify-between">
              <div className="space-y-3">
                <h3 className="text-base font-bold text-primary">প্রাতিষ্ঠানিক অর্জন</h3>
                {homeLoading || homeError || !(homeData?.achievements?.some((item) => item.isPublished)) ? (
                  <HomeSectionState loading={homeLoading} error={homeError} label="প্রাতিষ্ঠানিক অর্জন" empty="প্রকাশিত অর্জনের তথ্য নেই।"
                    retry={refetchHome} skeleton={<div className="h-12 rounded bg-surface-muted" />} />
                ) : (
                  <ul className="divide-y divide-border">
                    {homeData.achievements.filter((item) => item.isPublished).slice(0, 3).map((item) => (
                      <li key={item.id} className="py-2">
                        <Link href="/achievements" className="group block text-sm font-medium text-primary hover:text-secondary transition-colors">
                          <span className="line-clamp-1">{item.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Link href="/achievements" className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline pt-1">
                <span>প্রাতিষ্ঠানিক অর্জন দেখুন</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="min-w-0 space-y-3 rounded-xl border border-border bg-surface p-4 sm:p-5 flex flex-col justify-between">
              <div className="space-y-3">
                <h3 className="text-base font-bold text-primary">সাম্প্রতিক অনুষ্ঠান</h3>
                {homeLoading || homeError || !(homeData?.events?.some((item) => item.isPublished)) ? (
                  <HomeSectionState loading={homeLoading} error={homeError} label="সাম্প্রতিক অনুষ্ঠান" empty="প্রকাশিত অনুষ্ঠানের তথ্য নেই।"
                    retry={refetchHome} skeleton={<div className="h-12 rounded bg-surface-muted" />} />
                ) : (
                  <ul className="divide-y divide-border">
                    {homeData.events.filter((item) => item.isPublished).slice(0, 3).map((item) => (
                      <li key={item.id} className="py-2">
                        <Link href={`/events/${item.id}`} className="group block text-sm font-medium text-primary hover:text-secondary transition-colors">
                          <span className="line-clamp-1">{item.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Link href="/events" className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline pt-1">
                <span>সাম্প্রতিক অনুষ্ঠান দেখুন</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="min-w-0 bg-surface border border-border rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-border">
                <h3 className="text-base font-bold text-primary">আসন্ন একাডেমিক সূচি</h3>
                <Calendar className="w-4 h-4 text-secondary" aria-hidden="true" />
              </div>
              {calendarLoading || calendarError || academicEvents.length === 0 ? (
                <HomeSectionState loading={calendarLoading} error={calendarError} label="একাডেমিক সূচি"
                  empty="আসন্ন কোনো একাডেমিক ইভেন্ট নেই।" retry={refetchCalendar}
                  skeleton={<div className="space-y-3 py-3">{[0, 1, 2, 3].map((index) => <div key={index} className="flex items-center gap-3"><div className="size-10 rounded bg-surface-muted" /><div className="h-3 w-2/3 rounded bg-surface-muted" /></div>)}</div>} />
              ) : (
                <ul className="divide-y divide-border flex-1">
                  {academicEvents.slice(0, 4).map((cal) => {
                    const tile = formatBanglaCalendarTile(cal.startDate);
                    return (
                      <li key={cal.id} className="py-2 flex items-center gap-3">
                        <div className="min-w-[58px] px-1.5 shrink-0 text-center bg-surface-muted border border-border rounded-lg py-1">
                          <span className="block text-sm font-bold text-primary tabular-nums leading-none">
                            {tile.dayBn}
                          </span>
                          <span className="block text-sm text-secondary mt-0.5">{tile.monthBn}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-primary truncate">
                            {cal.title}
                          </p>
                          <p className="text-sm text-muted-foreground truncate">{cal.description || cal.eventType}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 7: OUR STARS / NOTABLE ALUMNI SLIDER */}
        {!starsLoading && !starsError && stars?.length ? (
          <InstitutionStarsSliderSection stars={stars} />
        ) : (
          <section id="our-stars" className="space-y-4">
            <h2 className="text-2xl font-bold text-primary">কৃতি শিক্ষার্থী ও অ্যালামনাই</h2>
            <HomeSectionState loading={starsLoading} error={starsError} label="অ্যালামনাই তালিকা"
              empty="কোনো অ্যালামনাই প্রোফাইল প্রকাশিত নেই।" retry={refetchStars}
              skeleton={<div className="flex gap-4 overflow-hidden">{[0, 1, 2].map((index) => <div key={index} className="w-64 shrink-0 rounded-2xl border border-border bg-surface"><div className="h-36 rounded-t-2xl bg-surface-muted" /><div className="m-4 h-4 w-1/2 rounded bg-surface-muted" /><div className="m-4 h-3 w-3/4 rounded bg-surface-muted" /></div>)}</div>} />
          </section>
        )}

        {/* SECTION 8: PUBLISHED ADMISSION CAMPAIGN BANNER */}
        {admission && <HomeAdmissionBanner admissionContent={admission} />}

        {/* SECTION 9: CAMPUS LIFE GALLERY & LATEST NEWS */}
        {!homeLoading && !homeError && (
          <>
            <HomeCampusLifeSection
              galleries={homeData?.galleries ?? []}
              galleryMedia={homeData?.galleryMedia ?? []}
            />
            <HomeNewsSection news={homeData?.news ?? []} />
          </>
        )}

        {/* SECTION 10: CONTACT & CAMPUS LOCATION MAP (BHS 5+7 split layout with BUTPHS theme) */}
        <div id="contact-location" className="scroll-mt-24">
          {homeLoading || homeError ? (
            <div className="bg-surface border border-border rounded-2xl p-6 sm:p-8">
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
                    <div className="lg:col-span-7 h-72 rounded-xl bg-surface-muted" />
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

      {viewerNotice && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface border border-border rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-semibold text-primary font-bn truncate">
                {viewerNotice.title}
              </h3>
              <button
                type="button"
                onClick={() => setViewerNotice(null)}
                className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-surface-muted hover:bg-border text-foreground cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
            <NoticeDocumentViewer notice={viewerNotice} showFullPageLink />
          </div>
        </div>
      )}
    </div>
  );
}
