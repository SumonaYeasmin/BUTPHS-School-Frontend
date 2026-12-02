'use client';

import { useEffect, useMemo, useState } from 'react';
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
  Clock,
  Download,
  Eye,
  FlaskConical,
  Landmark,
  Layers,
  Library,
  Mail,
  MapPin,
  MonitorPlay,
  Phone,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { SCHOOL_INFO } from '@/src/config/school';
import { INSTITUTION_STARS } from '@/src/data/institutionStars';
import { SchoolVisualizations } from '@/src/components/shared/SchoolVisualizations';
import {
  FacultyStaffSliderSection,
  InstitutionStarsSliderSection,
  WhyStudyShowcaseSection,
} from '@/src/components/home/HomeShowcaseSliders';
import { NoticeDocumentViewer } from '@/src/components/shared/NoticeDocumentViewer';
import { useGetPublicNoticesQuery } from '@/src/features/notices/api/notices.api';
import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import { useGetPublicAcademicEventsQuery } from '@/src/services/academic/academic-event.api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { formatBanglaCalendarTile, toBanglaDigits } from '@/src/utils/butphs-notice-utils';
import type { Notice } from '@/src/types/entities';
import { StaffStatus, StaffType } from '@/src/types/enums';

interface HeroSlide {
  id: string;
  labelBn: string;
  kicker: string;
  headlineBn: string;
  subtitleBn: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  image: string;
  alt: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'heritage-campus',
    labelBn: 'ঐতিহ্যবাহী ক্যাম্পাস',
    kicker: `স্থাপিত ${SCHOOL_INFO.establishedBn}`,
    headlineBn: '১৮৯৮ সাল থেকে শিক্ষার আলো ছড়াচ্ছে বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়',
    subtitleBn:
      'উপসী, নড়িয়া, শরীয়তপুরে ১২৮ বছরের গৌরবময় ঐতিহ্য, নৈতিক শৃঙ্খলা ও আধুনিক ডিজিটাল শিক্ষাব্যবস্থার নির্ভরযোগ্য বিদ্যাপীঠ।',
    ctaLabel: 'অনলাইন ভর্তি আবেদন ২০২৭',
    ctaHref: '/others/online-admission',
    secondaryLabel: 'ফলাফল দেখুন',
    secondaryHref: '/academics/results',
    image: SCHOOL_INFO.assets.campusHero,
    alt: 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয় প্রধান একাডেমিক ভবন',
  },
  {
    id: 'smart-classroom',
    labelBn: 'স্মার্ট শ্রেণিকক্ষ',
    kicker: 'ডিজিটাল ও মাল্টিমিডিয়া শ্রেণিকক্ষ · ৬ষ্ঠ থেকে ১০ম শ্রেণি',
    headlineBn: 'আধুনিক ও শিক্ষার্থী-কেন্দ্রিক পাঠদান ব্যবস্থা',
    subtitleBn:
      'অভিজ্ঞ শিক্ষকদের নিবিড় তত্ত্বাবধান, নিয়মিত মূল্যায়ন ও মাল্টিমিডিয়া শ্রেণিকক্ষে মানসম্মত মাধ্যমিক শিক্ষা।',
    ctaLabel: 'পাঠ্যক্রম ও সিলেবাস',
    ctaHref: '/academics/curriculum',
    secondaryLabel: 'ক্লাস রুটিন দেখুন',
    secondaryHref: '/academics/class-routine',
    image: SCHOOL_INFO.assets.classroomStudy,
    alt: 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়ের আধুনিক স্মার্ট শ্রেণিকক্ষ',
  },
  {
    id: 'science-ict-lab',
    labelBn: 'বিজ্ঞান ও আইসিটি ল্যাব',
    kicker: 'বিজ্ঞান গবেষণাগার ও আধুনিক তথ্যপ্রযুক্তি শিক্ষা',
    headlineBn: 'সমৃদ্ধ বিজ্ঞান গবেষণাগার ও ডিজিটাল আইসিটি ল্যাব',
    subtitleBn:
      'পদার্থ, রসায়ন ও জীববিজ্ঞানের ব্যবহারিক অনুশীলন এবং আধুনিক কম্পিউটার ল্যাবে হাতে-কলমে দক্ষতা উন্নয়ন।',
    ctaLabel: 'পাঠ্যসূচি ও সিলেবাস',
    ctaHref: '/academics/syllabus',
    secondaryLabel: 'ক্যাম্পাস গ্যালারি',
    secondaryHref: '/others/media',
    image: SCHOOL_INFO.assets.scienceLab,
    alt: 'বিদ্যালয়ের আধুনিক বিজ্ঞান ও আইসিটি গবেষণাগার',
  },
  {
    id: 'sports-cocurricular',
    labelBn: 'ক্রীড়া ও সহশিক্ষা',
    kicker: 'ক্রীড়া, স্কাউটিং ও শিক্ষার্থী ক্লাব · নেতৃত্ব চর্চা',
    headlineBn: 'খেলাধুলা, স্কাউটিং ও সাংস্কৃতিক চর্চায় পরিপূর্ণ বিকাশ',
    subtitleBn:
      'বিশাল সবুজ খেলার মাঠ, বার্ষিক ক্রীড়া প্রতিযোগিতা, বিতর্ক, স্কাউটিং ও সক্রিয় ক্লাবে মেধার অনুশীলন।',
    ctaLabel: 'সহশিক্ষা ও ক্রীড়া কার্যক্রম',
    ctaHref: '/activities/sports',
    secondaryLabel: 'একাডেমিক ক্যালেন্ডার',
    secondaryHref: '/academics/calendar',
    image: SCHOOL_INFO.assets.sportsField,
    alt: 'বিদ্যালয়ের খেলার মাঠ ও বার্ষিক ক্রীড়া প্রতিযোগিতা',
  },
];

