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
  Compass,
  Cpu,
  FileCheck,
  GraduationCap,
  Landmark,
  ScanLine,
  Smartphone,
} from 'lucide-react';
import { SCHOOL_INFO } from '@/src/config/school';
import { safeWebsiteUrl } from '@/src/lib/website-url';
import type { InstitutionStar } from '@/src/features/content/api/content.api';
import { StaffPortrait } from '@/src/features/about/components/PublicTeachersListPage';
import type { PublicStaffSummary } from '@/src/features/content/api/content.api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { Reveal, SectionHeading, sectionActionClass } from '@/src/components/home/landing/LandingUI';

const WHY_STUDY_FEATURES = [
  {
    labelBn: 'ঐতিহ্য ও ইতিহাস',
    titleBn: '১৮৯৮ সালে প্রতিষ্ঠিত ঐতিহ্যবাহী বিদ্যাপীঠ',
    descBn: 'শতাধিক বছরের গৌরবময় পথচলা, নৈতিক শিক্ষা ও মানবিক মূল্যবোধের সমন্বয়।',
    href: '/about/history',
    icon: Landmark,
  },
  {
    labelBn: 'শিক্ষক ও পাঠদান',
    titleBn: 'অভিজ্ঞ ও নিবেদিত শিক্ষকমণ্ডলী',
    descBn: 'বিষয়ভিত্তিক দক্ষ শিক্ষক, শ্রেণিভিত্তিক পাঠ্যসূচি ও নিয়মিত মূল্যায়ন ব্যবস্থা।',
    href: '/about/teachers',
    icon: GraduationCap,
  },
  {
    labelBn: 'সহশিক্ষা ও ক্লাব',
    titleBn: 'ক্রীড়া, বিতর্ক, স্কাউট ও সাংস্কৃতিক চর্চা',
    descBn: 'পাঠ্যবইয়ের পাশাপাশি নেতৃত্ব, সৃজনশীলতা ও দলগত শৃঙ্খলা গঠনের সুযোগ।',
    href: '/co-curricular',
    icon: Compass,
  },
  {
    labelBn: 'ডিজিটাল শিক্ষা সেবা',
    titleBn: 'মাল্টিমিডিয়া ক্লাসরুম, স্মার্ট ক্লাস ও অনলাইন পাঠ',
    descBn: 'স্মার্ট ক্লাসের ভিডিও, অনলাইন ক্লাসের লিংক ও বিষয়ভিত্তিক শিক্ষামূলক ভিডিও।',
    href: '/digital-learning',
    icon: BookOpen,
  },
];

const RFID_WORKFLOW_STEPS = [
  {
    id: 1,
    stepBn: '১',
    titleBn: '১. RFID কার্ড স্ক্যান',
    subtitleBn: 'প্রবেশ ও প্রস্থান',
    noteBn: 'শিক্ষার্থীর RFID স্মার্ট কার্ড স্ক্যান হলে সিস্টেম কার্ড ও শিক্ষার্থীর পরিচয় যাচাই করে প্রবেশ বা প্রস্থানের তথ্য গ্রহণ করে।',
    icon: ScanLine,
  },
  {
    id: 2,
    stepBn: '২',
    titleBn: '২. ডিজিটাল হাজিরা রেকর্ড',
    subtitleBn: 'সিস্টেমে নথিভুক্ত',
    noteBn: 'যাচাইকৃত স্ক্যান থেকে তারিখ, সময় ও প্রবেশ/প্রস্থানের ধরন অনুযায়ী ডিজিটাল হাজিরা রেকর্ড তৈরি হয়।',
    icon: Cpu,
  },
  {
    id: 3,
    stepBn: '৩',
    titleBn: '৩. অভিভাবক SMS আপডেট',
    subtitleBn: 'নিবন্ধিত মোবাইল নম্বরে',
    noteBn: 'সংশ্লিষ্ট SMS সেটিং সক্রিয় থাকলে হাজিরা, অনুপস্থিতি বা দেরির তথ্য নিবন্ধিত অভিভাবকের মোবাইল নম্বরে পাঠানোর প্রক্রিয়া চালু হয়।',
    icon: Smartphone,
  },
  {
    id: 4,
    stepBn: '৪',
    titleBn: '৪. পোর্টালে উপস্থিতির তথ্য',
    subtitleBn: 'রেকর্ড ও পর্যবেক্ষণ',
    noteBn: 'অনুমোদিত অভিভাবক ও শিক্ষক পোর্টাল থেকে শিক্ষার্থীর উপস্থিতির ইতিহাস ও সংশ্লিষ্ট রেকর্ড পর্যবেক্ষণ করতে পারেন।',
    icon: FileCheck,
  },
];

