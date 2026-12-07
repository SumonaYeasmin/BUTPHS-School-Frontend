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
  Briefcase,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  DoorOpen,
  FlaskConical,
  Globe,
  GraduationCap,
  Landmark,
  Layers,
  Map as MapIcon,
  MonitorPlay,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useGetPublicStarsQuery } from '@/src/features/content/api/content.api';
import { safeWebsiteUrl } from '@/src/lib/website-url';
import { SCHOOL_INFO } from '@/src/config/school';
import { CAMPUS_PHOTOS } from '@/src/components/shared/Feedback';
import { extractYouTubeVideoId } from '@/src/features/community/utils/media';
import {
  FacultyStaffPreviewSection,
  WhyStudyShowcaseSection,
} from '@/src/components/home/HomeShowcaseSliders';
import { InstitutionStarsSpotlight } from '@/src/components/home/InstitutionStarsSpotlight';
import { CountUp, Reveal, RiverWaves, SectionHeading, sectionActionClass } from '@/src/components/home/landing/LandingUI';
import { HomeAdmissionBanner } from '@/src/features/home/components/HomeAdmissionBanner';
import { HomeContactMapSection } from '@/src/features/home/components/HomeContactMapSection';
import { HomeNewsSection } from '@/src/features/home/components/HomeNewsSection';
import { NoticeDocumentViewer } from '@/src/components/shared/NoticeDocumentViewer';
import { useGetPublicNoticesQuery } from '@/src/features/notices/api/notices.api';
import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { toBanglaDigits } from '@/src/utils/butphs-notice-utils';
import type { Notice } from '@/src/types/entities';
import { NoticeStatus, StaffType } from '@/src/types/enums';


const quickLinkIcons = {
  'clipboard-check': ClipboardCheck,
  award: Award,
  calendar: Calendar,
  book: BookOpen,
  globe: Globe,
  'external-link': ArrowUpRight,
  download: Download,
};

const NEW_NOTICE_WINDOW_DAYS = 7;

/** Returns the badge to show next to a ticker notice: urgent wins over new; null when neither. */
function getNoticeBadge(notice: { isUrgent?: boolean; publishedAt?: string | null; createdAt: string }): 'urgent' | 'new' | null {
  if (notice.isUrgent) return 'urgent';
  const ts = new Date(notice.publishedAt ?? notice.createdAt).getTime();
  if (Number.isNaN(ts)) return null;
  const ageMs = Date.now() - ts;
  return ageMs >= 0 && ageMs <= NEW_NOTICE_WINDOW_DAYS * 86_400_000 ? 'new' : null;
}