const HERO_QUICK_LINKS = [
  {
    titleBn: 'ভর্তি আবেদন ২০২৭',
    descBn: 'নতুন শিক্ষাবর্ষে অনলাইন ভর্তি আবেদন',
    href: '/others/online-admission',
    icon: ClipboardCheck,
  },
  {
    titleBn: 'অনলাইন ফলাফল',
    descBn: 'রোল ও আইডি দিয়ে তাৎক্ষণিক মার্কশিট',
    href: '/academics/results',
    icon: Award,
  },
  {
    titleBn: 'ক্লাস রুটিন',
    descBn: 'শ্রেণিভিত্তিক সাপ্তাহিক ক্লাস সূচি',
    href: '/academics/class-routine',
    icon: Calendar,
  },
  {
    titleBn: 'সিলেবাস ও পাঠ্যবই',
    descBn: 'পরীক্ষার সিলেবাস ও পাঠ্যবই নির্দেশিকা',
    href: '/academics/syllabus',
    icon: BookOpen,
  },
];

type HomeNoticeTab = 'all' | 'urgent';

const NOTICE_TABS: Array<{ id: HomeNoticeTab; labelBn: string }> = [
  { id: 'all', labelBn: 'সব' },
  { id: 'urgent', labelBn: 'জরুরি' },
];

const STRUCTURAL_OVERVIEW = [
  { labelBn: 'পাকা ভবন', valueBn: '৪টি', icon: Building2 },
  { labelBn: 'ক্যাম্পাস জমি', valueBn: '৩.৮৫ একর', icon: Landmark },
  { labelBn: 'শ্রেণিকক্ষ', valueBn: '১৮টি', icon: Layers },
  { labelBn: 'বিজ্ঞান ও আইসিটি ল্যাব', valueBn: '৪টি', icon: FlaskConical },
  { labelBn: 'মাল্টিমিডিয়া কক্ষ', valueBn: '৬টি', icon: MonitorPlay },
  { labelBn: 'গ্রন্থাগারের বই', valueBn: '৩,৫০০+', icon: Library },
];

