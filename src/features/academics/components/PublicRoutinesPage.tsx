'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatYear } from '@/src/lib/formatters';
import { useParams, useSearchParams } from '@/src/lib/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Layers,
  Library,
  MapPin,
  MonitorPlay,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useGetPublicWebsiteAcademicsQuery } from '@/src/store/api';
import { formatDateLong, formatNumber, formatTime12h, toBnDigits } from '@/src/lib/formatters';
import { ErrorState,
  EmptyState,
  InstitutionalArtwork,
  LoadingSkeleton,
  PageHeader,
  SchoolEmblem,
} from '@/src/components/shared/Feedback';
import { Button, Card, Input, Modal, SegmentedTabs, Select } from '@/src/components/ui/primitives';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { getTodayWeekDay, PERIOD_META } from '@/src/lib/classRoutine';
import { triggerPrint } from '@/src/lib/utils/cn';
import {
  AcademicDocumentType,
  AcademicEventType,
  ResourceType,
  SubjectCategory,
  WeekDay,
} from '@/src/types/enums';
import type { SyllabusExamTerm, SyllabusFile } from '@/src/types/entities';

/* ────────────────────────────────────────────────────────────────────────── *
 * Helpers & Authentic Institutional Document Content
 * ────────────────────────────────────────────────────────────────────────── */

function getWeekdayLabel(dateStr: string, locale: 'bn' | 'en'): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('bn-BD', {
    weekday: 'long',
  }).format(d);
}

function getMonthLabel(yearMonth: string, locale: 'bn' | 'en'): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const d = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat('bn-BD', {
    month: 'long',
  }).format(d);
}

function getDurationDays(start: string, end: string): number {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.round((e - s) / 86400000) + 1;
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
 * Dynamic Routine Resolution Helpers (mirrors Admin ClassRoutine behavior)
 * ────────────────────────────────────────────────────────────────────────── */

function extractMinutesFromMidnight(raw?: string | null): number | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  if (trimmed.includes('T')) {
    const dt = new Date(trimmed);
    if (!Number.isNaN(dt.getTime())) {
      return dt.getUTCHours() * 60 + dt.getUTCMinutes();
    }
  }

  const match = /^(\d{1,2}):(\d{2})/.exec(trimmed);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
  return hh * 60 + mm;
}

function format12hClockBn(totalMinutes: number): string {
  const hh = Math.floor(totalMinutes / 60) % 24;
  const mm = totalMinutes % 60;
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return toBnDigits(`${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')}`);
}

function formatMinutesRangeBn(startMin: number | null, endMin: number | null, fallback?: string): string {
  if (startMin !== null && endMin !== null) {
    return `${format12hClockBn(startMin)} – ${format12hClockBn(endMin)}`;
  }
  return fallback ?? '';
}

function cleanRoomDisplay(room?: string | null): string {
  if (!room) return '';
  return room.replace(/\s*\([^)]*\)/gi, '').trim();
}

const GROUP_DISPLAY_ORDER: Record<string, number> = {
  Science: 1,
  Humanities: 2,
  'Business Studies': 3,
};

function getGroupDisplayLabel(
  groupId: string | null | undefined,
  nestedGroup: { id?: string; name?: string; nameBn?: string } | null | undefined,
  groups: Array<{ id: string; name: string; nameBn?: string }>
): string {
  const grp = nestedGroup ?? (groupId ? groups.find((g) => g.id === groupId) : null);
  if (!grp) return '';
  if (grp.name === 'Science') return 'বিজ্ঞান';
  if (grp.name === 'Humanities') return 'মানবিক';
  if (grp.name === 'Business Studies') return 'ব্যবসায় শিক্ষা';
  return grp.nameBn || grp.name || '';
}

