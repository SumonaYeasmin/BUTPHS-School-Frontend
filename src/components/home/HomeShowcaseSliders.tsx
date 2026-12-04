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
    titleBn: 'মাল্টিমিডিয়া ক্লাসরুম, স্মার্ট ক্লাস ও অনলাইন পাঠ',
    descBn: 'স্মার্ট ক্লাসের ভিডিও, অনলাইন ক্লাসের লিংক ও বিষয়ভিত্তিক শিক্ষামূলক ভিডিও।',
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

  return (
    <section id="why-study-butphs" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-border">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-bold text-primary leading-snug">
            কেন বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়ে পড়বেন?
          </h2>
        </div>
        <Link
          href="/about/mission-vision"
          className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline whitespace-nowrap"
        >
          <span>লক্ষ্য ও উদ্দেশ্য দেখুন</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-[#102A78] min-h-[260px] flex flex-col justify-end border border-[#C4A449]/35">
          <img
            src={SCHOOL_INFO.assets.classroomStudy}
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#081642]/95 via-[#102A78]/60 to-transparent"
            aria-hidden="true"
          />
          <div className="relative z-10 p-6 sm:p-7 space-y-3 text-white">
            <p className="text-sm font-semibold text-[#E2C15A] tabular-nums">
              {displayMotto}
            </p>
            <h3 className="text-lg sm:text-xl font-semibold leading-snug">
              নৈতিক মূল্যবোধ, আধুনিক বিজ্ঞান ও ডিজিটাল শিক্ষার সমন্বয়
            </h3>
            <p className="text-sm text-white/85 leading-relaxed">
              প্রতিটি শিক্ষার্থীর মেধা, শৃঙ্খলা ও সৃজনশীলতা বিকাশে অভিভাবক ও শিক্ষকদের যৌথ প্রচেষ্টায় আমরা গড়ি আলোকিত ভবিষ্যৎ।
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {WHY_STUDY_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.href}
                href={feat.href}
                className="group bg-surface border border-border hover:border-secondary rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-xl bg-[#0074D9]/[0.09] border border-[#0074D9]/25 text-[#102A78] dark:text-[#38A3FF] group-hover:bg-[#102A78] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold text-secondary whitespace-nowrap">
                      {feat.labelBn}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-primary group-hover:text-secondary transition-colors leading-snug">
                      {feat.titleBn}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feat.descBn}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary group-hover:text-secondary transition-colors">
                  <span>বিস্তারিত দেখুন</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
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
        className="bg-surface border border-border rounded-2xl p-5 sm:p-7 space-y-6 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-2 text-primary dark:text-[#38A3FF] font-bold text-sm sm:text-base tracking-wide">
              <span className="w-6 h-0.5 rounded-full bg-[#C4A449]" aria-hidden="true" />
              {'ডিজিটাল হাজিরা ও অভিভাবক সংযোগ'}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-primary tracking-tight mt-1.5">
              {'কার্ড স্ক্যান থেকে পোর্টাল—ডিজিটাল হাজিরার সম্পূর্ণ প্রক্রিয়া'}
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground mt-1 max-w-2xl leading-relaxed">
              {'RFID-ভিত্তিক হাজিরা ব্যবস্থায় একটি স্ক্যান কীভাবে যাচাই, রেকর্ড, SMS এবং পোর্টাল পর্যবেক্ষণের ধাপে এগোয় তা দেখুন।'}
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:underline whitespace-nowrap shrink-0"
          >
            <span>{'অভিভাবক ও শিক্ষক পোর্টাল'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {RFID_WORKFLOW_STEPS.map((step, idx) => {
            const StepIcon = step.icon;
            const isActive = activeRfidStep === idx;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  setActiveRfidStep(idx);
                  setIsRfidPaused(false);
                }}
                className={`relative p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-3.5 cursor-pointer group ${
                  isActive
                    ? 'bg-[#102A78]/[0.07] dark:bg-[#38A3FF]/15 border-[#102A78] dark:border-[#38A3FF] shadow-xs'
                    : 'bg-surface-muted/60 hover:bg-surface border-border hover:border-secondary'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-11 h-11 rounded-lg flex items-center justify-center transition-colors ${
                      isActive
                        ? 'bg-[#102A78] text-white'
                        : 'bg-[#0074D9]/[0.1] text-[#102A78] dark:text-[#38A3FF] group-hover:bg-[#102A78] group-hover:text-white'
                    }`}
                  >
                    <StepIcon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span
                    className={`text-sm font-bold px-3 py-1 rounded-full border ${
                      isActive
                        ? 'bg-[#102A78] text-[#E2C15A] border-[#C4A449]/40'
                        : 'bg-surface text-foreground/80 border-border'
                    }`}
                  >
                    {`ধাপ ${step.stepBn}`}
                  </span>
                </div>
                <div>
                  <p className={`text-base font-bold leading-tight ${isActive ? 'text-primary dark:text-[#38A3FF]' : 'text-foreground'}`}>
                    {step.titleBn}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1 font-medium">
                    {step.subtitleBn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-surface-muted/80 border border-border rounded-xl p-4 text-center text-sm sm:text-base text-foreground flex flex-col sm:flex-row items-center justify-center gap-2 shadow-2xs">
          <span className="font-bold text-primary dark:text-[#38A3FF] text-base whitespace-nowrap">
            {`ধাপ ${RFID_WORKFLOW_STEPS[activeRfidStep].stepBn} —`}
          </span>
          <span className="text-foreground/90 text-base leading-relaxed">
            {RFID_WORKFLOW_STEPS[activeRfidStep].noteBn}
          </span>
        </div>
      </div>
    </section>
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
    <section id="faculty-staff" aria-labelledby="faculty-staff-title" className="scroll-mt-24 space-y-5">
      <h2 id="faculty-staff-title" className="text-2xl sm:text-3xl font-bold leading-snug text-primary">
        শিক্ষকমণ্ডলী ও কর্মকর্তা-কর্মচারীবৃন্দ
      </h2>

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-border pb-4">
        <div role="group" aria-label="প্রোফাইলের বিভাগ" className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-surface-muted p-1">
          {PEOPLE_GROUPS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={groupId === id}
              onClick={() => setGroupId(id)}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors ${
                groupId === id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-surface hover:text-foreground'
              }`}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <Link href={group.href} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-primary transition-colors hover:border-primary/40 hover:underline">
          {group.linkLabel}
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>

      {members.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface px-4 py-6 text-center text-sm text-muted-foreground">
          {isTeachers ? 'কোনো শিক্ষকের তথ্য প্রকাশিত নেই।' : 'কোনো কর্মকর্তা-কর্মচারীর তথ্য প্রকাশিত নেই।'}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
          {members.map((member) => {
            const name = member.nameBn || member.name;
            return (
              <li key={member.id}>
                <Link
                  href={group.href + '/' + member.id}
                  className="group flex h-full flex-col rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/40 sm:p-5"
                >
                  <div className="size-16 overflow-hidden rounded-full border border-border bg-surface-muted sm:size-20">
                    <StaffPortrait key={member.photo} photo={member.photo} name={name} compact />
                  </div>
                  <h3 className="mt-4 break-words text-base font-bold leading-snug text-foreground group-hover:text-primary">{name}</h3>
                  <p className="mt-1 break-words text-sm leading-relaxed text-muted-foreground">{member.designation}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-primary">
                    প্রোফাইল দেখুন
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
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

  return (
    <section id="our-stars" className="scroll-mt-24 space-y-4">
      {!directory && <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3 border-b border-border">
        <div>
          <p className="text-sm font-semibold text-secondary tracking-wide">
            কৃতি শিক্ষার্থী ও অ্যালামনাই স্পটলাইট
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-primary mt-0.5 leading-snug">
            আমাদের প্রতিষ্ঠানের গর্বিত নক্ষত্রবৃন্দ (কৃতি প্রাক্তন শিক্ষার্থী)
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollRail('prev')}
              disabled={!canScrollLeft}
              aria-label="পূর্ববর্তী কৃতি প্রাক্তন শিক্ষার্থী দেখুন"
              className="w-8 h-8 rounded-lg bg-surface border border-border text-primary hover:border-secondary hover:text-secondary disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail('next')}
              disabled={!canScrollRight}
              aria-label="পরবর্তী কৃতি প্রাক্তন শিক্ষার্থী দেখুন"
              className="w-8 h-8 rounded-lg bg-surface border border-border text-primary hover:border-secondary hover:text-secondary disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <Link
            href="/about/stars"
            className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline whitespace-nowrap"
          >
            <span>সকল নক্ষত্র দেখুন</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>}

      <div
        ref={railRef}
        onScroll={updateScrollButtons}
        className={directory
          ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
          : 'flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'}
      >
        {stars.map((star) => {
          const href = safeWebsiteUrl(star.profileUrl) || (directory ? '' : '/about/stars');
          const Heading = directory ? 'h2' : 'h3';
          return (
            <article
              key={star.id}
              className={`relative group bg-surface border border-border rounded-2xl overflow-hidden flex flex-col ${directory ? '' : 'snap-start shrink-0 w-[264px] sm:w-[280px] lg:w-[296px]'} ${href ? 'hover:border-secondary transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md' : ''}`}
            >
              <div className="relative h-56 bg-surface-muted/50 p-2 flex items-center justify-center overflow-hidden">
                <img
                  src={resolveMediaUrl(star.photoUrl)}
                  alt={star.nameBn}
                  className="w-full h-full object-contain object-center transition-transform duration-300 group-hover:scale-[1.03]"
                />
                {star.passingYear && (
                  <span className="absolute bottom-2 left-2.5 rounded-md bg-[#081642]/85 px-2.5 py-0.5 text-xs font-semibold text-[#E2C15A] tabular-nums shadow-xs">
                    {star.passingYear}
                  </span>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <Heading className="text-base font-bold text-primary group-hover:text-secondary transition-colors leading-snug truncate">
                    {star.nameBn}
                  </Heading>
                  <p className="text-sm font-medium text-foreground/85 truncate">{star.profession}</p>
                  {star.nameEn && <p className="text-sm text-muted-foreground truncate">{star.nameEn}</p>}
                </div>
                <div className="pt-2.5 border-t border-border flex items-start gap-1.5 text-sm text-muted-foreground">
                  <Award className="w-3.5 h-3.5 text-[#C4A449] shrink-0 mt-0.5" aria-hidden="true" />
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
