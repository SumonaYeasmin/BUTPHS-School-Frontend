'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from '@/src/lib/navigation';
import {
  Calendar,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  LayoutGrid,
  List,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useGetPublicWebsiteAcademicsQuery } from '@/src/store/api';
import { formatDateLong, formatNumber, formatYear } from '@/src/lib/formatters';
import {
  ErrorState,
  EmptyState,
  LoadingSkeleton,
  PageHeader,
  SchoolEmblem,
} from '@/src/components/shared/Feedback';
import { Button, Card, Input, SegmentedTabs, Select } from '@/src/components/ui/primitives';
import { cn, triggerPrint } from '@/src/lib/utils/cn';
import {
  AcademicDocumentType,
  AcademicEventType,
} from '@/src/types/enums';
import type { AcademicEvent } from '@/src/types/entities';

/* ────────────────────────────────────────────────────────────────────────── *
 * Helpers & Authentic Institutional Document Content
 * ────────────────────────────────────────────────────────────────────────── */

const WEEKDAY_HEADERS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

function parseIsoParts(dateStr: string): [number, number, number] | null {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return [y, m, d];
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function getWeekdayLabel(dateStr: string): string {
  const parts = parseIsoParts(dateStr);
  if (!parts) return '';
  const [y, m, d] = parts;
  return new Intl.DateTimeFormat('bn-BD', {
    weekday: 'long',
  }).format(new Date(y, m - 1, d));
}

function getMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  return new Intl.DateTimeFormat('bn-BD', {
    month: 'long',
  }).format(new Date(y, m - 1, 1));
}

function getMonthYearLabel(yearMonth: string): string {
  const [y] = yearMonth.split('-').map(Number);
  if (!y) return getMonthLabel(yearMonth);
  return `${getMonthLabel(yearMonth)} ${formatYear(String(y), 'bn')}`;
}