function resolveRoutineSubjectName(
  slot: any,
  db: {
    classSubjects: Array<{ id: string; subjectId: string; subject?: { name?: string; nameBn?: string } | null }>;
    subjects: Array<{ id: string; name: string; nameBn?: string }>;
    teacherAssignments: Array<{ id: string; classSubjectId: string }>;
  }
): string {
  if (slot.subject?.nameBn || slot.subject?.name) {
    return slot.subject.nameBn || slot.subject.name;
  }

  const csId =
    slot.classSubjectId ||
    slot.classSubject?.id ||
    slot.subject?.classSubjectId ||
    (slot.teacherAssignmentId
      ? db.teacherAssignments.find((ta) => ta.id === slot.teacherAssignmentId)?.classSubjectId
      : undefined);

  if (csId) {
    const cs = db.classSubjects.find((item) => item.id === csId);
    if (cs?.subject?.nameBn || cs?.subject?.name) {
      return cs.subject.nameBn || cs.subject.name || '';
    }
    if (cs?.subjectId) {
      const sub = db.subjects.find((s) => s.id === cs.subjectId);
      if (sub) return sub.nameBn || sub.name;
    }
  }

  return '';
}

function resolveRoutineTeacherName(
  slot: any,
  db: {
    staff: Array<{ id: string; name: string }>;
    teacherAssignments: Array<{ id: string; staffId: string }>;
  }
): string {
  if (slot.teacher?.name) return slot.teacher.name;
  if (slot.staff?.name) return slot.staff.name;

  const staffId =
    slot.staffId ||
    slot.teacher?.id ||
    (slot.teacherAssignmentId
      ? db.teacherAssignments.find((ta) => ta.id === slot.teacherAssignmentId)?.staffId
      : undefined);

  if (staffId) {
    const member = db.staff.find((st) => st.id === staffId);
    if (member) return member.name;
  }

  return '';
}

/* ────────────────────────────────────────────────────────────────────────── *
 * Public Weekly Class Routine Page (`/academics/class-routine`)
 * ────────────────────────────────────────────────────────────────────────── */