export function WhyStudyShowcaseSection({ motto }: { motto?: string | null }) {
  const displayMotto = motto?.trim() || SCHOOL_INFO.mottoBn;
  const [activeRfidStep, setActiveRfidStep] = useState(0);
  const [isRfidPaused, setIsRfidPaused] = useState(false);

  useEffect(() => {
    if (isRfidPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveRfidStep((prev) => (prev + 1) % RFID_WORKFLOW_STEPS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isRfidPaused]);

  const progressPct = (activeRfidStep / (RFID_WORKFLOW_STEPS.length - 1)) * 100;

  return (
    <Reveal as="section" id="why-study-butphs" ariaLabelledby="why-study-title" className="scroll-mt-24 space-y-8">
      <SectionHeading
        id="why-study-title"
        eyebrow="কেন আমাদের বিদ্যালয়"
        title="কেন বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়ে পড়বেন?"
        action={
          <Link href="/about/mission-vision" className={sectionActionClass}>
            <span>লক্ষ্য ও উদ্দেশ্য দেখুন</span>
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="group relative flex min-h-[460px] flex-col justify-end overflow-hidden rounded-3xl bg-[#102A78] sm:min-h-[380px] shadow-[0_24px_50px_-28px_rgba(16,42,120,0.8)] lg:col-span-5">
          <img
            src={SCHOOL_INFO.assets.classroomStudy}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081642]/95 via-[#102A78]/45 to-transparent" aria-hidden="true" />
          <div className="lp-glass-dark relative z-10 m-3 space-y-2.5 rounded-2xl p-5 text-white sm:m-4 sm:p-6">
            <p className="text-sm font-semibold text-[#F0D580]">
              {displayMotto}
            </p>
            <h3 className="text-lg font-semibold leading-snug sm:text-xl">
              নৈতিক মূল্যবোধ, আধুনিক বিজ্ঞান ও ডিজিটাল শিক্ষার সমন্বয়
            </h3>
            <p className="text-sm leading-relaxed text-white/85">
              প্রতিটি শিক্ষার্থীর মেধা, শৃঙ্খলা ও সৃজনশীলতা বিকাশে অভিভাবক ও শিক্ষকদের যৌথ প্রচেষ্টায় আমরা গড়ি আলোকিত ভবিষ্যৎ।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
          {WHY_STUDY_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.href}
                href={feat.href}
                className="lp-glass group flex flex-col justify-between gap-5 rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-secondary/10 text-primary ring-1 ring-primary/10 transition-all duration-300 group-hover:from-[#102A78] group-hover:to-[#0E7A43] group-hover:text-white group-hover:ring-transparent dark:text-info dark:ring-white/10">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full bg-secondary/10 px-2.5 py-1 text-xs font-semibold text-secondary whitespace-nowrap">
                      {feat.labelBn}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base font-bold leading-snug text-primary transition-colors group-hover:text-secondary sm:text-lg">
                      {feat.titleBn}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {feat.descBn}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors group-hover:text-secondary">
                  <span>বিস্তারিত দেখুন</span>
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Digital Attendance & Guardian Notification Workflow */}
      <div
        onMouseEnter={() => setIsRfidPaused(true)}
        onMouseLeave={() => setIsRfidPaused(false)}
        className="lp-glass space-y-8 rounded-3xl p-5 sm:p-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-2 text-sm font-bold text-primary dark:text-info sm:text-base">
              <span className="h-0.5 w-6 rounded-full bg-gradient-to-r from-[#C4A449] to-secondary" aria-hidden="true" />
              {'ডিজিটাল হাজিরা ও অভিভাবক সংযোগ'}
            </span>
            <h3 className="mt-2 text-xl font-extrabold tracking-tight text-primary sm:text-2xl">
              {'কার্ড স্ক্যান থেকে পোর্টাল—ডিজিটাল হাজিরার সম্পূর্ণ প্রক্রিয়া'}
            </h3>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {'RFID-ভিত্তিক হাজিরা ব্যবস্থায় একটি স্ক্যান কীভাবে যাচাই, রেকর্ড, SMS এবং পোর্টাল পর্যবেক্ষণের ধাপে এগোয় তা দেখুন।'}
            </p>
          </div>
          <Link href="/login" className={sectionActionClass}>
            <span>{'অভিভাবক ও শিক্ষক পোর্টাল'}</span>
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="relative">
          {/* Connector line behind the step icons (desktop) */}
          <div className="absolute left-[12.5%] right-[12.5%] top-7 hidden h-1 rounded-full bg-primary/10 dark:bg-white/10 lg:block" aria-hidden="true">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#102A78] to-[#0E7A43] transition-[width] duration-700 ease-out dark:from-info dark:to-secondary"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="relative grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {RFID_WORKFLOW_STEPS.map((step, idx) => {
              const StepIcon = step.icon;
              const isActive = activeRfidStep === idx;
              const isDone = idx < activeRfidStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setActiveRfidStep(idx);
                    setIsRfidPaused(false);
                  }}
                  className={`group flex flex-row items-center gap-4 rounded-2xl p-3 text-left transition-all cursor-pointer sm:flex-col sm:items-start sm:p-4 lg:items-center lg:bg-transparent lg:p-2 lg:text-center ${
                    isActive ? 'bg-primary/[0.06] dark:bg-white/[0.05]' : 'hover:bg-primary/[0.04] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <div
                    className={`relative flex size-12 shrink-0 items-center justify-center rounded-2xl transition-all duration-300 sm:size-14 ${
                      isActive
                        ? 'bg-gradient-to-br from-[#102A78] to-[#0E7A43] text-white shadow-[0_12px_28px_-10px_rgba(16,42,120,0.7)] ring-4 ring-secondary/15'
                        : isDone
                          ? 'bg-secondary text-secondary-foreground'
                          : 'bg-surface text-primary ring-1 ring-primary/15 group-hover:ring-secondary/40 dark:text-info dark:ring-white/15'
                    }`}
                  >
                    <StepIcon className="size-6" aria-hidden="true" />
                    <span
                      className={`absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full text-xs font-bold ring-2 ring-surface ${
                        isActive ? 'bg-[#C4A449] text-[#1A1405]' : 'bg-surface-muted text-foreground/80'
                      }`}
                    >
                      {step.stepBn}
                    </span>
                  </div>
                  <div>
                    <p className={`text-base font-bold leading-tight ${isActive ? 'text-primary dark:text-info' : 'text-foreground'}`}>
                      {step.titleBn}
                    </p>
                    <p className="mt-1 text-sm font-medium text-muted-foreground">
                      {step.subtitleBn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-primary/10 bg-gradient-to-r from-primary/[0.05] via-transparent to-secondary/[0.06] p-4 text-center text-sm text-foreground dark:border-white/10 sm:flex-row sm:text-base" aria-live="polite">
          <span className="whitespace-nowrap text-base font-bold text-primary dark:text-info">
            {`ধাপ ${RFID_WORKFLOW_STEPS[activeRfidStep].stepBn} —`}
          </span>
          <span className="text-base leading-relaxed text-foreground/90">
            {RFID_WORKFLOW_STEPS[activeRfidStep].noteBn}
          </span>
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
          ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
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
              <div className={`relative flex items-center justify-center overflow-hidden ${directory ? 'h-56 bg-surface-muted/50 p-2' : 'm-2.5 mb-0 h-60 rounded-[1.25rem] bg-gradient-to-b from-primary/[0.06] to-secondary/[0.06]'}`}>
                <img
                  src={resolveMediaUrl(star.photoUrl)}
                  alt={star.nameBn}
                  loading="lazy"
                  className={`h-full w-full transition-transform duration-500 group-hover:scale-[1.04] ${directory ? 'object-contain object-center' : 'object-cover object-[center_22%]'}`}
                />
                {star.passingYear && (
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#081642]/85 px-2.5 py-0.5 text-xs font-semibold text-[#F0D580] tabular-nums shadow-xs backdrop-blur-sm">
                    {star.passingYear}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                <div className="space-y-1">
                  <Heading className="truncate text-base font-bold leading-snug text-primary transition-colors group-hover:text-secondary">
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
