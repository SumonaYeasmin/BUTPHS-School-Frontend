'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Landmark,
  FlaskConical,
  ShieldCheck,
} from 'lucide-react';
import { SCHOOL_INFO } from '@/src/config/school';
import { safeWebsiteUrl } from '@/src/lib/website-url';
import type { InstitutionStar } from '@/src/features/content/api/content.api';
import type { Staff } from '@/src/types/entities';
import type { PublicStaffSummary } from '@/src/features/content/api/content.api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { toBanglaDigits } from '@/src/utils/butphs-notice-utils';

const WHY_STUDY_FEATURES = [
  {
    codeBn: '১৮৯৮',
    labelBn: 'ঐতিহ্য ও ভিত্তি',
    titleBn: '১২৮+ বছরের গৌরবময় ঐতিহ্য ও নির্ভরযোগ্যতা',
    descBn:
      '১৮৯৮ সাল থেকে উপসী, নড়িয়া ও শরীয়তপুর অঞ্চলে মানসম্মত, শৃঙ্খলাবদ্ধ ও নৈতিক মাধ্যমিক শিক্ষার নিরবচ্ছিন্ন ধারা।',
    icon: Landmark,
  },
  {
    codeBn: '২৪+ জন',
    labelBn: 'দক্ষ শিক্ষকমণ্ডলী',
    titleBn: 'বিষয়ভিত্তিক অভিজ্ঞ শিক্ষক ও নিবিড় মূল্যায়ন',
    descBn:
      'স্নাতকোত্তর ও বি.এড প্রশিক্ষিত শিক্ষকদের প্রত্যক্ষ তত্ত্বাবধান, সাপ্তাহিক পরীক্ষা ও বোর্ড পরীক্ষার বিশেষ প্রস্তুতি।',
    icon: GraduationCap,
  },
  {
    codeBn: 'ল্যাব ও স্মার্ট',
    labelBn: 'আধুনিক অবকাঠামো',
    titleBn: 'সমৃদ্ধ বিজ্ঞান গবেষণাগার, আইসিটি ল্যাব ও গ্রন্থাগার',
    descBn:
      'পদার্থ, রসায়ন ও জীববিজ্ঞানের ব্যবহারিক ক্লাস, ডিজিটাল কম্পিউটার ল্যাব, মাল্টিমিডিয়া শ্রেণিকক্ষ ও ৩,৫০০+ বইয়ের লাইব্রেরি।',
    icon: FlaskConical,
  },
  {
    codeBn: 'স্মার্ট নিরাপত্তা',
    labelBn: 'ডিজিটাল নিরাপত্তা',
    titleBn: 'স্মার্ট গেট হাজিরা, তাৎক্ষণিক এসএমএস ও অভিভাবক পোর্টাল',
    descBn:
      'প্রবেশ ও প্রস্থানে স্বয়ংক্রিয় অভিভাবক এসএমএস, অনলাইন ফলাফল ও নিরাপদ সহশিক্ষা পরিবেশে পূর্ণাঙ্গ বিকাশ।',
    icon: ShieldCheck,
  },
];