export function PublicRoutinesPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteAcademicsQuery();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialClass = searchParams.get('classId') ?? '';
  const initialSection = searchParams.get('sectionId') ?? '';
  const initialGroup = searchParams.get('groupId') ?? '';

  const [selectedClassId, setSelectedClassId] = useState(initialClass);
  const [selectedSectionId, setSelectedSectionId] = useState(initialSection);
  const [selectedGroupId, setSelectedGroupId] = useState(initialGroup);

  const sortedClasses = useMemo(
    () =>
      [...(db?.classes ?? [])]
        .filter((c) => c.isActive !== false)
        .sort((a, b) => (a.numericValue ?? 0) - (b.numericValue ?? 0)),
    [db?.classes]
  );

  const sortedGroups = useMemo(
    () =>
      [...(db?.academicGroups ?? [])]
        .filter((g) => g.isActive !== false)
        .sort(
          (a, b) =>
            (GROUP_DISPLAY_ORDER[a.name] ?? 99) - (GROUP_DISPLAY_ORDER[b.name] ?? 99)
        ),
    [db?.academicGroups]
  );

  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  const validClassId = sortedClasses.some((c) => c.id === selectedClassId)
    ? selectedClassId
    : sortedClasses[0]?.id ?? '';
  const classSections = [...db.sections]
    .filter((s) => s.classId === validClassId && s.isActive !== false)
    .sort((a, b) => a.name.localeCompare(b.name));
  const effectiveSecId = classSections.some((s) => s.id === selectedSectionId)
    ? selectedSectionId
    : classSections[0]?.id ?? '';

  const activeClass = sortedClasses.find((c) => c.id === validClassId);
  const activeSection = classSections.find((s) => s.id === effectiveSecId);
  const activeYear = db.academicYears.find((year) => year.isActive) ?? db.academicYears[0];
  const sct = db.sectionClassTeachers.find(
    (t) => t.sectionId === effectiveSecId && (!activeYear || t.academicYearId === activeYear.id)
  );
  const classTeacher = sct ? db.staff.find((st) => st.id === sct.staffId) : null;

  const days = [WeekDay.SUNDAY, WeekDay.MONDAY, WeekDay.TUESDAY, WeekDay.WEDNESDAY, WeekDay.THURSDAY];
  const todayDay = getTodayWeekDay();

  // Read live ClassRoutine slots pushed from Admin Dashboard without requiring separate publishing
  const activeSectionRoutines = db.classRoutines.filter(
    (r) => r.sectionId === effectiveSecId && (r as { isActive?: boolean }).isActive !== false
  );
  const yearRoutines = activeYear
    ? activeSectionRoutines.filter((r) => r.academicYearId === activeYear.id)
    : activeSectionRoutines;
  const baseSectionRoutines = yearRoutines.length > 0 ? yearRoutines : activeSectionRoutines;

  const usesGroup =
    Boolean(activeClass && activeClass.numericValue >= 9) ||
    baseSectionRoutines.some((r) => Boolean((r as { groupId?: string | null }).groupId));

  const effectiveGroup = usesGroup
    ? sortedGroups.find((g) => g.id === selectedGroupId) ?? null
    : null;
  const effectiveGroupId = effectiveGroup?.id ?? '';
  const needsGroupSelection = usesGroup && baseSectionRoutines.length > 0 && !effectiveGroupId;

  // For Classes 9-10, show only common subjects + the student's chosen stream
  const routines = usesGroup
    ? effectiveGroupId
      ? baseSectionRoutines.filter((r) => {
          const gId = (r as { groupId?: string | null }).groupId;
          return !gId || gId === effectiveGroupId;
        })
      : []
    : baseSectionRoutines;

  const periodNumbers = Array.from(new Set(routines.map((r) => r.periodNumber))).sort((a, b) => a - b);
  const hasExplicitBreakSlot = routines.some((r) => Boolean((r as { isBreak?: boolean }).isBreak));

  const periodColumns = periodNumbers.map((period) => {
    const periodSlots = routines.filter((r) => r.periodNumber === period);
    const sampleSlot = periodSlots.find((r) => !(r as { isBreak?: boolean }).isBreak) ?? periodSlots[0];
    const isAllBreak = periodSlots.length > 0 && periodSlots.every((r) => Boolean((r as { isBreak?: boolean }).isBreak));
    const startMin = extractMinutesFromMidnight(sampleSlot?.startTime);
    const endMin = extractMinutesFromMidnight(sampleSlot?.endTime);
    const fallbackMeta = PERIOD_META.find((pm) => pm.period === period);
    const label = isAllBreak
      ? (sampleSlot?.periodName || 'টিফিন / বিরতি')
      : (sampleSlot?.periodName || fallbackMeta?.labelBn || `${toBnDigits(period)}ম পিরিয়ড`);
    const timeBn = formatMinutesRangeBn(startMin, endMin, fallbackMeta?.timeBn);

    return { period, label, timeBn, startMin, endMin };
  });

  // Insert a computed break gap column only if Admin hasn't created explicit break slots
  // and two consecutive periods have a >= 15 min interval.
  let breakInsertAfterIndex = -1;
  let breakGapLabel = '';
  let breakGapMinutes = 0;
  if (!hasExplicitBreakSlot) {
    for (let i = 0; i < periodColumns.length - 1; i++) {
      const curr = periodColumns[i];
      const next = periodColumns[i + 1];
      if (curr.endMin !== null && next.startMin !== null && next.startMin - curr.endMin >= 15) {
        breakInsertAfterIndex = i;
        breakGapMinutes = next.startMin - curr.endMin;
        breakGapLabel = formatMinutesRangeBn(curr.endMin, next.startMin);
        break;
      }
    }
  }

  const otherPublishedSection = classSections.find(
    (sec) =>
      sec.id !== effectiveSecId &&
      db.classRoutines.some(
        (r) =>
          r.sectionId === sec.id &&
          (r as { isActive?: boolean }).isActive !== false &&
          (!activeYear || r.academicYearId === activeYear.id)
      )
  );

  const handleClassChange = (newClassId: string) => {
    setSelectedClassId(newClassId);
    const firstSec = [...db.sections]
      .filter((s) => s.classId === newClassId && s.isActive !== false)
      .sort((a, b) => a.name.localeCompare(b.name))[0];
    const nextSecId = firstSec?.id ?? '';
    setSelectedSectionId(nextSecId);
    setSelectedGroupId('');
    setSearchParams({ classId: newClassId, ...(nextSecId ? { sectionId: nextSecId } : {}) });
  };

  const handleSectionChange = (newSecId: string) => {
    setSelectedSectionId(newSecId);
    setSearchParams({
      classId: validClassId,
      sectionId: newSecId,
      ...(effectiveGroupId ? { groupId: effectiveGroupId } : {}),
    });
  };

  const handleGroupChange = (newGroupId: string) => {
    setSelectedGroupId(newGroupId);
    setSearchParams({
      classId: validClassId,
      ...(effectiveSecId ? { sectionId: effectiveSecId } : {}),
      groupId: newGroupId,
    });
  };

  const renderSlotCell = (day: WeekDay, period: number) => {
    const cellSlots = routines.filter((r) => r.day === day && r.periodNumber === period);
    if (cellSlots.length === 0) {
      return <td key={period} className="p-3.5 text-sm text-muted-foreground/60 align-top">—</td>;
    }

    if (cellSlots.length === 1 && (cellSlots[0] as { isBreak?: boolean }).isBreak) {
      const breakSlot = cellSlots[0];
      const breakStart = extractMinutesFromMidnight(breakSlot.startTime);
      const breakEnd = extractMinutesFromMidnight(breakSlot.endTime);
      const breakTime = formatMinutesRangeBn(breakStart, breakEnd);
      return (
        <td key={period} className="p-3 align-top bg-amber-500/5 border-x border-border/50">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-center space-y-1">
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              {breakSlot.periodName || 'টিফিন / বিরতি'}
            </p>
            {breakTime && (
              <p className="text-xs text-muted-foreground tabular-nums">{breakTime}</p>
            )}
          </div>
        </td>
      );
    }

    const slot = cellSlots[0];
    const subjectName = resolveRoutineSubjectName(slot, db);
    const teacherName = resolveRoutineTeacherName(slot, db);
    const roomText = cleanRoomDisplay(slot.room);
    const slotGroupId = (slot as { groupId?: string | null }).groupId;
    const slotGroupLabel = slotGroupId
      ? getGroupDisplayLabel(
          slotGroupId,
          (slot as { group?: { id?: string; name?: string; nameBn?: string } | null }).group,
          sortedGroups
        )
      : '';

    return (
      <td key={period} className="p-3.5 align-top">
        {slotGroupLabel && (
          <span className="inline-block text-xs font-medium text-primary bg-primary/8 px-2 py-0.5 rounded-md mb-1">
            {slotGroupLabel}
          </span>
        )}
        <p className="font-semibold text-foreground text-sm leading-snug">
          {subjectName || 'নির্ধারিত বিষয়'}
        </p>
        {teacherName && (
          <p className="text-sm text-muted-foreground mt-0.5">{teacherName}</p>
        )}
        {roomText && (
          <p className="text-sm text-primary font-medium tabular-nums mt-1">
            {roomText}
          </p>
        )}
      </td>
    );
  };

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
        <span className="text-foreground font-bold">{'ক্লাস রুটিন'}</span>
      </nav>

      <div className="no-print">
        <PageHeader
          title={`সাপ্তাহিক ক্লাস রুটিন ${activeYear?.name ? formatYear(activeYear.name, 'bn') : ''}`}
          description={'শ্রেণি ও শাখা নির্বাচন করে রবি থেকে বৃহস্পতিবারের পাঠদানের সময়সূচি দেখুন ও প্রিন্ট করুন।'}
          actions={
            routines.length > 0 ? (
              <Button variant="outline" size="sm" onClick={triggerPrint} className="whitespace-nowrap">
                <Printer className="w-4 h-4" /> {'রুটিন প্রিন্ট করুন'}
              </Button>
            ) : undefined
          }
        />
      </div>

      {/* Selector, Mandatory 9-10 Group Tabs & Class Teacher Meta Strip */}
      <Card className="p-5 space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full lg:max-w-md">
            <Select value={validClassId} onChange={(e) => handleClassChange(e.target.value)}>
              {sortedClasses.map((c) => (
                <option key={c.id} value={c.id}>{c.nameBn || c.name}</option>
              ))}
            </Select>
            <Select value={effectiveSecId} onChange={(e) => handleSectionChange(e.target.value)}>
              {classSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {'শাখা:'} {s.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Users className="w-4 h-4 text-primary shrink-0" />
            <span className="text-muted-foreground">{'শ্রেণিশিক্ষক:'}</span>
            <span className="font-semibold text-foreground">
              {classTeacher ? classTeacher.name : 'নির্ধারিত হয়নি'}
            </span>
          </div>
        </div>

        {usesGroup && sortedGroups.length > 0 && (
          <div className="pt-3.5 border-t border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                {'বিভাগ নির্বাচন করুন'}
              </p>
              <p className="text-xs text-muted-foreground">
                {`${activeClass?.nameBn || activeClass?.name || '৯ম–১০ম শ্রেণি'}-এর রুটিন দেখতে আপনার বিভাগে ক্লিক করুন।`}
              </p>
            </div>
            <SegmentedTabs
              value={effectiveGroupId}
              onChange={handleGroupChange}
              activeTone="primary"
              items={sortedGroups.map((grp) => ({
                value: grp.id,
                label: getGroupDisplayLabel(grp.id, grp, sortedGroups),
              }))}
            />
          </div>
        )}
      </Card>

      {/* Printable Letterhead (visible in print) */}
      <div className="hidden print:flex items-center justify-between border-b border-border pb-4 mb-4">
        <div className="flex items-center gap-3">
          <SchoolEmblem size={44} />
          <div>
            <h1 className="text-lg font-bold text-foreground">
              {db.schoolProfile.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {`সাপ্তাহিক ক্লাস রুটিন ${activeYear?.name ? formatYear(activeYear.name, 'bn') : ''} · ${activeClass?.nameBn ?? activeClass?.name ?? ''} (শাখা: ${activeSection?.name ?? ''}${effectiveGroup ? ` · ${getGroupDisplayLabel(effectiveGroup.id, effectiveGroup, sortedGroups)} বিভাগ` : ''})`}
            </p>
          </div>
        </div>
        {classTeacher && (
          <p className="text-sm text-muted-foreground">
            {'শ্রেণিশিক্ষক:'} {classTeacher.name}
          </p>
        )}
      </div>

      {/* Timetable Grid, Mandatory Group Prompt, or Graceful Empty State */}
      {baseSectionRoutines.length === 0 ? (
        <EmptyState
          title={'এই শাখার রুটিন এখনো প্রকাশিত হয়নি'}
          description={
            otherPublishedSection
              ? `বর্তমানে এই শ্রেণির "${otherPublishedSection.name}" শাখার সাপ্তাহিক রুটিন প্রকাশিত রয়েছে।`
              : 'অ্যাডমিন প্যানেল থেকে এই শ্রেণি ও শাখার রুটিন যুক্ত করা হলেই এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।'
          }
          action={
            otherPublishedSection ? (
              <Button variant="primary" size="sm" onClick={() => handleSectionChange(otherPublishedSection.id)}>
                {`শাখা "${otherPublishedSection.name}" দেখুন`}
              </Button>
            ) : undefined
          }
        />
      ) : needsGroupSelection ? (
        <Card className="p-8 sm:p-10 rounded-2xl border border-dashed border-border bg-surface text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-foreground">
              {'অনুগ্রহ করে আপনার বিভাগ নির্বাচন করুন'}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {`${activeClass?.nameBn || activeClass?.name || ''} (শাখা: ${activeSection?.name || ''})-এর সাপ্তাহিক ক্লাস রুটিন দেখতে নিচের যেকোনো একটি বিভাগে ক্লিক করুন।`}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {sortedGroups.map((grp) => (
              <Button
                key={grp.id}
                variant="outline"
                size="md"
                onClick={() => handleGroupChange(grp.id)}
                className="min-w-[140px] border-primary/30 hover:bg-primary hover:text-primary-foreground hover:border-primary"
              >
                {getGroupDisplayLabel(grp.id, grp, sortedGroups)}
              </Button>
            ))}
          </div>
        </Card>
      ) : routines.length === 0 ? (
        <EmptyState
          title={'নির্বাচিত বিভাগের রুটিন পাওয়া যায়নি'}
          description={'এই বিভাগে এখনো কোনো পিরিয়ড যুক্ত করা হয়নি। অন্য বিভাগ নির্বাচন করে দেখুন।'}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-base border-collapse min-w-[920px]">
            <thead className="bg-surface-muted text-muted-foreground">
              <tr>
                <th className="p-3.5 border-b border-r border-border text-left font-semibold w-32">
                  {'বার / পিরিয়ড'}
                </th>
                {periodColumns.map((col, idx) => (
                  <React.Fragment key={col.period}>
                    <th className="p-3.5 border-b border-border text-left">
                      <div className="font-semibold text-foreground">{col.label}</div>
                      {col.timeBn && (
                        <div className="text-sm text-muted-foreground tabular-nums mt-0.5">
                          {col.timeBn}
                        </div>
                      )}
                    </th>
                    {idx === breakInsertAfterIndex && (
                      <th className="p-3 border-b border-x border-border text-center bg-surface-muted/80 w-28">
                        <div className="text-sm font-semibold text-primary">{'টিফিন বিরতি'}</div>
                        {breakGapLabel && (
                          <div className="text-xs text-muted-foreground tabular-nums mt-0.5">
                            {breakGapLabel}
                          </div>
                        )}
                      </th>
                    )}
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {days.map((day, dayIdx) => {
                const isToday = todayDay === day;

                return (
                  <tr key={day} className={isToday ? 'bg-primary/5' : undefined}>
                    <td className="p-3.5 font-semibold border-r border-border bg-surface-muted/30 whitespace-nowrap align-top">
                      <div className="flex flex-col gap-1">
                        <StatusBadge enumName="WeekDay" value={day} />
                        {isToday && (
                          <span className="text-sm font-semibold text-primary">
                            {'আজকের দিন'}
                          </span>
                        )}
                      </div>
                    </td>
                    {periodColumns.map((col, idx) => (
                      <React.Fragment key={col.period}>
                        {renderSlotCell(day, col.period)}
                        {idx === breakInsertAfterIndex && dayIdx === 0 && (
                          <td
                            rowSpan={days.length}
                            className="p-3 border-x border-border bg-surface-muted/40 text-center align-middle"
                          >
                            <div className="flex flex-col items-center justify-center gap-1 text-sm font-semibold text-muted-foreground">
                              <Clock className="w-4 h-4 text-primary" />
                              <span>{'টিফিন'}</span>
                              {breakGapMinutes > 0 && (
                                <span className="tabular-nums text-xs">
                                  {`${formatNumber(breakGapMinutes, 'bn')} মি.`}
                                </span>
                              )}
                            </div>
                          </td>
                        )}
                      </React.Fragment>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── *
 * 7. Examinations & Grading Policy (`/academics/examination`)
 * ────────────────────────────────────────────────────────────────────────── */