const INSTITUTIONAL_ACHIEVEMENTS = [
  {
    yearBn: 'এসএসসি ২০২৫',
    metricBn: '৯৬.৮% পাস · ৫১ জিপিএ-৫',
    titleBn: 'উপজেলার শীর্ষ মাধ্যমিক বিদ্যালয়গুলোর অন্যতম হিসেবে বোর্ড ফলাফলে সাফল্য',
  },
  {
    yearBn: 'জেলা পর্যায় ২০২৫',
    metricBn: 'চ্যাম্পিয়ন',
    titleBn: 'শরীয়তপুর জেলা বিজ্ঞান মেলা ও আন্তঃবিদ্যালয় বিতর্ক প্রতিযোগিতা',
  },
  {
    yearBn: 'ক্রীড়া ও স্কাউট',
    metricBn: '৩টি পদক',
    titleBn: 'উপজেলা আন্তঃস্কুল অ্যাথলেটিক্স ও বাংলাদেশ স্কাউটস সম্মাননা',
  },
];

export function HomePage() {
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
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

  const { data: tickerNoticePage } = useGetPublicNoticesQuery({ limit: 6 });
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
  const { data: homeData, isError: homeError, refetch: refetchHome } = useGetPublicWebsiteHomeQuery();
  const { data: academicEvents = [] } = useGetPublicAcademicEventsQuery();
  const profile = homeData?.schoolProfile;
  const contactInfo = homeData?.contactInfo;

  const heroSlides = HERO_SLIDES;

  useEffect(() => {
    if (sliderPaused || heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [sliderPaused, heroSlides.length]);

  const latestNotices = useMemo(() => noticePage?.items ?? [], [noticePage?.items]);

  const marqueeNotices = useMemo(() => {
    const items: Array<{ key: string; text: string; notice?: Notice }> = [];
    (tickerNoticePage?.items ?? []).slice(0, 6).forEach((n) => {
      items.push({ key: n.id, text: n.title, notice: n });
    });
    if (items.length === 0) {
      items.push({
        key: 'school-banner',
        text: `${SCHOOL_INFO.nameBn} — ${SCHOOL_INFO.mottoBn}`,
      });
    }
    return items;
  }, [tickerNoticePage?.items]);

  const allStaff = useMemo(() => homeData?.staff ?? [], [homeData?.staff]);

  const activeTeachers = useMemo(
    () => allStaff.filter((s) => s.staffType === StaffType.TEACHER),
    [allStaff]
  );

  const activeStaff = useMemo(
    () => allStaff.filter((s) => s.staffType !== StaffType.TEACHER),
    [allStaff]
  );

  const chairmanMsg = homeData?.leadershipMessages?.find((m) => m.type === 'CHAIRMAN');
  const principalMsg = homeData?.leadershipMessages?.find((m) => m.type === 'PRINCIPAL');

  const headTeacher = useMemo(
    () =>
      activeTeachers.find(
        (t) =>
          `${t.designation ?? ''}`.toLowerCase().includes('head') ||
          `${t.designation ?? ''}`.includes('প্রধান')
      ),
    [activeTeachers]
  );

  const activeSlide = heroSlides[activeSlideIdx] || heroSlides[0];

  const handlePrevSlide = () => {
    setActiveSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const handleNextSlide = () => {
    setActiveSlideIdx((prev) => (prev + 1) % heroSlides.length);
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
      {homeError && (
        <div
          role="alert"
          className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-300 dark:border-amber-800 px-4 py-2 text-sm text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-center gap-3"
        >
          <span>{'লাইভ সার্ভার থেকে সর্বশেষ তথ্য লোড করা যায়নি। সংরক্ষিত তথ্য প্রদর্শিত হচ্ছে।'}</span>
          <button
            type="button"
            onClick={() => refetchHome()}
            className="underline font-semibold hover:opacity-80 cursor-pointer"
          >
            {'পুনরায় চেষ্টা করুন'}
          </button>
        </div>
      )}
      {/* TOP SCROLLING LATEST NOTICE MARQUEE */}
      <div className="bg-[#102A78] dark:bg-[#0B173D] text-white border-b border-[#C4A449]/30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E2C15A] shrink-0 whitespace-nowrap pr-3 border-r border-white/15">
            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            <span>সাম্প্রতিক নোটিশ</span>
          </span>

          <div className="flex-1 overflow-hidden relative" aria-label="সাম্প্রতিক বিজ্ঞপ্তি স্ক্রল">
            <div className="butphs-ticker-track items-center gap-8 text-sm">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex items-center gap-8 shrink-0 pr-8">
                  {marqueeNotices.map((item) =>
                    item.notice ? (
                      <button
                        key={`${dupIdx}-${item.key}`}
                        type="button"
                        onClick={() => setViewerNotice(item.notice || null)}
                        className="text-white/95 hover:text-[#E2C15A] transition-colors whitespace-nowrap cursor-pointer font-medium"
                      >
                        {item.text}
                      </button>
                    ) : (
                      <span
                        key={`${dupIdx}-${item.key}`}
                        className="text-[#E2C15A] font-medium whitespace-nowrap"
                      >
                        {item.text}
                      </span>
                    )
                  )}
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
      </div>

      {/* FULL-BLEED HERO BANNER + 4 FLOATING QUICK LINK CARDS */}
      <div className="relative">
        <div
          className="relative bg-[#081642] overflow-hidden min-h-[400px] sm:min-h-[450px] lg:min-h-[490px] flex items-center"
          onMouseEnter={() => setSliderPaused(true)}
          onMouseLeave={() => setSliderPaused(false)}
        >
          {heroSlides.map((slide, idx) => (
            <div
              key={slide.id}
              aria-hidden={idx !== activeSlideIdx}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                idx === activeSlideIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <img
                src={slide.image}
                alt={slide.alt}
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
              <p className="text-sm font-semibold text-[#E2C15A] tracking-wide tabular-nums drop-shadow-xs">
                {activeSlide.kicker}
              </p>

              <div className="space-y-2.5">
                <h1 className="text-2xl sm:text-3xl lg:text-[40px] font-semibold text-white leading-[1.3] drop-shadow-sm">
                  {activeSlide.headlineBn}
                </h1>
                <p className="text-base text-white/95 leading-[1.7] max-w-xl drop-shadow-xs">
                  {activeSlide.subtitleBn}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={activeSlide.ctaHref}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0074D9] hover:bg-[#005EB3] rounded-xl transition-colors shadow-lg shadow-[#081642]/40 whitespace-nowrap border border-white/15"
                >
                  <span>{activeSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href={activeSlide.secondaryHref}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#102A78] bg-white hover:bg-[#F5F7FC] rounded-xl transition-colors whitespace-nowrap"
                >
                  <span>{activeSlide.secondaryLabel}</span>
                </Link>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="হিরো ব্যানার স্লাইড নির্বাচন"
                className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-5"
              >
                {heroSlides.map((slide, idx) => {
                  const isActive = idx === activeSlideIdx;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveSlideIdx(idx)}
                      className={`group text-left py-1 transition-colors cursor-pointer ${
                        isActive ? 'text-white' : 'text-white/65 hover:text-white/95'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-medium whitespace-nowrap">
                        <span className="tabular-nums text-sm text-[#E2C15A]">
                          ০{toBanglaDigits(idx + 1)}
                        </span>
                        <span>{slide.labelBn}</span>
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
            </div>
          </div>
        </div>

        {/* 4 Floating Elevated Quick Links */}
        <div className="relative z-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 -mt-12 sm:-mt-14">
          <nav
            aria-label="দ্রুত প্রবেশ লিংক"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4"
          >
            {HERO_QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group bg-surface rounded-2xl border border-border hover:border-secondary shadow-md shadow-[#102A78]/5 hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 p-4 sm:p-5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#0074D9]/10 border border-[#0074D9]/25 text-secondary group-hover:bg-[#102A78] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-primary group-hover:text-secondary transition-colors leading-snug">
                        {item.titleBn}
                      </h2>
                      <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed line-clamp-1">
                        {item.descBn}
                      </p>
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
        </div>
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
                <div className="p-5 space-y-3">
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
                <div className="min-h-[280px] flex flex-col items-center justify-center p-6 text-center space-y-2">
                  <p className="text-sm text-muted-foreground">
                    {noticeTab === 'urgent'
                      ? 'বর্তমানে কোনো জরুরি বিজ্ঞপ্তি প্রকাশিত নেই।'
                      : 'বর্তমানে কোনো প্রকাশিত বিজ্ঞপ্তি নেই।'}
                  </p>
                  {noticeTab === 'urgent' && (
                    <button
                      type="button"
                      onClick={() => setNoticeTab('all')}
                      className="text-sm font-semibold text-secondary hover:underline cursor-pointer"
                    >
                      সব বিজ্ঞপ্তি দেখুন
                    </button>
                  )}
                </div>
              ) : (
                <div className={noticesFetching ? 'bg-surface opacity-70 transition-opacity' : 'bg-surface'}>
                  {latestNotices.slice(0, 5).map((n) => renderNoticeRow(n, 'latest'))}
                </div>
              )}
            </div>

            <div className="lg:col-span-4 flex flex-col gap-4">
              <article className="flex-1 bg-surface border border-border rounded-2xl p-4 sm:p-5 flex gap-4 items-start shadow-xs">
                <div className="w-20 h-24 rounded-xl overflow-hidden bg-surface-muted border border-border shrink-0">
                  <img
                    src={resolveMediaUrl(chairmanMsg?.photo) || SCHOOL_INFO.assets.chairmanPortrait}
                    alt={`${chairmanMsg?.personName || 'সভাপতি'} — পরিচালনা পর্ষদ`}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between h-full space-y-2">
                  <div>
                    <p className="text-sm font-semibold text-secondary">সভাপতির বাণী</p>
                    <h3 className="text-base font-semibold text-primary leading-snug truncate">
                      {chairmanMsg?.personName || 'মোঃ সাইফুল ইসলাম'}
                    </h3>
                    <p className="text-sm text-muted-foreground truncate">
                      {chairmanMsg?.designation || 'সভাপতি, বিদ্যালয় পরিচালনা পর্ষদ'}
                    </p>
                  </div>
                  <p className="text-sm text-foreground/85 leading-relaxed line-clamp-3">
                    “{chairmanMsg?.message || '১৮৯৮ সালে প্রতিষ্ঠিত এই ঐতিহ্যবাহী বিদ্যাপীঠকে আধুনিক ডিজিটাল ও নৈতিক শিক্ষার আদর্শ কেন্দ্র হিসেবে গড়ে তুলতে আমরা বদ্ধপরিকর।'}”
                  </p>
                  <div className="pt-1">
                    <Link
                      href="/about/chairman-message"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-secondary transition-colors"
                    >
                      <span>সম্পূর্ণ বাণী পড়ুন</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>

              <article className="flex-1 bg-surface border border-border rounded-2xl p-4 sm:p-5 flex gap-4 items-start shadow-xs">
                <div className="w-20 h-24 rounded-xl overflow-hidden bg-surface-muted border border-border shrink-0">
                  <img
                    src={resolveMediaUrl(principalMsg?.photo || headTeacher?.photo) || SCHOOL_INFO.assets.headTeacher}
                    alt={`${principalMsg?.personName || headTeacher?.nameBn || headTeacher?.name || 'প্রধান শিক্ষক'} — প্রধান শিক্ষক`}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between h-full space-y-2">
                  <div>
                    <p className="text-sm font-semibold text-secondary">প্রধান শিক্ষকের বাণী</p>
                    <h3 className="text-base font-semibold text-primary leading-snug truncate">
                      {principalMsg?.personName || headTeacher?.nameBn || headTeacher?.name || 'প্রধান শিক্ষক'}
                    </h3>
                    <p className="text-sm text-muted-foreground truncate">
                      {principalMsg?.designation || headTeacher?.designation || 'প্রধান শিক্ষক, বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়'}
                    </p>
                  </div>
                  <p className="text-sm text-foreground/85 leading-relaxed line-clamp-3">
                    “{principalMsg?.message || 'শিক্ষার্থীদের সুপ্ত প্রতিভা বিকাশ, নিয়মিত পাঠদান ও আধুনিক প্রযুক্তির সমন্বয়ে মানবিক ও দক্ষ নাগরিক গড়ে তোলাই আমাদের মূল লক্ষ্য।'}”
                  </p>
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <Link
                      href="/about/head-teacher-message"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-secondary transition-colors"
                    >
                      <span>সম্পূর্ণ বাণী পড়ুন</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/about/management-committee"
                      className="text-sm font-medium text-muted-foreground hover:text-secondary transition-colors"
                    >
                      পরিচালনা পর্ষদ →
                    </Link>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 2: WHY STUDY SHOWCASE */}
        <WhyStudyShowcaseSection />

        {/* SECTION 3: STRUCTURAL OVERVIEW BAR */}
        <section id="structural-info" className="scroll-mt-24">
          <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-primary leading-snug">
                  ভবন, জমি, শ্রেণিকক্ষ, ল্যাব, মাল্টিমিডিয়া কক্ষ ও গ্রন্থাগার
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
                <Link
                  href="/others/media"
                  className="text-primary hover:text-secondary inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>ক্যাম্পাস গ্যালারি</span>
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

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {STRUCTURAL_OVERVIEW.map((spec) => {
                const Icon = spec.icon;
                return (
                  <div
                    key={spec.labelBn}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-surface-muted/80 border border-border"
                  >
                    <span className="w-8 h-8 rounded-lg bg-[#102A78] text-[#E2C15A] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-primary tabular-nums leading-tight">
                        {spec.valueBn}
                      </p>
                      <p className="text-sm text-muted-foreground truncate mt-0.5">{spec.labelBn}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 4: ACADEMIC & ENROLLMENT STATISTICS */}
        <section id="school-calculation" className="scroll-mt-24 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-border">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-primary leading-snug">
                শ্রেণি, শিক্ষার্থী ও বোর্ড ফলাফল পরিসংখ্যান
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

          <SchoolVisualizations />
        </section>

        {/* SECTION 5: FACULTY & STAFF HORIZONTAL SLIDER */}
        <FacultyStaffSliderSection teachers={activeTeachers} staff={activeStaff} />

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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {INSTITUTIONAL_ACHIEVEMENTS.map((ach) => (
              <article
                key={ach.titleBn}
                className="bg-surface border border-border border-l-4 border-l-[#C4A449] rounded-xl p-4 space-y-1 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-secondary inline-flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-[#C4A449]" aria-hidden="true" />
                    <span>{ach.yearBn}</span>
                  </span>
                  <span className="font-bold text-primary tabular-nums">{ach.metricBn}</span>
                </div>
                <h3 className="text-base font-bold text-primary leading-snug">
                  {ach.titleBn}
                </h3>
              </article>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <article className="group bg-surface border border-border hover:border-secondary rounded-xl overflow-hidden flex flex-col transition-all">
                <div className="h-36 overflow-hidden bg-surface-muted">
                  <img
                    src={SCHOOL_INFO.assets.sportsField}
                    alt="বার্ষিক ক্রীড়া প্রতিযোগিতা"
                    className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-secondary tabular-nums">
                      ক্রীড়া ও সহশিক্ষা
                    </p>
                    <h3 className="text-base font-bold text-primary leading-snug line-clamp-2">
                      বার্ষিক ক্রীড়া প্রতিযোগিতা ও পুরস্কার বিতরণী অনুষ্ঠান
                    </h3>
                  </div>
                  <Link
                    href="/activities/sports"
                    className="text-sm font-semibold text-primary hover:text-secondary inline-flex items-center gap-1 pt-1.5 border-t border-border"
                  >
                    <span>বিস্তারিত দেখুন</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>

              <article className="group bg-surface border border-border hover:border-secondary rounded-xl overflow-hidden flex flex-col transition-all">
                <div className="h-36 overflow-hidden bg-surface-muted">
                  <img
                    src={SCHOOL_INFO.assets.debateCulture}
                    alt="বিতর্ক ও সাংস্কৃতিক অনুষ্ঠান"
                    className="w-full h-full object-cover object-bottom scale-[1.18] origin-bottom transition-transform duration-300 group-hover:scale-[1.22]"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-secondary tabular-nums">
                      বিতর্ক ও বক্তৃতা ক্লাব
                    </p>
                    <h3 className="text-base font-bold text-primary leading-snug line-clamp-2">
                      আন্তঃশ্রেণি বিতর্ক, বিজ্ঞান মেলা ও সাংস্কৃতিক উৎসব
                    </h3>
                  </div>
                  <Link
                    href="/clubs/debate-speech"
                    className="text-sm font-semibold text-primary hover:text-secondary inline-flex items-center gap-1 pt-1.5 border-t border-border"
                  >
                    <span>বিস্তারিত দেখুন</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </div>

            <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-border">
                <h3 className="text-base font-bold text-primary">আসন্ন একাডেমিক সূচি</h3>
                <Calendar className="w-4 h-4 text-secondary" aria-hidden="true" />
              </div>
              {academicEvents.length === 0 ? (
                <div className="flex-1 flex items-center justify-center py-8 text-sm text-muted-foreground">
                  একাডেমিক ইভেন্ট সূচি লোড হচ্ছে বা নির্ধারিত হয়নি।
                </div>
              ) : (
                <ul className="divide-y divide-border flex-1">
                  {academicEvents.slice(0, 4).map((cal) => {
                    const tile = formatBanglaCalendarTile(cal.startDate);
                    return (
                      <li key={cal.id} className="py-2 flex items-center gap-3">
                        <div className="w-11 shrink-0 text-center bg-surface-muted border border-border rounded-lg py-1">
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
        <InstitutionStarsSliderSection stars={INSTITUTION_STARS} />

        {/* SECTION 8: ADMISSION CALLOUT, CONTACT & CAMPUS LOCATION MAP */}
        <section id="contact-location" className="scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-6 flex flex-col gap-4">
              <div className="bg-gradient-to-br from-[#102A78] to-[#081642] text-white rounded-2xl p-5 sm:p-6 space-y-3 border border-[#C4A449]/35">
                <p className="text-sm font-semibold tracking-wide text-[#E2C15A]">
                  ভর্তি কার্যক্রম ২০২৭ শিক্ষাবর্ষ
                </p>
                <h2 className="text-xl font-semibold leading-snug">
                  ৬ষ্ঠ থেকে ৯ম শ্রেণিতে ২০২৭ শিক্ষাবর্ষে ভর্তি চলছে
                </h2>
                <p className="text-sm text-white/85 leading-relaxed">
                  অনলাইনে প্রাথমিক আবেদন সম্পন্ন করুন অথবা বিদ্যালয় অফিস থেকে প্রিন্টেড ফরম সংগ্রহ করুন।
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link
                    href="/others/online-admission"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0074D9] hover:bg-[#005EB3] rounded-xl transition-colors"
                  >
                    <span>অনলাইন আবেদন করুন</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/others/admission-form"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
                  >
                    <span>ভর্তি ফরম প্রিন্ট</span>
                  </Link>
                </div>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5 space-y-2.5 text-sm flex-1 shadow-xs">
                <h3 className="text-base sm:text-lg font-bold text-primary">যোগাযোগ ও অফিস সময়</h3>
                {homeError ? (
                  <p className="text-destructive text-sm">
                    {'সার্ভার থেকে যোগাযোগের তথ্য লোড করা যায়নি।'}
                  </p>
                ) : (
                  <>
                    {(contactInfo?.address || profile?.address) && (
                      <p className="flex items-start gap-2 text-foreground/85">
                        <MapPin className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{contactInfo?.address || profile?.address}</span>
                      </p>
                    )}
                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-foreground/85 tabular-nums">
                      {(contactInfo?.phone || profile?.phone) && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                          {contactInfo?.phone || profile?.phone}
                        </span>
                      )}
                      {(contactInfo?.email || profile?.email) && (
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                          {contactInfo?.email || profile?.email}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {!homeError && contactInfo?.mapUrl && (
              <div className="lg:col-span-6 bg-surface border border-border rounded-2xl overflow-hidden flex flex-col min-h-[300px] shadow-xs">
                <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-primary">
                    {'বিদ্যালয়ের অবস্থান'}
                  </span>
                  <a
                    href={contactInfo.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-secondary hover:underline whitespace-nowrap"
                  >
                    গুগল ম্যাপে দেখুন →
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>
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
