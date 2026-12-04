'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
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
import { formatDateLong, formatNumber, formatTime12h, formatYear } from '@/src/lib/formatters';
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
 * 1. Academics Overview Page (`/academics`)
 * ────────────────────────────────────────────────────────────────────────── */

function formatExamTimeBn(raw?: string | null): string {
  if (!raw) return '—';
  const trimmed = String(raw).trim();
  if (trimmed.includes('T')) {
    const dt = new Date(trimmed);
    if (!Number.isNaN(dt.getTime())) {
      const hh = String(dt.getUTCHours()).padStart(2, '0');
      const mm = String(dt.getUTCMinutes()).padStart(2, '0');
      return formatTime12h(`${hh}:${mm}`, 'bn');
    }
  }
  return formatTime12h(trimmed, 'bn');
}

const EXAM_GROUP_ORDER: Record<string, number> = {
  Science: 1,
  Humanities: 2,
  'Business Studies': 3,
};

function getExamGroupLabel(
  groupId: string | null | undefined,
  groups: Array<{ id: string; name: string; nameBn?: string }>
): string {
  if (!groupId) return '';
  const grp = groups.find((g) => g.id === groupId);
  if (!grp) return '';
  if (grp.name === 'Science') return 'বিজ্ঞান';
  if (grp.name === 'Humanities') return 'মানবিক';
  if (grp.name === 'Business Studies') return 'ব্যবসায় শিক্ষা';
  return grp.nameBn || grp.name || '';
}