const noticeDateFormat = new Intl.DateTimeFormat('bn-BD', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka' });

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

const heroHeight = 'min-h-[560px] sm:min-h-[620px] lg:min-h-[clamp(660px,calc(90svh-108px),780px)]';
// Keep the mobile crop with the photograph when banners are reordered.
const mobileHeroFrames = new Map([
  ['c268fb6c889bce9163d523a0b0530603.jpeg', 'object-[66%_center]'], // Entrance gate
  ['75f8bd64efdefb09bcf6fbe772c3f4e5.jpeg', 'object-[44%_center]'], // Shaheed Minar
  ['8468e74c6a3008c6df93764174313669.jpeg', 'object-[35%_center]'], // Courtyard tree
  ['1a6b73645a6448705cbbe0578273b64f.jpeg', 'object-[46%_center]'], // School building
]);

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
  const stats = homeData?.stats;
  const publishStudentStats = profile?.publishStudentCount && academicYear;
  const heritageYears = profile?.establishedYear ? new Date().getFullYear() - profile.establishedYear : null;
  const campusMetrics = [
    { label: 'মোট জমি', value: profile?.campusLandDecimals, icon: MapIcon, detail: 'শতক' },
    { label: 'ভবন', value: profile?.campusBuildingCount, icon: Building2 },
    { label: 'শ্রেণিকক্ষ', value: profile?.campusClassroomCount, icon: DoorOpen },
    { label: 'ল্যাব', value: profile?.campusLabCount, icon: FlaskConical },
    { label: 'মাল্টিমিডিয়া শ্রেণিকক্ষ', value: profile?.campusMultimediaRoomCount, icon: MonitorPlay },
  ].filter((metric): metric is typeof metric & { value: number } => typeof metric.value === 'number');
  const schoolMetrics: Array<{ label: string; icon: typeof Landmark; value?: number; text?: string; suffix?: string; hint?: string }> = [
    { label: 'বছরের ঐতিহ্য', icon: Landmark, value: heritageYears && heritageYears > 0 ? heritageYears : undefined, suffix: '+', hint: profile?.establishedYear ? 'স্থাপিত ' + toBanglaDigits(profile.establishedYear) : undefined },
    { label: 'শ্রেণি', icon: GraduationCap, text: classRange ?? (classLevels.length ? classLevels.join(', ') : undefined), value: classRange || classLevels.length ? undefined : stats?.totalClasses ?? undefined },
    { label: 'শাখা', icon: Layers, value: stats?.totalSections ?? undefined },
    { label: 'শিক্ষক', icon: Users, value: stats?.totalTeachers ?? undefined },
    { label: 'কর্মকর্তা ও কর্মচারী', icon: Briefcase, value: stats ? Math.max(0, stats.totalStaff - stats.totalTeachers) : undefined },
    { label: 'মোট শিক্ষার্থী', icon: GraduationCap, value: publishStudentStats ? stats?.totalStudents : undefined },
    { label: 'নতুন ভর্তি', icon: Users, value: publishStudentStats ? stats?.newAdmissions ?? undefined : undefined },
  ].filter((metric) => metric.value != null || metric.text);
  const contactInfo = homeData?.contactInfo;
  const showcaseVideo = useMemo(() => {
    const publishedGalleryIds = new Set(
      (homeData?.galleries ?? []).filter((g) => g.isPublished).map((g) => g.id)
    );
    const galleryVideo = [...(homeData?.galleryMedia ?? [])]
      .filter((m) => m.mediaType === 'VIDEO' && publishedGalleryIds.has(m.galleryId))
      .sort((a, b) => a.sortOrder - b.sortOrder)[0];

    const customHomeVideoUrl = profile?.socialLinks?.homeVideoUrl?.trim() || '';
    const profileYoutubeUrl = profile?.socialLinks?.youtube?.trim() || '';
    const validProfileYoutube = extractYouTubeVideoId(profileYoutubeUrl) ? profileYoutubeUrl : '';

    const url =
      customHomeVideoUrl ||
      (galleryVideo?.mediaUrl?.trim() ?? '') ||
      validProfileYoutube ||
      SCHOOL_INFO.homeVideoUrl;

    const title =
      profile?.socialLinks?.homeVideoTitle?.trim() ||
      (!customHomeVideoUrl && galleryVideo?.caption?.trim()) ||
      SCHOOL_INFO.homeVideoTitle;

    return { url, title };
  }, [homeData?.galleries, homeData?.galleryMedia, profile?.socialLinks]);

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
    () => homeData?.staff ?? [],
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
  const schoolDetails = [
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

    return (
      <Link
        key={`${keyPrefix}-${notice.id}`}
        href={`/notices/${notice.id}`}
        className="group relative flex items-center gap-4 rounded-2xl px-3 py-3 transition-colors hover:bg-primary/[0.04] sm:px-4 not-last:after:absolute not-last:after:inset-x-3 not-last:after:bottom-0 not-last:after:h-px not-last:after:bg-border sm:not-last:after:inset-x-4"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="line-clamp-2 text-base font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
            {notice.title}
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="sr-only">প্রকাশের তারিখ: </span>
            <time className="tabular-nums" dateTime={notice.publishedAt ?? notice.createdAt}>{noticeDateFormat.format(pubDate)}</time>
            {isRecent && (
              <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-bold leading-none text-white">
                {'নতুন'}
              </span>
            )}
            <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold leading-none ${notice.isUrgent ? 'border-destructive/30 bg-destructive/10 text-destructive' : 'border-border bg-surface-muted text-foreground/80'}`}>
              {notice.isUrgent ? 'জরুরি' : 'সাধারণ'}
            </span>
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
      className={`grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4`}
    >
      {quickLinks.map((item, idx) => {
        const { Icon } = item;
        const isExternal = !item.href.startsWith('/') && new URL(item.href).origin !== globalThis.location?.origin;
        const DirectionArrow = isExternal ? ArrowUpRight : ArrowRight;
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
              className={`group relative flex h-full min-h-14 items-center gap-2.5 overflow-hidden rounded-xl py-2.5 pl-2.5 pr-9 transition-all duration-300 ease-out sm:min-h-[4.5rem] sm:gap-3.5 sm:py-3 sm:pl-4 sm:pr-11 motion-safe:hover:-translate-y-0.5 ${
                onDark
                  ? 'border border-white/25 bg-white/10 text-white shadow-[0_4px_18px_-6px_rgba(0,0,0,0.45)] backdrop-blur-md hover:border-[#C4A449]/70 hover:bg-white/[0.18] hover:shadow-[0_10px_28px_-8px_rgba(0,0,0,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
                  : 'lp-glass hover:shadow-xl'
              }`}
            >
              {/* gold accent bar that grows on hover */}
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1 origin-center scale-y-0 bg-[#C4A449] transition-transform duration-300 group-hover:scale-y-100 group-focus-visible:scale-y-100"
              />
              {Icon && (
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-300 sm:size-11 ${
                    onDark
                      ? 'bg-white/15 text-[#F0D580] ring-1 ring-white/25 group-hover:bg-[#C4A449] group-hover:text-[#081642] group-hover:ring-[#C4A449]'
                      : 'bg-secondary/10 text-secondary ring-1 ring-secondary/20 group-hover:bg-secondary group-hover:text-secondary-foreground'
                  }`}
                >
                  <Icon className="size-[18px] sm:size-5" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0">
                <h2 className={`text-sm font-semibold leading-snug sm:text-base ${onDark ? 'text-white' : 'text-primary'}`}>
                  {item.title}
                </h2>
                {isBoardResult && profile?.eiin && (
                  <p className={`mt-0.5 text-xs ${onDark ? 'text-white/75' : 'text-muted-foreground'}`}>
                    প্রতিষ্ঠানভিত্তিক ফল · EIIN {profile.eiin}
                  </p>
                )}
              </div>
              <DirectionArrow
                aria-hidden="true"
                className={`absolute right-3 top-1/2 size-4 -translate-y-1/2 transition-all duration-300 group-hover:translate-x-0.5 sm:right-4 ${
                  onDark ? 'text-white/70 group-hover:text-[#F0D580]' : 'text-secondary/70 group-hover:text-secondary'
                }`}
              />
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
            <Bell className="w-3.5 h-3.5 animate-bell-ring" aria-hidden="true" />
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
                      {(() => {
                        const badge = getNoticeBadge(notice);
                        if (!badge) return null;
                        return (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-bold leading-none ${badge === 'urgent' ? 'bg-[#D62828] text-white' : 'bg-[#F0D580] text-[#081642]'}`}
                          >
                            {badge === 'urgent' ? 'জরুরি' : 'নতুন'}
                          </span>
                        );
                      })()}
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
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 sm:h-16 lg:h-20"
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
                  className={`h-full w-full object-cover ${mobileHeroFrames.get(slide.image.split(/[?#]/)[0].split('/').pop() ?? '') ?? 'object-center'} sm:object-center ${idx === slideIndex ? 'lp-kenburns' : ''}`}
                />
              </div>
            ))}
          </div>

          {/* Contrast behind hero text and navigation */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#081642]/95 via-[#0B1E59]/55 to-[#081642]/10" aria-hidden="true" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#081642]/85 via-transparent to-transparent" aria-hidden="true" />

          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 pb-14 pt-5 sm:px-6 sm:pb-24 sm:pt-14 lg:px-8 lg:pb-26 lg:pt-16">
            <div className="flex flex-1 flex-col justify-center">
              <div className="max-w-4xl">
                <div aria-live={autoplayActive ? 'off' : 'polite'}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeSlide.id}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.5, ease: EASE_OUT }}
                      className="space-y-2 sm:space-y-3.5"
                    >
                      <h1 className="text-[1.9rem] font-extrabold leading-[1.18] tracking-tight text-white text-wrap drop-shadow-[0_2px_18px_rgba(4,10,32,0.45)] sm:text-[2.75rem] lg:text-[3.25rem]">
                        {activeSlide.title}
                      </h1>
                      {activeSlide.subtitle && (
                        <p className="max-w-2xl text-base leading-relaxed text-white/85 sm:text-[1.0625rem]">
                          {activeSlide.subtitle}
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {schoolDetails && <p className="mt-3 text-sm text-white/85">{schoolDetails}</p>}

                <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-7 sm:gap-3">
                  {activeSlide.ctaHref && activeSlide.ctaLabel && <Link
                    href={activeSlide.ctaHref}
                    className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-school-green px-3 sm:h-12 sm:px-6 text-base font-semibold text-white shadow-[0_12px_32px_-10px_rgba(14,122,67,0.85)] ring-1 ring-white/20 transition-all hover:bg-[#0B6B3A] hover:shadow-[0_16px_40px_-10px_rgba(14,122,67,0.95)]"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>}
                  {activeSlide.ctaHref !== '/notices' && (
                    <a
                      href="#notice-board"
                      className="lp-glass-dark inline-flex min-h-11 items-center gap-2 rounded-full px-3 sm:h-12 sm:px-6 text-base font-semibold text-white transition-colors hover:bg-white/20"
                    >
                      <Bell className="size-4" aria-hidden="true" />
                      <span>নোটিশ বোর্ড</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            {heroSlides.length > 1 && (
              <div className="mt-2 flex items-center justify-between gap-4 sm:mt-9 sm:items-end lg:mt-10">
                <span className="text-base font-semibold tabular-nums text-white sm:hidden">
                  {toBanglaDigits(slideIndex + 1)} / {toBanglaDigits(heroSlides.length)}
                </span>
                <div
                  role="tablist"
                  aria-label="হিরো ব্যানার স্লাইড নির্বাচন"
                  className="hidden sm:flex sm:flex-wrap sm:gap-6"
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

                <div className="flex shrink-0 items-center gap-2">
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

            {quickLinks.length > 0 && <div className="mt-3 sm:mt-8">{renderQuickLinks(true)}</div>}
          </div>

          <RiverWaves
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 sm:h-16 lg:h-20"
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
      <div className="relative isolate [container-type:inline-size]">
        <div
          className="lp-ambient pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,transparent,#000_7rem)]"
          aria-hidden="true"
        />
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-12 sm:pb-16 space-y-20 sm:space-y-24">
        {/* SECTION 1: NOTICE BOARD + CHAIRMAN & HEAD TEACHER MESSAGES */}
        <Reveal as="section" id="notice-board" ariaLabelledby="notice-board-title" className="scroll-mt-24 space-y-8">
          <SectionHeading
            id="notice-board-title"
            title="ডিজিটাল নোটিশ বোর্ড"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start lg:items-stretch">
            <div className="lg:col-span-8 border border-border bg-surface rounded-2xl overflow-hidden flex flex-col">
              <div className="flex flex-col gap-3 border-b border-primary/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-center gap-3">
                  <div role="tablist" aria-label="নোটিশ বিভাগ" className="inline-flex rounded-full bg-primary/[0.06] p-1 ring-1 ring-primary/10">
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
                    className="h-10 w-full rounded-full border border-primary/10 bg-surface/80 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25"
                  />
                </div>
              </div>

              {noticesLoading || (noticesFetching && latestNotices.length === 0) ? (
                <div role="status" aria-label="ডিজিটাল নোটিশ বোর্ড লোড হচ্ছে" aria-busy="true" className="p-5 space-y-3">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <div key={idx} className="h-16 rounded-2xl bg-primary/[0.05] animate-pulse" />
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
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 bg-gradient-to-r from-primary/[0.04] via-secondary/[0.04] to-transparent px-4 py-3.5 sm:px-5">
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Bell className="size-4 text-secondary animate-bell-ring" aria-hidden="true" />
                      <span>
                        {`সর্বশেষ ${toBanglaDigits(Math.min(latestNotices.length, 5))}টি বিজ্ঞপ্তি দেখানো হচ্ছে`}
                      </span>
                    </p>
                    <Link
                      href="https://bteb.gov.bd/pages/notices"
                      className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-secondary"
                    >
                      <span>{'সকল নোটিশ দেখুন'}</span>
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
              <article key={entry.id} className="relative flex-1 rounded-r-2xl border-l-2 border-primary/20 bg-surface p-5">
                <div className="relative flex items-start gap-4">
                  {entry.photo && (
                    <div className="w-[76px] shrink-0 overflow-hidden rounded-2xl bg-surface-muted sm:w-[88px]">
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
                <p className="relative mt-4 line-clamp-3 text-base leading-relaxed text-foreground/85">
                  “{entry.message}”
                </p>
                <Link
                  href={entry.type === 'CHAIRMAN' ? '/about/chairman-message' : '/about/head-teacher-message'}
                  className="relative mt-4 flex items-center justify-end gap-1.5 text-base font-semibold text-primary transition-colors hover:text-secondary"
                >
                  <span>সম্পূর্ণ বাণী পড়ুন</span>
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </article>
            ))}
            </div>
          </div>
        </Reveal>

        {/* FACULTY & STAFF PREVIEW */}
        {homeLoading || homeError ? (
          <section id="faculty-staff" className="scroll-mt-24 space-y-8">
            <SectionHeading title="শিক্ষকমণ্ডলী ও কর্মকর্তা-কর্মচারীবৃন্দ" />
            <HomeSectionState loading={homeLoading} error={homeError} label="শিক্ষক ও কর্মচারীর তালিকা"
              empty="কোনো শিক্ষক বা কর্মচারীর তথ্য প্রকাশিত নেই।" retry={refetchHome}
              skeleton={<div className="grid grid-cols-1 gap-5 min-[420px]:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((index) => <div key={index} className="lp-glass rounded-3xl p-6"><div className="mx-auto size-24 rounded-full bg-surface-muted" /><div className="mx-auto mt-5 h-4 w-2/3 rounded bg-surface-muted" /><div className="mx-auto mt-3 h-3 w-1/2 rounded bg-surface-muted" /></div>)}</div>} />
          </section>
        ) : <FacultyStaffPreviewSection teachers={activeTeachers} staff={activeStaff} />}

        {/* UNIFIED NEWS, EVENTS & ACHIEVEMENTS */}
        <HomeNewsSection
          news={homeData?.news ?? []}
          events={homeData?.events ?? []}
          eventCategories={homeData?.eventCategories ?? []}
          achievements={homeData?.achievements ?? []}
          loading={homeLoading}
          error={homeError}
          onRetry={refetchHome}
        />

        {/* UNIFIED WHY STUDY, YOUTUBE SHOWCASE & DIGITAL ATTENDANCE */}
        <WhyStudyShowcaseSection
          description={profile?.description}
          videoUrl={showcaseVideo.url}
          videoTitle={showcaseVideo.title}
        />

        {/* SCHOOL AT A GLANCE: ANIMATED STATS + CAMPUS INFRASTRUCTURE */}
        <Reveal as="section" id="structural-info" ariaLabelledby="structural-info-title" className="scroll-mt-24 space-y-5 sm:space-y-6">
          <div id="school-calculation" className="scroll-mt-24" />
          <SectionHeading
            id="structural-info-title"
            title="বিদ্যালয় এক নজরে"
            description={academicYear ? 'শিক্ষাবর্ষ ' + toBanglaDigits(academicYear) + ' অনুযায়ী বিদ্যালয়ের বর্তমান চিত্র।' : 'বিদ্যালয়ের বর্তমান চিত্র।'}
          />

          <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_18px_42px_-32px_rgba(16,42,120,0.42)]">
            {homeLoading || homeError || !stats ? (
              <div className="p-5 sm:p-7">
                <HomeSectionState loading={homeLoading} error={homeError} label="বিদ্যালয়ের পরিসংখ্যান"
                  empty="একাডেমিক পরিসংখ্যান এখনো প্রকাশিত হয়নি।" retry={refetchHome}
                  skeleton={<div className="h-28 rounded-xl bg-surface-muted" />} />
              </div>
            ) : (
              <>
                <div className="overflow-hidden">
                <dl className="-mb-px -mr-px grid [grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr))]">
                  {schoolMetrics.map(({ label, value, text, suffix, hint, icon: Icon }) => (
                    <div key={label} className="group relative flex flex-col gap-3 border-b border-r border-border bg-surface p-4 transition-colors hover:bg-tint-blue/60 sm:p-5">
                      <span className="grid size-10 place-items-center rounded-xl bg-tint-blue text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <div>
                        <dd className="text-3xl font-extrabold leading-none tabular-nums text-primary sm:text-4xl">
                          {value != null ? (
                            <><CountUp value={value} format={toBanglaDigits} />{suffix}</>
                          ) : text}
                        </dd>
                        <dt className="mt-2 text-base font-semibold leading-snug text-foreground">{label}</dt>
                        {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
                      </div>
                    </div>
                  ))}
                </dl>
                </div>

                {campusMetrics.length > 0 && (
                  <div className="border-t border-border bg-tint-blue/40 p-4 sm:p-5">
                    <p className="mb-3 text-sm font-bold uppercase tracking-wide text-secondary">ক্যাম্পাস অবকাঠামো</p>
                    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                      {campusMetrics.map(({ label, value, icon: Icon, detail }) => (
                        <li key={label} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                            <Icon className="size-[18px]" aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xl font-extrabold leading-none tabular-nums text-primary">
                              <CountUp value={value} format={toBanglaDigits} />
                              {detail && <span className="ml-1 text-sm font-medium text-muted-foreground">{detail}</span>}
                            </span>
                            <span className="mt-1 block text-sm leading-snug text-muted-foreground">{label}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-0 border-t border-border bg-surface-muted/50 px-4 py-0.5 sm:px-5">
              <Link href="/about/facilities" className={sectionActionClass}>
                <span>অবকাঠামো ও সুবিধা</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href="/about/students" className={sectionActionClass}>
                <span>শ্রেণিভিত্তিক শিক্ষার্থী তথ্য</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Reveal>

        {/* OUR STARS / NOTABLE ALUMNI SLIDER */}
        {starsLoading ? (
          <section id="our-stars" className="space-y-8">
            <SectionHeading title="কৃতি শিক্ষার্থী ও অ্যালামনাই" />
            <HomeSectionState loading={true} error={false} label="অ্যালামনাই তালিকা"
              empty="" retry={refetchStars}
              skeleton={<div className="flex gap-5 overflow-hidden">{[0, 1, 2].map((index) => <div key={index} className="lp-glass w-64 shrink-0 rounded-3xl"><div className="h-40 rounded-t-3xl bg-surface-muted" /><div className="m-4 h-4 w-1/2 rounded bg-surface-muted" /><div className="m-4 h-3 w-3/4 rounded bg-surface-muted" /></div>)}</div>} />
          </section>
        ) : starsError ? (
          <section id="our-stars" className="space-y-8">
            <SectionHeading title="কৃতি শিক্ষার্থী ও অ্যালামনাই" />
            <HomeSectionState loading={false} error={true} label="অ্যালামনাই তালিকা"
              empty="" retry={refetchStars} skeleton={null} />
          </section>
        ) : stars?.length ? (
          <InstitutionStarsSpotlight stars={stars} />
        ) : null}

        {/* PUBLISHED ADMISSION CAMPAIGN BANNER */}
        {admission && <HomeAdmissionBanner admissionContent={admission} />}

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