function shiftYearMonth(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const shifted = new Date(y, m - 1 + delta, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, '0')}`;
}

function getDaysDiff(fromIso: string, toIso: string): number {
  const a = parseIsoParts(fromIso);
  const b = parseIsoParts(toIso);
  if (!a || !b) return 0;
  const t1 = Date.UTC(a[0], a[1] - 1, a[2]);
  const t2 = Date.UTC(b[0], b[1] - 1, b[2]);
  return Math.round((t2 - t1) / 86400000);
}

function getDurationDays(start: string, end: string): number {
  const diff = getDaysDiff(start, end);
  return diff >= 0 ? diff + 1 : 1;
}

interface CalendarGridCell {
  iso: string;
  day: number;
  inMonth: boolean;
  dayOfWeek: number;
}

function buildCalendarCells(yearMonth: string): CalendarGridCell[] {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return [];
  const firstDayOfWeek = new Date(y, m - 1, 1).getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const totalSlots = Math.ceil((firstDayOfWeek + daysInMonth) / 7) * 7;
  const cells: CalendarGridCell[] = [];

  for (let i = 0; i < totalSlots; i += 1) {
    const cellDate = new Date(y, m - 1, 1 - firstDayOfWeek + i);
    const cy = cellDate.getFullYear();
    const cm = cellDate.getMonth() + 1;
    const cd = cellDate.getDate();
    cells.push({
      iso: toIsoDate(cy, cm, cd),
      day: cd,
      inMonth: cy === y && cm === m,
      dayOfWeek: cellDate.getDay(),
    });
  }
  return cells;
}

const EVENT_TYPE_META: Record<
  AcademicEventType,
  {
    labelBn: string;
    badgeClass: string;
    chipClass: string;
    dotClass: string;
  }
> = {
  [AcademicEventType.HOLIDAY]: {
    labelBn: 'সরকারি ছুটি',
    badgeClass: 'text-destructive bg-destructive/10 border-destructive/25',
    chipClass: 'bg-destructive/10 text-destructive border-destructive/25',
    dotClass: 'bg-destructive',
  },
  [AcademicEventType.EVENT]: {
    labelBn: 'বিদ্যালয় অনুষ্ঠান',
    badgeClass: 'text-primary bg-primary/10 border-primary/25',
    chipClass: 'bg-primary/10 text-primary border-primary/25',
    dotClass: 'bg-primary',
  },
  [AcademicEventType.ADMISSION]: {
    labelBn: 'ভর্তি কার্যক্রম',
    badgeClass: 'text-success bg-success/10 border-success/25',
    chipClass: 'bg-success/10 text-success border-success/25',
    dotClass: 'bg-success',
  },
  [AcademicEventType.OTHER]: {
    labelBn: 'অন্যান্য',
    badgeClass: 'text-muted-foreground bg-surface-muted border-border',
    chipClass: 'bg-surface-muted text-foreground border-border',
    dotClass: 'bg-muted-foreground',
  },
};

function EventTypeBadge({ type }: { type: AcademicEventType }) {
  const meta = EVENT_TYPE_META[type] ?? EVENT_TYPE_META[AcademicEventType.OTHER];
  const Icon =
    type === AcademicEventType.HOLIDAY
      ? CalendarOff
      : type === AcademicEventType.ADMISSION
        ? CheckCircle2
        : type === AcademicEventType.EVENT
          ? Calendar
          : Info;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0',
        meta.badgeClass
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.labelBn}</span>
    </span>
  );
}

interface StructuredDocSection {
  headingBn: string;
  headingEn: string;
  pointsBn: string[];
  pointsEn: string[];
}

const STRUCTURED_DOC_SECTIONS: Record<AcademicDocumentType, StructuredDocSection[]> = {
  [AcademicDocumentType.CURRICULUM]: [
    {
      headingBn: '১. শ্রেণিভিত্তিক শিক্ষাক্রম কাঠামো (৬ষ্ঠ–১০ম)',
      headingEn: '1. Class-wise Curriculum Framework (Classes 6–10)',
      pointsBn: [
        'ষষ্ঠ থেকে অষ্টম শ্রেণি: বাংলা, ইংরেজি, গণিত, সাধারণ বিজ্ঞান, বাংলাদেশ ও বিশ্বপরিচয়, তথ্য ও যোগাযোগ প্রযুক্তি, ধর্ম ও নৈতিক শিক্ষা এবং কৃষি শিক্ষা (ঐচ্ছিক)।',
        'নবম ও দশম শ্রেণি (এসএসসি): সাধারণ আবশ্যিক বিষয়ের পাশাপাশি বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা বিভাগে বিভক্ত হয়ে বোর্ড নির্ধারিত পাঠ্যসূচি অনুসরণ।',
        'সকল শ্রেণিতে এনসিটিবি অনুমোদিত সরকারি পাঠ্যবই ও সৃজনশীল প্রশ্নপদ্ধতি অনুযায়ী পাঠদান পরিচালনা।',
      ],
      pointsEn: [
        'Classes 6–8: Bangla, English, Mathematics, General Science, Bangladesh & Global Studies, ICT, Religion & Moral Education, and Agriculture Studies.',
        'Classes 9–10 (SSC): Common compulsory subjects alongside three specialized streams — Science, Humanities, and Business Studies.',
        'All classes strictly follow NCTB-approved textbooks and secondary board assessment guidelines.',
      ],
    },
    {
      headingBn: '২. বার্ষিক মূল্যায়ন ও মানবণ্টন নীতিমালা',
      headingEn: '2. Annual Assessment & Marks Distribution',
      pointsBn: [
        'শিক্ষাবর্ষে দুটি প্রধান পরীক্ষা (অর্ধবার্ষিক ও বার্ষিক) এবং দশম শ্রেণির জন্য নির্বাচনি ও মডেল টেস্ট অনুষ্ঠিত হয়।',
        'তত্ত্বীয় (সৃজনশীল ও বহুনির্বাচনি) এবং বিজ্ঞান/আইসিটি বিষয়ের ব্যবহারিক অংশে পৃথকভাবে ন্যূনতম ৩৩% নম্বর অর্জন আবশ্যক।',
        'সমন্বিত চূড়ান্ত ফলাফলে অর্ধবার্ষিক পরীক্ষার ৩০% এবং বার্ষিক পরীক্ষার ৭০% গুরুত্ব বিবেচনা করা হয়।',
      ],
      pointsEn: [
        'Two major assessments (Half-Yearly and Annual) are conducted each academic year, plus Selection & Model Tests for SSC candidates.',
        'Students must achieve at least 33% separately in Written, MCQ, and Practical components where applicable.',
        'Consolidated final promotion combines 30% weightage from Half-Yearly and 70% from Annual examinations.',
      ],
    },
  ],
  [AcademicDocumentType.STUDENT_RULES]: [
    {
      headingBn: '১. উপস্থিতি ও সময়ানুবর্তিতা',
      headingEn: '1. Attendance & Punctuality',
      pointsBn: [
        'সকাল ৯:৪৫ ঘটিকার মধ্যে বিদ্যালয়ে উপস্থিত হয়ে প্রাত্যহিক সমাবেশে অংশগ্রহণ বাধ্যতামূলক।',
        'বার্ষিক পরীক্ষায় অংশগ্রহণের জন্য শিক্ষাবর্ষে ন্যূনতম ৮০% শ্রেণি উপস্থিতি নিশ্চিত করতে হবে।',
        'অসুস্থতা বা জরুরি কারণে অনুপস্থিত থাকলে অভিভাবকের স্বাক্ষরিত ছুটির আবেদনপত্র শ্রেণিশিক্ষকের নিকট জমা দিতে হবে।',
      ],
      pointsEn: [
        'Students must arrive by 9:45 AM and participate in the daily morning assembly.',
        'A minimum of 80% classroom attendance across the academic year is mandatory to sit for annual examinations.',
        'In case of illness or unavoidable absence, a guardian-signed leave application must be submitted to the class teacher.',
      ],
    },
    {
      headingBn: '২. শ্রেণিকক্ষ, ল্যাব ও পরীক্ষার শৃঙ্খলা',
      headingEn: '2. Classroom, Laboratory & Examination Discipline',
      pointsBn: [
        'বিদ্যালয় প্রাঙ্গণে মোবাইল ফোন বা অননুমোদিত ইলেকট্রনিক ডিভাইস বহন সম্পূর্ণ নিষিদ্ধ।',
        'বিজ্ঞান গবেষণাগার, কম্পিউটার ল্যাব ও গ্রন্থাগারের আসবাবপত্র ও যন্ত্রপাতি যত্নসহকারে ব্যবহার করতে হবে।',
        'পরীক্ষা হলে অসদুপায় অবলম্বন করলে সংশ্লিষ্ট বিষয়ের পরীক্ষা বাতিলসহ প্রাতিষ্ঠানিক শাস্তিমূলক ব্যবস্থা গ্রহণ করা হবে।',
      ],
      pointsEn: [
        'Mobile phones and unauthorized electronic gadgets are strictly prohibited on campus.',
        'Laboratory apparatus, ICT equipment, and library books must be handled responsibly.',
        'Any unfair means in examinations will lead to cancellation of the paper and disciplinary action.',
      ],
    },
  ],
  [AcademicDocumentType.PARENT_GUIDELINES]: [
    {
      headingBn: '১. ডিজিটাল হাজিরা ও এসএমএস পর্যবেক্ষণ',
      headingEn: '1. Digital Attendance & SMS Alert Monitoring',
      pointsBn: [
        'দশম শ্রেণির শিক্ষার্থীদের RFID কার্ড পাঞ্চ এবং সকল শ্রেণির অনুপস্থিতির তথ্য স্বয়ংক্রিয়ভাবে নিবন্ধিত অভিভাবক নম্বরে এসএমএস পাঠানো হয়।',
        'মোবাইল নম্বর পরিবর্তিত হলে দ্রুত বিদ্যালয় অফিসে যোগাযোগ করে তথ্য হালনাগাদ করার অনুরোধ করা হচ্ছে।',
        'অভিভাবক পোর্টালে লগইন করে সন্তানের মাসিক উপস্থিতি, পরীক্ষার মার্কশিট ও নোটিশ যেকোনো সময় দেখা যাবে।',
      ],
      pointsEn: [
        'Automated SMS notifications are sent to registered guardian numbers for Class 10 RFID entry/exit and all-class absences.',
        'Please notify the school office promptly if your registered mobile number changes.',
        'Guardians can log in to the Parent Portal anytime to review attendance records, marksheets, and school notices.',
      ],
    },
    {
      headingBn: '২. অভিভাবক-শিক্ষক সমন্বয়',
      headingEn: '2. Parent-Teacher Collaboration',
      pointsBn: [
        'অর্ধবার্ষিক ও বার্ষিক ফলাফল প্রকাশের পর নির্ধারিত অভিভাবক সমাবেশে উপস্থিত থাকা একান্ত কাম্য।',
        'বাড়িতে নিয়মিত পাঠাভ্যাস নিশ্চিতকরণ ও টিফিন/বিশ্রামের সুষম রুটিন বজায় রাখতে শিক্ষকদের সাথে যোগাযোগ রাখুন।',
      ],
      pointsEn: [
        'Guardians are encouraged to attend parent-teacher meetings following Half-Yearly and Annual result publication.',
        'Maintain regular communication with the class teacher to support consistent study habits at home.',
      ],
    },
  ],
  [AcademicDocumentType.DRESS_CODE]: [
    {
      headingBn: '১. ছাত্রদের নির্ধারিত পোশাক',
      headingEn: '1. Uniform Specification for Boys',
      pointsBn: [
        'সাদা রঙের হাফ/ফুল হাতা শার্ট (বাম পকেটে বিদ্যালয়ের মনোগ্রামযুক্ত ব্যাজ)।',
        'নেভি ব্লু রঙের ফুল প্যান্ট এবং কালো বেল্ট।',
        'কালো রঙের জুতা ও সাদা মোজা (শীতকালে নেভি ব্লু সোয়েটার/জ্যাকেট)।',
      ],
      pointsEn: [
        'White half-sleeve or full-sleeve shirt with the official school monogram badge on the left pocket.',
        'Navy blue full trousers with a plain black belt.',
        'Clean black shoes with white socks (navy blue sweater/jacket during winter).',
      ],
    },
    {
      headingBn: '২. ছাত্রীদের নির্ধারিত পোশাক ও আইডি কার্ড',
      headingEn: '2. Uniform Specification for Girls & ID Card',
      pointsBn: [
        'নেভি ব্লু রঙের কামিজ, সাদা সালোয়ার এবং সাদা ওড়না/স্কার্ফ।',
        'সাদা কেডস/কালো জুতা, সাদা মোজা এবং পরিচ্ছন্নভাবে বাঁধা চুল।',
        'সকল ছাত্র-ছাত্রীর জন্য গলায় বিদ্যালয়ের নির্ধারিত আইডি কার্ড পরিধান বাধ্যতামূলক।',
      ],
      pointsEn: [
        'Navy blue kameez with white salwar and white orna/scarf.',
        'White keds or black shoes with white socks and neatly tied hair.',
        'Wearing the official school ID card lanyard is mandatory for every student on campus.',
      ],
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────── *
 * Academic Calendar Page (`/academics/calendar`)
 * ────────────────────────────────────────────────────────────────────────── */

export function PublicCalendarPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteAcademicsQuery();
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [navMonth, setNavMonth] = useState<string>('');
  const [selectedDateIso, setSelectedDateIso] = useState<string>('');
  const [search, setSearch] = useState('');

  const todayIso = getTodayIso();
  const todayMonth = todayIso.slice(0, 7);

  const activeYear = useMemo(() => {
    if (!db) return undefined;
    return db.academicYears.find((y) => y.isActive) ?? db.academicYears[0];
  }, [db]);

  const activeYearLabel = activeYear?.name ? formatYear(activeYear.name, 'bn') : '';

  // Events scoped cleanly to active academic year when available
  const yearEvents = useMemo(() => {
    if (!db) return [];
    return [...db.academicEvents]
      .filter((ev) => !activeYear || !ev.academicYearId || ev.academicYearId === activeYear.id)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [db, activeYear]);

  const availableMonths = useMemo(() => {
    return Array.from(
      new Set(
        yearEvents
          .map((ev) => ev.startDate.slice(0, 7))
          .filter((ym) => ym.length === 7)
      )
    ).sort();
  }, [yearEvents]);

  // Filtered by category tab + search (used for both Calendar Grid and List, with monthFilter applied to List)
  const filteredByTypeAndSearch = useMemo(() => {
    const q = search.trim().toLowerCase();
    return yearEvents.filter((ev) => {
      const typeOk = typeFilter === 'ALL' || ev.eventType === typeFilter;
      const qOk =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        (ev.description ?? '').toLowerCase().includes(q);
      return typeOk && qOk;
    });
  }, [yearEvents, typeFilter, search]);

  const sortedEvents = useMemo(() => {
    if (monthFilter === 'ALL') return filteredByTypeAndSearch;
    return filteredByTypeAndSearch.filter((ev) => {
      const startYm = ev.startDate.slice(0, 7);
      const endYm = ev.endDate.slice(0, 7);
      return startYm <= monthFilter && monthFilter <= endYm;
    });
  }, [filteredByTypeAndSearch, monthFilter]);

  const ongoingEvent = useMemo(
    () =>
      yearEvents.find(
        (ev) => ev.startDate.slice(0, 10) <= todayIso && todayIso <= ev.endDate.slice(0, 10)
      ) ?? null,
    [yearEvents, todayIso]
  );

  const nextUpcomingEvent = useMemo(
    () => yearEvents.find((ev) => ev.startDate.slice(0, 10) > todayIso) ?? null,
    [yearEvents, todayIso]
  );

  const highlightEvent = ongoingEvent ?? nextUpcomingEvent ?? null;

  const focusedMonth = useMemo(() => {
    if (monthFilter !== 'ALL') return monthFilter;
    if (navMonth) return navMonth;
    if (availableMonths.includes(todayMonth)) return todayMonth;
    if (highlightEvent) return highlightEvent.startDate.slice(0, 7);
    return availableMonths[0] ?? todayMonth;
  }, [monthFilter, navMonth, availableMonths, todayMonth, highlightEvent]);

  const calendarCells = useMemo(() => buildCalendarCells(focusedMonth), [focusedMonth]);

  // Map each visible day ISO to events covering that date
  const dayEventsMap = useMemo(() => {
    const map = new Map<string, AcademicEvent[]>();
    for (const cell of calendarCells) {
      const matching = filteredByTypeAndSearch.filter((ev) => {
        const s = ev.startDate.slice(0, 10);
        const e = ev.endDate.slice(0, 10) || s;
        return s <= cell.iso && cell.iso <= e;
      });
      if (matching.length > 0) {
        map.set(cell.iso, matching);
      }
    }
    return map;
  }, [calendarCells, filteredByTypeAndSearch]);

  const focusedMonthEvents = useMemo(() => {
    return filteredByTypeAndSearch.filter((ev) => {
      const s = ev.startDate.slice(0, 7);
      const e = ev.endDate.slice(0, 7) || s;
      return s <= focusedMonth && focusedMonth <= e;
    });
  }, [filteredByTypeAndSearch, focusedMonth]);

  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton rows={6} /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  const counts = {
    ALL: yearEvents.length,
    [AcademicEventType.EVENT]: yearEvents.filter((e) => e.eventType === AcademicEventType.EVENT).length,
    [AcademicEventType.HOLIDAY]: yearEvents.filter((e) => e.eventType === AcademicEventType.HOLIDAY).length,
    [AcademicEventType.ADMISSION]: yearEvents.filter((e) => e.eventType === AcademicEventType.ADMISSION).length,
    [AcademicEventType.OTHER]: yearEvents.filter((e) => e.eventType === AcademicEventType.OTHER).length,
  };

  const tabs = [
    { key: 'ALL', label: 'সকল সূচি', count: counts.ALL },
    { key: AcademicEventType.EVENT, label: 'পরীক্ষা ও অনুষ্ঠান', count: counts[AcademicEventType.EVENT] },
    { key: AcademicEventType.HOLIDAY, label: 'সরকারি ছুটি', count: counts[AcademicEventType.HOLIDAY] },
    { key: AcademicEventType.ADMISSION, label: 'ভর্তি কার্যক্রম', count: counts[AcademicEventType.ADMISSION] },
    ...(counts[AcademicEventType.OTHER] > 0
      ? [{ key: AcademicEventType.OTHER, label: 'অন্যান্য', count: counts[AcademicEventType.OTHER] }]
      : []),
  ];

  const totalShownDays = sortedEvents.reduce(
    (sum, ev) => sum + getDurationDays(ev.startDate, ev.endDate),
    0
  );

  const hasActiveFilter = typeFilter !== 'ALL' || monthFilter !== 'ALL' || search.trim().length > 0;
  const resetFilters = () => {
    setTypeFilter('ALL');
    setMonthFilter('ALL');
    setNavMonth('');
    setSelectedDateIso('');
    setSearch('');
  };

  const handleMonthDropdownChange = (nextMonth: string) => {
    setMonthFilter(nextMonth);
    setSelectedDateIso('');
    if (nextMonth !== 'ALL') {
      setNavMonth(nextMonth);
    }
  };

  const handleStepMonth = (delta: number) => {
    const nextYm = shiftYearMonth(focusedMonth, delta);
    setNavMonth(nextYm);
    setSelectedDateIso('');
    if (monthFilter !== 'ALL') {
      setMonthFilter(nextYm);
    }
  };

  const handleJumpToday = () => {
    setNavMonth(todayMonth);
    setSelectedDateIso(todayIso);
    if (monthFilter !== 'ALL') {
      setMonthFilter('ALL');
    }
  };

  const selectedDayEvents =
    selectedDateIso && selectedDateIso.startsWith(focusedMonth)
      ? dayEventsMap.get(selectedDateIso) ?? []
      : [];
  const showingSelectedDay = Boolean(selectedDateIso && selectedDateIso.startsWith(focusedMonth));
  const panelEvents = showingSelectedDay ? selectedDayEvents : focusedMonthEvents;

  const daysUntilHighlight = highlightEvent
    ? getDaysDiff(todayIso, highlightEvent.startDate.slice(0, 10))
    : 0;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm no-print">
        <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'হোম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <Link href="/academics" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'একাডেমিক'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <span className="text-foreground font-bold">{'একাডেমিক ক্যালেন্ডার'}</span>
      </nav>

      <div className="no-print">
        <PageHeader
          title={`একাডেমিক ক্যালেন্ডার ${activeYearLabel}`.trim()}
          description={`${activeYearLabel ? `${activeYearLabel} শিক্ষাবর্ষের` : 'চলমান শিক্ষাবর্ষের'} সকল সরকারি ছুটি, পরীক্ষা, ফলাফল প্রকাশ, জাতীয় দিবস এবং ভর্তি কার্যক্রমের মাসিক ও কালানুক্রমিক সূচি।`}
          actions={
            <Button variant="outline" size="sm" onClick={triggerPrint} className="whitespace-nowrap">
              <Printer className="w-4 h-4" /> {'ক্যালেন্ডার প্রিন্ট করুন'}
            </Button>
          }
        />
      </div>

      {/* Printable Institutional Letterhead */}
      <div className="hidden print:flex items-center justify-between border-b border-border pb-4 mb-4">
        <div className="flex items-center gap-3">
          <SchoolEmblem size={44} />
          <div>
            <h1 className="text-lg font-bold text-foreground">
              {db.schoolProfile.name}
            </h1>
            <p className="text-sm text-muted-foreground tabular-nums">
              {`একাডেমিক ক্যালেন্ডার ${activeYearLabel} · EIIN: ${db.schoolProfile.eiin} · ${db.schoolProfile.address}`}
            </p>
          </div>
        </div>
      </div>

      {/* Upcoming / Ongoing Highlight Strip */}
      {highlightEvent && (
        <div className="no-print rounded-[var(--radius-lg)] border border-primary/20 bg-primary/[0.04] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                  {ongoingEvent ? 'চলমান সূচি' : 'পরবর্তী আসন্ন সূচি'}
                </span>
                {!ongoingEvent && daysUntilHighlight > 0 && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-surface border border-border text-muted-foreground tabular-nums">
                    {daysUntilHighlight === 1
                      ? 'আগামীকাল'
                      : `${formatNumber(daysUntilHighlight, 'bn')} দিন বাকি`}
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-foreground truncate mt-0.5">
                {highlightEvent.title}
                <span className="font-normal text-muted-foreground">
                  {` — ${formatDateLong(highlightEvent.startDate, 'bn')}`}
                </span>
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 whitespace-nowrap self-start sm:self-center"
            onClick={() => {
              const ym = highlightEvent.startDate.slice(0, 7);
              setViewMode('calendar');
              setNavMonth(ym);
              setMonthFilter('ALL');
              setTypeFilter('ALL');
              setSearch('');
              setSelectedDateIso(highlightEvent.startDate.slice(0, 10));
            }}
          >
            {'ক্যালেন্ডারে দেখুন'}
          </Button>
        </div>
      )}

      {/* View Mode Switcher, Category Tabs, Month Selector & Search */}
      <Card className="p-4 space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((tab) => (
              <Button
                key={tab.key}
                type="button"
                size="sm"
                variant={typeFilter === tab.key ? 'primary' : 'outline'}
                onClick={() => setTypeFilter(tab.key)}
                className="whitespace-nowrap tabular-nums"
              >
                {tab.label} ({formatNumber(tab.count, 'bn')})
              </Button>
            ))}
          </div>

          <SegmentedTabs
            value={viewMode}
            onChange={(val) => setViewMode(val)}
            activeTone="primary"
            items={[
              { value: 'calendar', label: 'মাসিক ক্যালেন্ডার' },
              { value: 'list', label: 'তালিকা ভিউ' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center pt-3 border-t border-border">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              id="calendar-search"
              name="calendarSearch"
              aria-label="অনুষ্ঠান বা ছুটির নাম খুঁজুন"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={'অনুষ্ঠান বা ছুটির নাম খুঁজুন...'}
              className="pl-9"
            />
          </div>
          <div className="md:col-span-3">
            <Select
              id="calendar-month"
              name="calendarMonth"
              aria-label="মাস নির্বাচন করুন"
              value={monthFilter}
              onChange={(e) => handleMonthDropdownChange(e.target.value)}
            >
              <option value="ALL">
                {activeYearLabel ? `সকল মাস (${activeYearLabel})` : 'সকল মাস'}
              </option>
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {getMonthLabel(ym)}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-2">
            <span className="text-sm text-muted-foreground tabular-nums whitespace-nowrap">
              {`${formatNumber(
                viewMode === 'calendar' ? focusedMonthEvents.length : sortedEvents.length,
                'bn'
              )}টি সূচি`}
            </span>
            {hasActiveFilter && (
              <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="whitespace-nowrap">
                <RotateCcw className="w-3.5 h-3.5" /> {'রিসেট'}
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Interactive Monthly Calendar Grid + Selected Month/Day Schedule */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start no-print">
          <Card className="lg:col-span-8 p-4 sm:p-5 space-y-4">
            {/* Month Navigator Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleStepMonth(-1)}
                  aria-label="পূর্ববর্তী মাস"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <h2 className="text-lg sm:text-xl font-bold text-foreground min-w-[155px] text-center">
                  {getMonthYearLabel(focusedMonth)}
                </h2>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleStepMonth(1)}
                  aria-label="পরবর্তী মাস"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>

              <div className="flex items-center gap-2">
                {focusedMonth !== todayMonth && (
                  <Button type="button" variant="outline" size="sm" onClick={handleJumpToday}>
                    {'চলতি মাস'}
                  </Button>
                )}
                {availableMonths.length > 0 && (
                  <span className="text-xs text-muted-foreground hidden sm:inline">
                    {`এই মাসে ${formatNumber(focusedMonthEvents.length, 'bn')}টি সূচি`}
                  </span>
                )}
              </div>
            </div>

            {/* 7-Column Weekday Header */}
            <div className="grid grid-cols-7 border-t border-l border-border rounded-t-[var(--radius)] overflow-hidden bg-surface-muted/70">
              {WEEKDAY_HEADERS_BN.map((wd, idx) => {
                const isWeekend = idx === 5 || idx === 6;
                return (
                  <div
                    key={wd}
                    className={cn(
                      'py-2.5 text-center text-xs sm:text-sm font-semibold border-r border-b border-border',
                      isWeekend ? 'text-destructive/85' : 'text-muted-foreground'
                    )}
                  >
                    {wd}
                  </div>
                );
              })}
            </div>

            {/* Day Matrix */}
            <div className="-mt-4 grid grid-cols-7 border-l border-border rounded-b-[var(--radius)] overflow-hidden">
              {calendarCells.map((cell) => {
                const events = cell.inMonth ? dayEventsMap.get(cell.iso) ?? [] : [];
                const startingEvents = events.filter((ev) => {
                  const s = ev.startDate.slice(0, 10);
                  return s === cell.iso || (cell.day === 1 && s < cell.iso);
                });
                const continuingEvents = events.filter((ev) => {
                  const s = ev.startDate.slice(0, 10);
                  return s < cell.iso && cell.day !== 1;
                });
                const isToday = cell.iso === todayIso;
                const isSelected = cell.iso === selectedDateIso && cell.inMonth;
                const isWeekend = cell.dayOfWeek === 5 || cell.dayOfWeek === 6;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={!cell.inMonth}
                    title={
                      events.length > 0
                        ? events.map((ev) => ev.title).join(' · ')
                        : undefined
                    }
                    onClick={() =>
                      setSelectedDateIso((prev) => (prev === cell.iso ? '' : cell.iso))
                    }
                    className={cn(
                      'min-h-[74px] sm:min-h-[96px] p-1.5 sm:p-2 border-r border-b border-border text-left flex flex-col gap-1 transition-colors relative',
                      !cell.inMonth
                        ? 'bg-surface-muted/35 text-muted-foreground/40 cursor-default'
                        : isSelected
                          ? 'bg-primary/[0.08] ring-1 ring-inset ring-primary cursor-pointer'
                          : isToday
                            ? 'bg-primary/[0.04] hover:bg-primary/[0.07] cursor-pointer'
                            : isWeekend
                              ? 'bg-surface-muted/20 hover:bg-surface-muted/50 cursor-pointer'
                              : 'bg-surface hover:bg-surface-muted/40 cursor-pointer'
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          'inline-flex items-center justify-center w-6 h-6 text-xs sm:text-sm font-semibold rounded-full tabular-nums',
                          isToday
                            ? 'bg-primary text-primary-foreground'
                            : cell.inMonth && isWeekend
                              ? 'text-destructive/90'
                              : cell.inMonth
                                ? 'text-foreground'
                                : 'text-muted-foreground/40'
                        )}
                      >
                        {formatNumber(cell.day, 'bn')}
                      </span>
                      {events.length > 0 && (
                        <span className="sm:hidden inline-flex gap-0.5">
                          {events.slice(0, 3).map((ev) => (
                            <span
                              key={ev.id}
                              className={cn(
                                'w-1.5 h-1.5 rounded-full',
                                (EVENT_TYPE_META[ev.eventType] ?? EVENT_TYPE_META[AcademicEventType.OTHER]).dotClass
                              )}
                            />
                          ))}
                        </span>
                      )}
                    </div>

                    {/* Desktop/Tablet: Full title on start/first visible day, clean dots for continuing multi-day dates */}
                    <div className="hidden sm:flex flex-col gap-1 overflow-hidden">
                      {startingEvents.slice(0, 2).map((ev) => {
                        const meta =
                          EVENT_TYPE_META[ev.eventType] ?? EVENT_TYPE_META[AcademicEventType.OTHER];
                        return (
                          <span
                            key={ev.id}
                            title={ev.title}
                            className={cn(
                              'block w-full truncate text-[11px] font-medium px-1.5 py-0.5 rounded border leading-tight',
                              meta.chipClass
                            )}
                          >
                            {ev.title}
                          </span>
                        );
                      })}
                      {startingEvents.length > 2 && (
                        <span className="text-[11px] font-medium text-muted-foreground pl-1">
                          {`+${formatNumber(startingEvents.length - 2, 'bn')} আরও`}
                        </span>
                      )}
                      {continuingEvents.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 pt-0.5 pl-0.5">
                          {continuingEvents.slice(0, 4).map((ev) => {
                            const meta =
                              EVENT_TYPE_META[ev.eventType] ?? EVENT_TYPE_META[AcademicEventType.OTHER];
                            return (
                              <span
                                key={ev.id}
                                title={ev.title}
                                className={cn('w-2 h-2 rounded-full', meta.dotClass)}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Color Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-4">
                {Object.entries(EVENT_TYPE_META).map(([key, meta]) => (
                  <span key={key} className="inline-flex items-center gap-1.5">
                    <span className={cn('w-2.5 h-2.5 rounded-full', meta.dotClass)} />
                    <span>{meta.labelBn}</span>
                  </span>
                ))}
              </div>
              <span>{'রঙিন ডট = চলমান সূচি · শুক্র ও শনি সাপ্তাহিক ছুটি'}</span>
            </div>
          </Card>

          {/* Right Panel: Selected Day or Focused Month Event Details */}
          <Card className="lg:col-span-4 p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  {showingSelectedDay
                    ? formatDateLong(selectedDateIso, 'bn')
                    : `${getMonthYearLabel(focusedMonth)}-এর সূচি`}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {showingSelectedDay
                    ? `${getWeekdayLabel(selectedDateIso)} · ${formatNumber(panelEvents.length, 'bn')}টি সূচি`
                    : `${formatNumber(focusedMonthEvents.length, 'bn')}টি তালিকাভুক্ত কার্যক্রম ও ছুটি`}
                </p>
              </div>
              {showingSelectedDay && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedDateIso('')}
                  className="text-xs shrink-0"
                >
                  {'পুরো মাস'}
                </Button>
              )}
            </div>

            {panelEvents.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm font-medium text-foreground">
                  {showingSelectedDay
                    ? 'নির্বাচিত তারিখে কোনো সূচি নেই'
                    : 'এই মাসে কোনো সূচি পাওয়া যায়নি'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {availableMonths.length > 0
                    ? 'অন্যান্য মাসের সূচি দেখতে নিচের শর্টকাট অথবা তালিকা ভিউ ব্যবহার করুন।'
                    : 'ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।'}
                </p>
                {availableMonths.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                    {availableMonths.slice(0, 6).map((ym) => (
                      <Button
                        key={ym}
                        type="button"
                        variant={ym === focusedMonth ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => {
                          setNavMonth(ym);
                          setSelectedDateIso('');
                          if (monthFilter !== 'ALL') setMonthFilter(ym);
                        }}
                        className="text-xs"
                      >
                        {getMonthLabel(ym)}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {panelEvents.map((ev) => {
                  const days = getDurationDays(ev.startDate, ev.endDate);
                  const isMultiDay = ev.endDate.slice(0, 10) !== ev.startDate.slice(0, 10);
                  return (
                    <div
                      key={ev.id}
                      className="p-3.5 rounded-[var(--radius)] border border-border bg-surface-muted/25 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <EventTypeBadge type={ev.eventType} />
                        <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                          {days > 1 ? `${formatNumber(days, 'bn')} দিন` : '১ দিন'}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-foreground leading-snug">
                        {ev.title}
                      </h4>
                      <p className="text-xs font-medium text-primary tabular-nums">
                        {formatDateLong(ev.startDate, 'bn')}
                        {isMultiDay && ` – ${formatDateLong(ev.endDate, 'bn')}`}
                        {' · '}
                        {isMultiDay
                          ? `${getWeekdayLabel(ev.startDate)} – ${getWeekdayLabel(ev.endDate)}`
                          : getWeekdayLabel(ev.startDate)}
                      </p>
                      {ev.description && (
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {ev.description}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" /> {'তারিখে ক্লিক করে বিস্তারিত দেখুন'}
              </span>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="inline-flex items-center gap-1 text-primary font-medium hover:underline cursor-pointer"
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" /> {'পূর্ণ তালিকা'}
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* Chronological Institutional Table (Interactive List View & Official Print View) */}
      <div className={cn(viewMode === 'list' ? 'block' : 'hidden print:block')}>
        {sortedEvents.length === 0 ? (
          <EmptyState
            title={'কোনো ক্যালেন্ডার সূচি পাওয়া যায়নি'}
            description={'ধরন, মাস বা অনুসন্ধান শব্দ পরিবর্তন করে পুনরায় চেষ্টা করুন।'}
            action={
              <Button variant="outline" size="sm" onClick={resetFilters}>
                <RotateCcw className="w-4 h-4" /> {'ফিল্টার রিসেট করুন'}
              </Button>
            }
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-base border-collapse min-w-[760px]">
                <thead className="bg-surface-muted text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3.5 text-left font-semibold w-16">
                      {'ক্রমিক'}
                    </th>
                    <th className="px-4 py-3.5 text-left font-semibold w-64">
                      {'তারিখ ও বার'}
                    </th>
                    <th className="px-4 py-3.5 text-left font-semibold">
                      {'কার্যক্রম / ছুটির বিবরণ'}
                    </th>
                    <th className="px-4 py-3.5 text-center font-semibold w-28">
                      {'সময়কাল'}
                    </th>
                    <th className="px-4 py-3.5 text-left font-semibold w-40">
                      {'ধরন'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sortedEvents.map((ev, idx) => {
                    const days = getDurationDays(ev.startDate, ev.endDate);
                    const startIso = ev.startDate.slice(0, 10);
                    const endIso = ev.endDate.slice(0, 10) || startIso;
                    const isMultiDay = endIso !== startIso;
                    const isOngoing = startIso <= todayIso && todayIso <= endIso;
                    const startWeekday = getWeekdayLabel(ev.startDate);
                    const endWeekday = isMultiDay ? getWeekdayLabel(ev.endDate) : '';

                    return (
                      <tr
                        key={ev.id}
                        className={cn(
                          'hover:bg-surface-muted/30 transition-colors',
                          isOngoing && 'bg-primary/[0.03]'
                        )}
                      >
                        <td className="px-4 py-4 align-top font-mono text-sm font-semibold text-muted-foreground tabular-nums">
                          {formatNumber(idx + 1, 'bn').padStart(2, '০')}
                        </td>

                        <td className="px-4 py-4 align-top tabular-nums">
                          <p className="font-semibold text-foreground whitespace-nowrap">
                            {formatDateLong(ev.startDate, 'bn')}
                            {isMultiDay && ` – ${formatDateLong(ev.endDate, 'bn')}`}
                          </p>
                          <p className="text-sm text-muted-foreground mt-1">
                            {isMultiDay ? `${startWeekday} – ${endWeekday}` : startWeekday}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-foreground text-base leading-snug">
                              {ev.title}
                            </p>
                            {isOngoing && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                {'চলমান'}
                              </span>
                            )}
                          </div>
                          {ev.description && (
                            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                              {ev.description}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4 align-top text-center tabular-nums whitespace-nowrap">
                          <span className="inline-block text-sm font-semibold px-2.5 py-1 rounded-[var(--radius)] border border-border bg-surface-muted/60 text-foreground">
                            {days > 1
                              ? `${formatNumber(days, 'bn')} দিন`
                              : '১ দিন'}
                          </span>
                        </td>

                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          <EventTypeBadge type={ev.eventType} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-surface-muted/50 border-t border-border">
                  <tr>
                    <td colSpan={3} className="px-4 py-3 text-sm font-medium text-muted-foreground">
                      {`মোট তালিকাভুক্ত সূচি: ${formatNumber(sortedEvents.length, 'bn')}টি`}
                    </td>
                    <td className="px-4 py-3 text-center text-sm font-semibold text-foreground tabular-nums whitespace-nowrap">
                      {`${formatNumber(totalShownDays, 'bn')} দিন`}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                      {activeYearLabel ? `শিক্ষাবর্ষ ${activeYearLabel}` : 'চলমান শিক্ষাবর্ষ'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── *
 * 9. Digital Resources & Smart Classrooms (`/academics/resources`)
 * ────────────────────────────────────────────────────────────────────────── */