export function PublicExaminationPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteAcademicsQuery();
  const [selectedExamName, setSelectedExamName] = useState<string>('');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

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
            (EXAM_GROUP_ORDER[a.name] ?? 99) - (EXAM_GROUP_ORDER[b.name] ?? 99)
        ),
    [db?.academicGroups]
  );

  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton rows={6} /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  const activeYear = db.academicYears.find((y) => y.isActive) ?? db.academicYears[0];
  // Strictly show active-year exams to match standard school exam schedule behavior
  const visibleExams = db.exams.filter(
    (e) => !e.isDeleted && (!activeYear || e.academicYearId === activeYear.id)
  );

  // Group class-level exam records under unique exam names so Exam stays fixed when Class changes
  const examGroups: Array<{ name: string; exams: typeof visibleExams }> = [];
  const examGroupMap = new Map<string, typeof visibleExams>();
  for (const exam of visibleExams) {
    const normalizedName = exam.name.trim();
    const existing = examGroupMap.get(normalizedName);
    if (existing) {
      existing.push(exam);
    } else {
      const bucket = [exam];
      examGroupMap.set(normalizedName, bucket);
      examGroups.push({ name: normalizedName, exams: bucket });
    }
  }

  const examWithAnyRoutine = visibleExams.find((e) =>
    db.examRoutines.some((r) => !r.isDeleted && r.examId === e.id)
  );
  const activeExamGroup =
    examGroups.find((g) => g.name === selectedExamName) ??
    (examWithAnyRoutine
      ? examGroups.find((g) => g.name === examWithAnyRoutine.name.trim())
      : undefined) ??
    examGroups[0] ??
    null;
  const activeExamName = activeExamGroup?.name ?? '';

  const groupExamWithRoutine = (activeExamGroup?.exams ?? []).find((e) =>
    db.examRoutines.some((r) => !r.isDeleted && r.examId === e.id)
  );
  const defaultClassId =
    groupExamWithRoutine?.classId ??
    activeExamGroup?.exams[0]?.classId ??
    sortedClasses[0]?.id ??
    '';
  const activeClassId = sortedClasses.some((c) => c.id === selectedClassId)
    ? selectedClassId
    : defaultClassId;
  const activeClassObj = sortedClasses.find((c) => c.id === activeClassId);
  const activeClassLabel = activeClassObj?.nameBn || activeClassObj?.name || 'নির্বাচিত শ্রেণি';

  const activeExam =
    (activeExamGroup?.exams ?? []).find((e) => e.classId === activeClassId) ?? null;

  const resolveRoutineGroupId = (examSubjectId: string): string | null => {
    const es = db.examSubjects.find((x) => x.id === examSubjectId);
    if (es?.groupId) return es.groupId;
    if (es && activeExam) {
      const cs = db.classSubjects.find(
        (item) =>
          item.classId === activeExam.classId &&
          item.subjectId === es.subjectId &&
          item.academicYearId === activeExam.academicYearId
      );
      if (cs?.groupId) return cs.groupId;
    }
    return null;
  };

  const baseExamRoutines = activeExam
    ? db.examRoutines
        .filter((r) => !r.isDeleted && r.examId === activeExam.id)
        .sort((a, b) => a.examDate.localeCompare(b.examDate))
    : [];

  const usesGroup =
    Boolean(activeExam) &&
    (Boolean(activeClassObj && activeClassObj.numericValue >= 9) ||
      baseExamRoutines.some((r) => Boolean(resolveRoutineGroupId(r.examSubjectId))));

  const effectiveGroup = usesGroup
    ? sortedGroups.find((g) => g.id === selectedGroupId) ?? null
    : null;
  const effectiveGroupId = effectiveGroup?.id ?? '';
  const needsGroupSelection = usesGroup && baseExamRoutines.length > 0 && !effectiveGroupId;

  const examRoutines = usesGroup
    ? effectiveGroupId
      ? baseExamRoutines.filter((r) => {
          const gId = resolveRoutineGroupId(r.examSubjectId);
          return !gId || gId === effectiveGroupId;
        })
      : []
    : baseExamRoutines;

  const otherExamWithRoutines = visibleExams.find(
    (e) =>
      e.id !== activeExam?.id &&
      db.examRoutines.some((r) => !r.isDeleted && r.examId === e.id)
  );

  const handleExamNameChange = (nextExamName: string) => {
    setSelectedExamName(nextExamName);
    setSelectedGroupId('');
  };

  const handleClassChange = (nextClassId: string) => {
    setSelectedClassId(nextClassId);
    setSelectedGroupId('');
  };

  const otherExamClassObj = otherExamWithRoutines
    ? sortedClasses.find((c) => c.id === otherExamWithRoutines.classId)
    : null;
  const otherExamClassLabel = otherExamClassObj?.nameBn || otherExamClassObj?.name || '';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm no-print">
        <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'হোম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <Link href="/academics" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'একাডেমিক'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <span className="text-foreground font-bold">{'পরীক্ষার রুটিন'}</span>
      </nav>

      <div className="no-print">
        <PageHeader
          title={`পরীক্ষার রুটিন ও সময়সূচি ${activeYear?.name ? formatYear(activeYear.name, 'bn') : ''}`}
          description={'পরীক্ষা ও শ্রেণি নির্বাচন করে চলমান ও আসন্ন পরীক্ষার তারিখ, সময় ও কক্ষ নম্বর দেখুন ও প্রিন্ট করুন।'}
          actions={
            examRoutines.length > 0 ? (
              <Button variant="outline" size="sm" onClick={triggerPrint} className="whitespace-nowrap">
                <Printer className="w-4 h-4" /> {'রুটিন প্রিন্ট করুন'}
              </Button>
            ) : undefined
          }
        />
      </div>

      {/* Exam-First + Class + Mandatory 9-10 Group Selectors & Schedule */}
      <Card className="p-6 space-y-5">
        <div className="space-y-4 border-b border-border pb-5 no-print">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full lg:max-w-xl">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">
                  {'পরীক্ষা নির্বাচন করুন'}
                </label>
                <Select
                  value={activeExamName}
                  onChange={(e) => handleExamNameChange(e.target.value)}
                  disabled={examGroups.length === 0}
                >
                  {examGroups.length === 0 ? (
                    <option value="">{'কোনো পরীক্ষা নেই'}</option>
                  ) : (
                    examGroups.map((grp) => (
                      <option key={grp.name} value={grp.name}>
                        {grp.name}
                      </option>
                    ))
                  )}
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">
                  {'শ্রেণি নির্বাচন করুন'}
                </label>
                <Select
                  value={activeClassId}
                  onChange={(e) => handleClassChange(e.target.value)}
                  disabled={sortedClasses.length === 0}
                >
                  {sortedClasses.length === 0 ? (
                    <option value="">{'কোনো শ্রেণি নেই'}</option>
                  ) : (
                    sortedClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameBn || c.name}
                      </option>
                    ))
                  )}
                </Select>
              </div>
            </div>

            {activeExam && (
              <div className="flex flex-wrap items-center gap-2.5 text-sm text-muted-foreground tabular-nums">
                <span>
                  {formatDateLong(activeExam.startDate, 'bn')} – {formatDateLong(activeExam.endDate, 'bn')}
                </span>
                <StatusBadge enumName="ExamStatus" value={activeExam.status} />
              </div>
            )}
          </div>

          {usesGroup && sortedGroups.length > 0 && (
            <div className="pt-3.5 border-t border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-foreground">
                  {'বিভাগ নির্বাচন করুন'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {`${activeClassLabel}-এর পরীক্ষার রুটিন দেখতে আপনার বিভাগে ক্লিক করুন।`}
                </p>
              </div>
              <SegmentedTabs
                value={effectiveGroupId}
                onChange={setSelectedGroupId}
                activeTone="primary"
                items={sortedGroups.map((grp) => ({
                  value: grp.id,
                  label: getExamGroupLabel(grp.id, sortedGroups),
                }))}
              />
            </div>
          )}
        </div>

        {/* Printable Letterhead */}
        {activeExam && examRoutines.length > 0 && (
          <div className="hidden print:flex items-center justify-between border-b border-border pb-4 mb-4">
            <div className="flex items-center gap-3">
              <SchoolEmblem size={44} />
              <div>
                <h1 className="text-lg font-bold text-foreground">
                  {db.schoolProfile.name}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {`${activeExam.name} · ${activeClassLabel}${effectiveGroup ? ` (${getExamGroupLabel(effectiveGroup.id, sortedGroups)} বিভাগ)` : ''} · ${formatDateLong(activeExam.startDate, 'bn')} – ${formatDateLong(activeExam.endDate, 'bn')}`}
                </p>
              </div>
            </div>
          </div>
        )}

        {examGroups.length === 0 ? (
          <EmptyState
            title={'চলমান শিক্ষাবর্ষের কোনো পরীক্ষার রুটিন এখনো প্রকাশিত হয়নি'}
            description={'অ্যাডমিন প্যানেল থেকে চলমান শিক্ষাবর্ষের পরীক্ষা ও সময়সূচি যুক্ত করা হলেই এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।'}
          />
        ) : !activeExam ? (
          <EmptyState
            title={`${activeClassLabel}-এর জন্য ${activeExamName} এখনো যুক্ত করা হয়নি`}
            description={`অ্যাডমিন প্যানেল থেকে ${activeClassLabel}-এর "${activeExamName}" পরীক্ষা ও সময়সূচি যুক্ত করা হলেই এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।`}
            action={
              otherExamWithRoutines ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedExamName(otherExamWithRoutines.name.trim());
                    setSelectedClassId(otherExamWithRoutines.classId);
                    setSelectedGroupId('');
                  }}
                >
                  {`${otherExamWithRoutines.name}${otherExamClassLabel ? ` (${otherExamClassLabel})` : ''} দেখুন`}
                </Button>
              ) : undefined
            }
          />
        ) : baseExamRoutines.length === 0 ? (
          <EmptyState
            title={`${activeClassLabel}-এর এই পরীক্ষার রুটিন এখনো যুক্ত করা হয়নি`}
            description={`অ্যাডমিন প্যানেল থেকে ${activeClassLabel}-এর সময়সূচি যুক্ত করা হলেই এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।`}
            action={
              otherExamWithRoutines ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedExamName(otherExamWithRoutines.name.trim());
                    setSelectedClassId(otherExamWithRoutines.classId);
                    setSelectedGroupId('');
                  }}
                >
                  {`${otherExamWithRoutines.name}${otherExamClassLabel ? ` (${otherExamClassLabel})` : ''} দেখুন`}
                </Button>
              ) : undefined
            }
          />
        ) : needsGroupSelection ? (
          <div className="py-8 px-4 rounded-xl border border-dashed border-border bg-surface-muted/20 text-center space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <Layers className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-lg font-bold text-foreground">
                {'অনুগ্রহ করে আপনার বিভাগ নির্বাচন করুন'}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {`${activeClassLabel}-এর পরীক্ষার রুটিন দেখতে নিচের যেকোনো একটি বিভাগে ক্লিক করুন।`}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {sortedGroups.map((grp) => (
                <Button
                  key={grp.id}
                  variant="outline"
                  size="md"
                  onClick={() => setSelectedGroupId(grp.id)}
                  className="min-w-[140px] border-primary/30 hover:bg-primary hover:text-primary-foreground hover:border-primary"
                >
                  {getExamGroupLabel(grp.id, sortedGroups)}
                </Button>
              ))}
            </div>
          </div>
        ) : examRoutines.length === 0 ? (
          <EmptyState
            title={'নির্বাচিত বিভাগের পরীক্ষার রুটিন এখনো যুক্ত করা হয়নি'}
            description={'এই বিভাগে এখনো কোনো পরীক্ষার সময়সূচি নির্ধারণ করা হয়নি।'}
          />
        ) : (
          <div className="overflow-x-auto border border-border rounded-[var(--radius)]">
            <table className="w-full text-base border-collapse">
              <thead className="bg-surface-muted text-muted-foreground">
                <tr>
                  <th className="p-3.5 text-left font-semibold">{'তারিখ ও বার'}</th>
                  <th className="p-3.5 text-left font-semibold">{'বিষয় ও কোড'}</th>
                  <th className="p-3.5 text-left font-semibold">{'সময়'}</th>
                  <th className="p-3.5 text-left font-semibold">{'কক্ষ'}</th>
                  <th className="p-3.5 text-left font-semibold">{'বিশেষ নির্দেশাবলি'}</th>
                  <th className="p-3.5 text-left font-semibold">{'অবস্থা'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {examRoutines.map((er) => {
                  const es = db.examSubjects.find((x) => x.id === er.examSubjectId);
                  const sub = es ? db.subjects.find((x) => x.id === es.subjectId) : null;
                  const sec = er.sectionId ? db.sections.find((s) => s.id === er.sectionId) : null;
                  const weekday = getWeekdayLabel(er.examDate, 'bn');
                  const rowGroupId = resolveRoutineGroupId(er.examSubjectId);
                  const rowGroupLabel = getExamGroupLabel(rowGroupId, sortedGroups);
                  return (
                    <tr key={er.id} className="hover:bg-surface-muted/30">
                      <td className="p-3.5 whitespace-nowrap">
                        <p className="font-semibold text-foreground">{formatDateLong(er.examDate, 'bn')}</p>
                        {weekday && <p className="text-xs text-muted-foreground mt-0.5">{weekday}</p>}
                      </td>
                      <td className="p-3.5">
                        {rowGroupLabel && (
                          <span className="inline-block text-xs font-medium text-primary bg-primary/8 px-2 py-0.5 rounded-md mb-1">
                            {rowGroupLabel}
                          </span>
                        )}
                        <p className="font-semibold text-foreground">
                          {sub?.nameBn ?? sub?.name ?? 'নির্ধারিত বিষয়'}
                        </p>
                        {sub?.officialCode && (
                          <p className="text-sm text-muted-foreground font-mono">
                            {'কোড:'} {sub.officialCode}
                          </p>
                        )}
                      </td>
                      <td className="p-3.5 text-muted-foreground whitespace-nowrap">
                        {formatExamTimeBn(er.startTime)} – {formatExamTimeBn(er.endTime)}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span>{er.roomNo ?? '—'}</span>
                        {sec && (
                          <span className="block text-xs text-muted-foreground mt-0.5">
                            {`শাখা: ${sec.name}`}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-sm text-muted-foreground max-w-xs">
                        {er.instructions ?? '—'}
                      </td>
                      <td className="p-3.5">
                        <StatusBadge enumName="ExamRoutineStatus" value={er.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Exam Hall Guidelines */}
      <Card className="p-6 space-y-3.5">
        <h2 className="text-lg font-bold text-foreground">
          {'পরীক্ষা হলের সাধারণ নির্দেশাবলি'}
        </h2>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground leading-relaxed">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              {'পরীক্ষা শুরুর অন্তত ৩০ মিনিট পূর্বে বৈধ প্রবেশপত্র ও নির্ধারিত ইউনিফর্মসহ আসন গ্রহণ করতে হবে।'}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              {'পরীক্ষা হলে মোবাইল ফোন বা অননুমোদিত কোনো ইলেকট্রনিক ডিভাইস বহন সম্পূর্ণ নিষিদ্ধ।'}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              {'বিদ্যালয়ের নির্ধারিত পরিচয়পত্র (আইডি কার্ড) ও প্রয়োজনীয় শিক্ষা উপকরণ সাথে আনতে হবে।'}
            </span>
          </li>
        </ul>
      </Card>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── *
 * 8. Academic Calendar 2026 (`/academics/academic-calendar`)
 * ────────────────────────────────────────────────────────────────────────── */