export function WhyStudyShowcaseSection() {
  return (
    <section id="why-study-butphs" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-border">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-secondary tabular-nums">
            আমাদের বৈশিষ্ট্য · স্থাপিত {SCHOOL_INFO.establishedBn}
          </p>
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
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-[#102A78] min-h-[300px] sm:min-h-[360px] flex flex-col justify-end border border-[#C4A449]/35">
          <img
            src={SCHOOL_INFO.assets.classroomStudy}
            alt="বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়ের আধুনিক স্মার্ট শ্রেণিকক্ষে পাঠদান"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#081642]/95 via-[#102A78]/60 to-transparent"
            aria-hidden="true"
          />
          <div className="relative z-10 p-6 sm:p-7 space-y-3 text-white">
            <p className="text-sm font-semibold text-[#E2C15A] tabular-nums">
              {SCHOOL_INFO.mottoBn}
            </p>
            <h3 className="text-lg sm:text-xl font-semibold leading-snug">
              নৈতিক মূল্যবোধ, আধুনিক বিজ্ঞান ও ডিজিটাল শিক্ষার সমন্বয়
            </h3>
            <p className="text-sm text-white/85 leading-relaxed">
              প্রতিটি শিক্ষার্থীর মেধা, শৃঙ্খলা ও সৃজনশীলতা বিকাশে অভিভাবক ও শিক্ষকদের যৌথ প্রচেষ্টায় আমরা গড়ি আলোকিত ভবিষ্যৎ।
            </p>
            <div className="pt-2 flex flex-wrap gap-2.5">
              <Link
                href="/others/online-admission"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0074D9] hover:bg-[#005EB3] rounded-lg transition-colors"
              >
                <span>ভর্তি আবেদন ২০২৭</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/academics/results"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-lg transition-colors"
              >
                <span>এসএসসি ফলাফল</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 gap-3.5 content-between">
          {WHY_STUDY_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <article
                key={feat.titleBn}
                className="group bg-surface border border-border hover:border-secondary rounded-2xl p-4 sm:p-5 flex items-start gap-4 transition-all duration-200 hover:shadow-sm"
              >
                <div className="w-16 h-16 rounded-xl bg-[#0074D9]/[0.09] border border-[#0074D9]/25 text-[#102A78] dark:text-[#38A3FF] group-hover:bg-[#102A78] group-hover:text-white flex flex-col items-center justify-center shrink-0 transition-colors px-1 text-center">
                  <Icon className="w-4 h-4 mb-1" aria-hidden="true" />
                  <span className="text-[10.5px] font-bold leading-none tabular-nums">
                    {feat.codeBn}
                  </span>
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <h3 className="text-base font-bold text-primary group-hover:text-secondary transition-colors leading-snug">
                      {feat.titleBn}
                    </h3>
                    <span className="text-sm font-semibold text-secondary whitespace-nowrap">
                      {feat.labelBn}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feat.descBn}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FacultyStaffSliderSection({
  teachers,
  staff,
}: {
  teachers: (Staff | PublicStaffSummary)[];
  staff: (Staff | PublicStaffSummary)[];
}) {
  const [peopleTab, setPeopleTab] = useState<'teachers' | 'staff'>('teachers');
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
    const el = railRef.current;
    if (el) {
      el.scrollTo({ left: 0, behavior: 'auto' });
      window.setTimeout(updateScrollButtons, 50);
    }
  }, [peopleTab, teachers.length, staff.length]);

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
    <section id="faculty-staff" className="scroll-mt-24 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <p className="text-sm font-semibold text-secondary">মানবসম্পদ ও পাঠদান নেতৃত্ব</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-primary leading-snug mt-0.5">
            শিক্ষকমণ্ডলী ও কর্মকর্তা-কর্মচারীবৃন্দ
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div className="inline-flex bg-surface border border-border rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setPeopleTab('teachers')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                peopleTab === 'teachers'
                  ? 'bg-[#102A78] text-white'
                  : 'text-muted-foreground hover:text-primary'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>শিক্ষকমণ্ডলী ({toBanglaDigits(teachers.length)})</span>
            </button>
            <button
              type="button"
              onClick={() => setPeopleTab('staff')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                peopleTab === 'staff'
                  ? 'bg-[#102A78] text-white'
                  : 'text-muted-foreground hover:text-primary'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
              <span>কর্মকর্তা-কর্মচারী ({toBanglaDigits(staff.length)})</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollRail('prev')}
              disabled={!canScrollLeft}
              aria-label="পূর্ববর্তী শিক্ষক ও কর্মচারী দেখুন"
              className="w-8 h-8 rounded-lg bg-surface border border-border text-primary hover:border-secondary hover:text-secondary disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail('next')}
              disabled={!canScrollRight}
              aria-label="পরবর্তী শিক্ষক ও কর্মচারী দেখুন"
              className="w-8 h-8 rounded-lg bg-surface border border-border text-primary hover:border-secondary hover:text-secondary disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <Link
            href={peopleTab === 'teachers' ? '/about/teachers' : '/about/staff'}
            className="text-sm font-semibold text-secondary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>সকল তালিকা</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div
        ref={railRef}
        onScroll={updateScrollButtons}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {peopleTab === 'teachers'
          ? teachers.map((teacher) => (
              <Link
                key={teacher.id}
                href={`/about/teachers/${teacher.id}`}
                className="group snap-start shrink-0 w-[260px] sm:w-[276px] lg:w-[292px] bg-surface border border-border hover:border-secondary rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative h-48 bg-surface-muted overflow-hidden">
                  <img
                    src={resolveMediaUrl(teacher.photo) || SCHOOL_INFO.assets.teacherMaleScience}
                    alt={teacher.nameBn || teacher.name}
                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#081642]/80 to-transparent"
                    aria-hidden="true"
                  />
                  <p className="absolute bottom-2.5 left-3 right-3 text-sm font-medium text-[#E2C15A] truncate">
                    {teacher.designation || 'শিক্ষক'}
                  </p>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-primary group-hover:text-secondary transition-colors leading-snug truncate">
                      {teacher.nameBn || teacher.name}
                    </h3>
                    <p className="text-sm font-medium text-foreground/85 truncate">
                      {teacher.designation}
                    </p>
                    <p className="text-sm text-muted-foreground truncate">
                      {teacher.qualification || ('department' in teacher ? teacher.department?.name : undefined) || teacher.email}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-border flex items-center justify-between text-sm font-semibold text-secondary">
                    <span className="text-sm font-normal text-muted-foreground tabular-nums">
                      {teacher.employeeId || teacher.id.slice(0, 8)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span>প্রোফাইল</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))
          : staff.map((member) => (
              <Link
                key={member.id}
                href={`/about/staff/${member.id}`}
                className="group snap-start shrink-0 w-[260px] sm:w-[276px] lg:w-[292px] bg-surface border border-border hover:border-secondary rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative h-48 bg-surface-muted overflow-hidden">
                  <img
                    src={resolveMediaUrl(member.photo) || SCHOOL_INFO.assets.staffOffice}
                    alt={member.nameBn || member.name}
                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#081642]/80 to-transparent"
                    aria-hidden="true"
                  />
                  <p className="absolute bottom-2.5 left-3 right-3 text-sm font-medium text-[#E2C15A] truncate">
                    {member.designation || 'প্রশাসনিক শাখা'}
                  </p>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-primary group-hover:text-secondary transition-colors leading-snug truncate">
                      {member.nameBn || member.name}
                    </h3>
                    <p className="text-sm font-medium text-foreground/85 truncate">{member.designation}</p>
                    <p className="text-sm text-muted-foreground tabular-nums truncate">
                      আইডি: {member.employeeId || member.id.slice(0, 8)}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-border flex items-center justify-between text-sm font-semibold text-secondary">
                    <span className="text-sm font-normal text-muted-foreground truncate">
                      প্রশাসনিক কার্যালয়
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      <span>প্রোফাইল</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
      </div>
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
              <div className="relative h-48 bg-surface-muted overflow-hidden">
                <img
                  src={resolveMediaUrl(star.photoUrl)}
                  alt={star.nameBn}
                  className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                />
                {star.passingYear && (
                  <div className="absolute inset-x-0 bottom-0 h-16 flex items-end px-3 pb-2.5 bg-gradient-to-t from-[#081642]/85 to-transparent">
                    <span className="text-sm font-semibold text-[#E2C15A] tabular-nums">{star.passingYear}</span>
                  </div>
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
