'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Clock,
  Lock,
  Pencil,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { useGetMyTeacherAssignmentsQuery } from '@/src/services/academic';
import {
  useGetAllExamsQuery,
  useGetExamSubjectsQuery,
  useGetGradeSheetQuery,
  useGetGradingScaleByIdQuery,
  useSaveBulkMarksMutation,
} from '@/src/features/examinations/api/examinations.api';
import {
  EmptyState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { Button, Card, Select } from '@/src/components/ui/primitives';
import {
  evaluateExamSubjectMark,
  formatDateShort,
  formatNumber,
} from '@/src/lib/formatters';
import { ExamType, ResultPublicationStatus } from '@/src/types/enums';
import type { GradeRange } from '@/src/types/entities';

interface MarkEditDraft {
  written: string;
  mcq: string;
  practical: string;
  ca: string;
  isAbsent: boolean;
}

function sanitizeMarkInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (cleaned === '') return '';
  const parts = cleaned.split('.');
  const normalized =
    parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
  const limitedDecimals =
    parts.length === 2 ? `${parts[0]}.${parts[1].slice(0, 2)}` : normalized;
  const num = Number(limitedDecimals);
  if (Number.isNaN(num)) return '';
  return limitedDecimals;
}

function getErrorMessage(err: unknown, fallback: string) {
  if (err && typeof err === 'object') {
    const data = (err as { data?: { message?: unknown } }).data;
    if (data && typeof data.message === 'string') return data.message;
    if ('message' in err && typeof (err as { message?: unknown }).message === 'string') {
      return (err as { message: string }).message;
    }
  }
  return fallback;
}

export function TeacherMarksEntryPage() {
  const searchParams = useSearchParams();
  const queryExamId = searchParams?.get('examId') ?? '';

  const {
    data: myAssignments = [],
    isLoading: loadingAssignments,
    isError: errorAssignments,
  } = useGetMyTeacherAssignmentsQuery();
  const {
    data: examsRes,
    isLoading: loadingExams,
    isError: errorExams,
  } = useGetAllExamsQuery({ isDeleted: false });
  const [saveBulkMarks, { isLoading: saving }] = useSaveBulkMarksMutation();

  const [selectedExamName, setSelectedExamName] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [isEntryMode, setIsEntryMode] = useState(false);
  const [edits, setEdits] = useState<Record<string, MarkEditDraft>>({});

  const activeAssignments = useMemo(
    () =>
      (Array.isArray(myAssignments) ? myAssignments : []).filter(
        (a) =>
          a.isActive &&
          (a as { academicYear?: { isActive?: boolean } }).academicYear?.isActive !== false
      ),
    [myAssignments]
  );

  const allMyExams = useMemo(() => {
    const allExams = (Array.isArray(examsRes?.items) ? examsRes.items : []).filter(
      (e) => !e.isDeleted && e.examType !== ExamType.CONSOLIDATED
    );
    if (activeAssignments.length === 0) return [];
    const assignedPairs = new Set(
      activeAssignments.map((a) => `${a.academicYearId}:${a.classId}`)
    );
    return allExams.filter((e) => assignedPairs.has(`${e.academicYearId}:${e.classId}`));
  }, [examsRes?.items, activeAssignments]);

  useEffect(() => {
    if (!queryExamId || allMyExams.length === 0 || selectedExamName) return;
    const target = allMyExams.find((e) => e.id === queryExamId);
    if (target) {
      setSelectedExamName(target.name);
      setSelectedClassId(target.classId);
      setSelectedAssignmentId('');
      setEdits({});
    }
  }, [queryExamId, allMyExams, selectedExamName]);

  const examNames = useMemo(
    () => Array.from(new Set(allMyExams.map((e) => e.name))),
    [allMyExams]
  );

  useEffect(() => {
    if (
      examNames.length > 0 &&
      (!selectedExamName || !examNames.includes(selectedExamName))
    ) {
      setSelectedExamName(examNames[0]);
      setSelectedAssignmentId('');
      setEdits({});
    }
  }, [examNames, selectedExamName]);

  const resolvedExamName =
    selectedExamName && examNames.includes(selectedExamName)
      ? selectedExamName
      : examNames[0] ?? '';

  const assignedClasses = useMemo(() => {
    const map = new Map<string, { id: string; name: string; nameBn?: string; numericValue: number }>();
    for (const a of activeAssignments) {
      if (a.schoolClass && !map.has(a.classId)) {
        const cls = a.schoolClass as { id: string; name: string; nameBn?: string; numericValue: number };
        map.set(a.classId, cls);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.numericValue - b.numericValue);
  }, [activeAssignments]);

  useEffect(() => {
    if (
      assignedClasses.length > 0 &&
      (!selectedClassId || !assignedClasses.some((c) => c.id === selectedClassId))
    ) {
      setSelectedClassId(assignedClasses[0].id);
      setSelectedAssignmentId('');
      setEdits({});
    }
  }, [assignedClasses, selectedClassId]);

  const resolvedClassId =
    selectedClassId && assignedClasses.some((c) => c.id === selectedClassId)
      ? selectedClassId
      : assignedClasses[0]?.id ?? '';

  const exam = useMemo(
    () =>
      allMyExams.find(
        (e) => e.name === resolvedExamName && e.classId === resolvedClassId
      ),
    [allMyExams, resolvedExamName, resolvedClassId]
  );

  const examAssignments = useMemo(() => {
    if (!exam) return [];
    return activeAssignments.filter(
      (a) => a.academicYearId === exam.academicYearId && a.classId === exam.classId
    );
  }, [activeAssignments, exam]);

  useEffect(() => {
    if (
      examAssignments.length > 0 &&
      (!selectedAssignmentId || !examAssignments.some((a) => a.id === selectedAssignmentId))
    ) {
      setSelectedAssignmentId(examAssignments[0].id);
      setEdits({});
    }
  }, [examAssignments, selectedAssignmentId]);

  const activeAssignment =
    examAssignments.find((a) => a.id === selectedAssignmentId) ?? examAssignments[0];

  const { data: examSubjects = [], isFetching: loadingExamSubjects } =
    useGetExamSubjectsQuery(exam?.id ?? '', {
      skip: !exam?.id,
    });

  const activeSubjectId = activeAssignment?.classSubject?.subject?.id;
  const activeGroupId =
    activeAssignment?.classSubject?.groupId ??
    activeAssignment?.classSubject?.group?.id ??
    null;
  const examSubject = useMemo(
    () =>
      examSubjects.find(
        (es) =>
          es.subjectId === activeSubjectId &&
          (!activeGroupId || !es.groupId || es.groupId === activeGroupId)
      ),
    [examSubjects, activeSubjectId, activeGroupId]
  );

  const {
    data: gradeSheet,
    isFetching: loadingGradeSheet,
    isError: errorGradeSheet,
    error: gradeSheetError,
  } = useGetGradeSheetQuery(
    {
      examSubjectId: examSubject?.id ?? '',
      sectionId: activeAssignment?.sectionId,
    },
    {
      skip: !examSubject?.id || !activeAssignment?.sectionId,
    }
  );

  // The preview must use exactly the exam's own grading scale (the one the
  // server grades with). No silent fallback to another scale: if it cannot be
  // loaded the grade column shows '—' and a warning instead of a wrong grade.
  const {
    data: examScale,
    isFetching: loadingExamScale,
    isError: errorExamScale,
  } = useGetGradingScaleByIdQuery(exam?.gradingScaleId ?? '', {
    skip: !exam?.gradingScaleId,
  });

  const scaleRanges = useMemo<GradeRange[]>(() => {
    if (!examScale || examScale.id !== exam?.gradingScaleId) return [];
    const rawRanges = (examScale.gradeRanges ?? []).filter((r) => !r.isDeleted);
    return rawRanges.map((r) => ({
      ...r,
      minPercentage: Number(r.minPercentage),
      maxPercentage: Number(r.maxPercentage),
      gradePoint: Number(r.gradePoint),
    }));
  }, [examScale, exam?.gradingScaleId]);
  const hasGradeScale = scaleRanges.length > 0;
  const showScaleWarning =
    Boolean(exam) && !loadingExamScale && (!exam?.gradingScaleId || errorExamScale || !hasGradeScale);

  if (loadingAssignments || loadingExams) return <LoadingSkeleton />;

  if (errorAssignments || errorExams) {
    return (
      <EmptyState
        title={'নম্বর এন্ট্রি পেজ লোড করা যায়নি'}
        description={'সার্ভার থেকে পরীক্ষা বা দায়িত্বের তথ্য আনতে সমস্যা হয়েছে। অনুগ্রহ করে রিফ্রেশ করুন।'}
      />
    );
  }

  const students = Array.isArray(gradeSheet?.students) ? gradeSheet.students : [];
  const gsSubject = gradeSheet?.examSubject;

  const isDeadlinePassed = Boolean(
    exam?.marksEntryDeadline && new Date() > new Date(exam.marksEntryDeadline)
  );

  const canEdit =
    Boolean(activeAssignment?.canEnterMarks) &&
    Boolean(exam) &&
    !exam?.isLocked &&
    exam?.resultStatus !== ResultPublicationStatus.PUBLISHED &&
    !isDeadlinePassed;

  const getRow = (stu: (typeof students)[number]): MarkEditDraft => {
    if (edits[stu.studentEnrollmentId]) return edits[stu.studentEnrollmentId];
    if (!stu.mark) {
      return {
        written: '',
        mcq: '',
        practical: '',
        ca: '',
        isAbsent: false,
      };
    }
    return {
      written: String(stu.mark.writtenMarks ?? ''),
      mcq: String(stu.mark.mcqMarks ?? ''),
      practical: String(stu.mark.practicalMarks ?? ''),
      ca: String(stu.mark.continuousAssessmentMarks ?? ''),
      isAbsent: stu.mark.isAbsent ?? false,
    };
  };

  const handleSave = async () => {
    if (!exam || !examSubject || !activeAssignment || !canEdit) return;
    const editedStudents = students.filter((s) => {
      if (s.mark?.isLocked) return false;
      if (s.isOptionalSubject && !s.isEnrolledOptional) return false;
      const edit = edits[s.studentEnrollmentId];
      if (!edit) return false;
      if (s.mark) return true;
      return (
        edit.isAbsent ||
        edit.written !== '' ||
        edit.mcq !== '' ||
        edit.practical !== '' ||
        edit.ca !== ''
      );
    });

    if (editedStudents.length === 0) {
      toast.info(
        'সংরক্ষণের জন্য অন্তত একজন শিক্ষার্থীর নম্বর লিখুন।'
      );
      return;
    }

    for (const stu of editedStudents) {
      const r = getRow(stu);
      if (r.isAbsent) continue;
      const w = Number(r.written || 0);
      const m = Number(r.mcq || 0);
      const p = Number(r.practical || 0);
      const c = Number(r.ca || 0);
      if (w < 0 || m < 0 || p < 0 || c < 0) {
        toast.error(
          `রোল ${formatNumber(stu.roll, 'bn')}: ঋণাত্মক নম্বর গ্রহণযোগ্য নয়।`
        );
        return;
      }
      if (w > wMax || m > mMax || p > pMax || c > caMax) {
        toast.error(
          `রোল ${formatNumber(stu.roll, 'bn')}: পূর্ণমানের চেয়ে বেশি নম্বর দেওয়া হয়েছে। লাল চিহ্নিত ঘরগুলো ঠিক করুন।`
        );
        return;
      }
    }

    try {
      const res = await saveBulkMarks({
        examSubjectId: examSubject.id,
        sectionId: activeAssignment.sectionId,
        marks: editedStudents.map((stu) => {
          const r = getRow(stu);
          return {
            studentEnrollmentId: stu.studentEnrollmentId,
            isAbsent: r.isAbsent,
            writtenMarks: r.isAbsent ? 0 : Number(r.written || 0),
            mcqMarks: r.isAbsent ? 0 : Number(r.mcq || 0),
            practicalMarks: r.isAbsent ? 0 : Number(r.practical || 0),
            continuousAssessmentMarks: r.isAbsent ? 0 : Number(r.ca || 0),
          };
        }),
      }).unwrap();

      toast.success(
        `${formatNumber(res.totalProcessed, 'bn')} জন শিক্ষার্থীর নম্বর সংরক্ষিত হয়েছে`
      );
      setEdits({});
      setIsEntryMode(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'নম্বর সংরক্ষণ ব্যর্থ হয়েছে'));
    }
  };

  const wMax = gsSubject?.writtenFullMarks ?? examSubject?.writtenFullMarks ?? 0;
  const mMax = gsSubject?.mcqFullMarks ?? examSubject?.mcqFullMarks ?? 0;
  const pMax = gsSubject?.practicalFullMarks ?? examSubject?.practicalFullMarks ?? 0;
  const caMax =
    gsSubject?.continuousAssessmentFullMarks ??
    examSubject?.continuousAssessmentFullMarks ??
    0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={'শিক্ষক নম্বর এন্ট্রি'}
        description={'শুধুমাত্র আপনার নির্ধারিত শ্রেণি, শাখা ও বিষয়ের শিক্ষার্থীদের নম্বর এন্ট্রি করুন'}
      />

      {activeAssignments.length === 0 ? (
        <EmptyState
          title={'কোনো বিষয় বরাদ্দ নেই'}
          description={'আপনাকে এখনও কোনো শ্রেণি ও বিষয়ের শিক্ষক হিসেবে নির্ধারণ করা হয়নি।'}
        />
      ) : (
        <>
          <Card className="p-4 flex flex-wrap items-end gap-3">
            <div className="w-full sm:w-52">
              <label className="text-sm font-medium text-muted-foreground block mb-1">
                {'পরীক্ষা নির্বাচন'}
              </label>
              <Select
                value={resolvedExamName}
                disabled={examNames.length === 0}
                onChange={(e) => {
                  setSelectedExamName(e.target.value);
                  setSelectedAssignmentId('');
                  setIsEntryMode(false);
                  setEdits({});
                }}
                className="h-9 text-sm"
              >
                {examNames.length === 0 && (
                  <option value="">{'কোনো পরীক্ষা নেই'}</option>
                )}
                {examNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-full sm:w-40">
              <label className="text-sm font-medium text-muted-foreground block mb-1">
                {'শ্রেণি নির্বাচন'}
              </label>
              <Select
                value={resolvedClassId}
                onChange={(e) => {
                  setSelectedClassId(e.target.value);
                  setSelectedAssignmentId('');
                  setIsEntryMode(false);
                  setEdits({});
                }}
                className="h-9 text-sm"
              >
                {assignedClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.nameBn ||
                      ({
                        'Class 6': '৬ষ্ঠ শ্রেণি',
                        'Class 7': '৭ম শ্রেণি',
                        'Class 8': '৮ম শ্রেণি',
                        'Class 9': '৯ম শ্রেণি',
                        'Class 10': '১০ম শ্রেণি',
                      }[cls.name] ?? cls.name)}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-full sm:w-56">
              <label className="text-sm font-medium text-muted-foreground block mb-1">
                {'বিষয় ও শাখা'}
              </label>
              <Select
                value={activeAssignment?.id ?? ''}
                disabled={examAssignments.length === 0}
                onChange={(e) => {
                  setSelectedAssignmentId(e.target.value);
                  setIsEntryMode(false);
                  setEdits({});
                }}
                className="h-9 text-sm"
              >
                {examAssignments.length === 0 && (
                  <option value="">{'কোনো বিষয় নেই'}</option>
                )}
                {examAssignments.map((a) => {
                  const sub = a.classSubject?.subject;
                  const subName = sub?.nameBn || sub?.name;
                  const grpName =
                    a.classSubject?.group?.nameBn || a.classSubject?.group?.name;
                  return (
                    <option key={a.id} value={a.id}>
                      {subName || '—'}
                      {grpName ? ` [${grpName}]` : ''} ({a.section?.name ?? '—'}{' '}
                      {'শাখা'})
                      {a.canEnterMarks ? '' : ` [${'শুধু দেখা'}]`}
                    </option>
                  );
                })}
              </Select>
            </div>

            <div className="sm:ml-auto w-full sm:w-auto flex items-center gap-2">
              {!isEntryMode ? (
                <Button
                  variant="primary"
                  size="sm"
                  className="h-9 w-full sm:w-auto"
                  disabled={!canEdit || !examSubject || students.length === 0}
                  onClick={() => setIsEntryMode(true)}
                >
                  <Pencil className="w-4 h-4 mr-1.5" />
                  {'নম্বর এন্ট্রি'}
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9"
                    disabled={saving}
                    onClick={() => {
                      setIsEntryMode(false);
                      setEdits({});
                    }}
                  >
                    {'বাতিল'}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="h-9 w-full sm:w-auto"
                    disabled={!canEdit || saving || !examSubject || students.length === 0}
                    onClick={handleSave}
                  >
                    <Save className="w-4 h-4 mr-1.5" />
                    {saving
                      ? 'সংরক্ষণ হচ্ছে...'
                      : 'নম্বর সংরক্ষণ করুন'}
                  </Button>
                </>
              )}
            </div>
          </Card>

          {activeAssignment && !activeAssignment.canEnterMarks && (
            <div className="p-4 rounded-[var(--radius)] border border-warning/40 bg-warning/10 flex items-start gap-3 text-sm">
              <ShieldAlert className="w-5 h-5 text-warning shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {'এই বিষয়ের নম্বর এন্ট্রি অনুমতি আপনার জন্য সীমাবদ্ধ'}
                </p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {'আপনি এই বিষয়ের নম্বর শুধুমাত্র দেখতে পারবেন, পরিবর্তন করতে পারবেন না।'}
                </p>
              </div>
            </div>
          )}

          {exam && (exam.isLocked || exam.resultStatus === ResultPublicationStatus.PUBLISHED) && (
            <div className="p-3.5 rounded-[var(--radius)] border border-border bg-surface-muted flex items-center gap-2.5 text-sm">
              <Lock className="w-4 h-4 text-muted-foreground" />
              <span>
                {'এই পরীক্ষার নম্বর লক বা প্রকাশিত হয়ে গেছে। পরিবর্তনের জন্য অ্যাডমিনের অনুমতি প্রয়োজন।'}
              </span>
            </div>
          )}

          {isDeadlinePassed && exam?.marksEntryDeadline && (
            <div className="p-3.5 rounded-[var(--radius)] border border-destructive/30 bg-destructive/10 flex items-center gap-2.5 text-sm text-destructive">
              <Clock className="w-4 h-4 shrink-0" />
              <span>
                {`নম্বর এন্ট্রির শেষ সময় (${formatDateShort(exam.marksEntryDeadline, 'bn')}) অতিক্রান্ত হয়েছে।`}
              </span>
            </div>
          )}

          {!exam ? (
            <EmptyState
              title={'নির্বাচিত শ্রেণি ও পরীক্ষার তথ্য পাওয়া যায়নি'}
              description={'নির্বাচিত শ্রেণির জন্য এই পরীক্ষাটি তৈরি করা হয়নি অথবা সক্রিয় কোনো পরীক্ষা নেই।'}
            />
          ) : loadingExamSubjects || loadingGradeSheet ? (
            <LoadingSkeleton />
          ) : errorGradeSheet ? (
            <EmptyState
              title={'নম্বর শীট লোড করা যায়নি'}
              description={getErrorMessage(
                gradeSheetError,
                'সার্ভার থেকে এই শাখার শিক্ষার্থীদের নম্বর শীট আনতে সমস্যা হয়েছে।'
              )}
            />
          ) : !examSubject ? (
            <EmptyState
              title={'এই পরীক্ষায় বিষয়টি অন্তর্ভুক্ত নয়'}
              description={'অ্যাডমিন প্যানেল থেকে এই পরীক্ষায় বিষয়ের পূর্ণমান নির্ধারণ করা হয়নি।'}
            />
          ) : students.length === 0 ? (
            <EmptyState
              title={'কোনো শিক্ষার্থী পাওয়া যায়নি'}
              description={'এই শ্রেণি ও শাখায় কোনো সক্রিয় শিক্ষার্থী ভর্তি নেই।'}
            />
          ) : (
            <Card className="overflow-hidden">
              {showScaleWarning && (
                <div className="px-4 py-2.5 border-b border-warning/40 bg-warning/10 text-sm flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                  <span>
                    {'এই পরীক্ষার গ্রেডিং স্কেল পাওয়া যায়নি, তাই গ্রেড প্রিভিউ দেখানো হচ্ছে না। নম্বর সংরক্ষণে সমস্যা নেই; চূড়ান্ত গ্রেড সার্ভার ফলাফল প্রসেসের সময় হিসাব করবে। অ্যাডমিনকে পরীক্ষার গ্রেডিং স্কেলটি যাচাই করতে বলুন।'}
                  </span>
                </div>
              )}
              <div className="px-4 py-3 border-b border-border bg-surface-muted/50 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold">
                  {(() => {
                    const clsObj = assignedClasses.find((c) => c.id === resolvedClassId);
                    const clsLabel = clsObj ? (clsObj.nameBn || clsObj.name) : '';
                    const secLabel = activeAssignment?.section?.name
                      ? `${activeAssignment.section.name} ${'শাখা'}`
                      : '';
                    const subLabel = activeAssignment?.classSubject?.subject?.nameBn ||
                        activeAssignment?.classSubject?.subject?.name;
                    return [clsLabel, secLabel, subLabel].filter(Boolean).join(' · ');
                  })()}{' '}
                  — {'পূর্ণমান:'}{' '}
                  {formatNumber(gsSubject?.fullMarks ?? examSubject.fullMarks, 'bn')} (
                  {[
                    wMax > 0 ? `${'লিখিত'} ${formatNumber(wMax, 'bn')}` : null,
                    mMax > 0 ? `MCQ ${formatNumber(mMax, 'bn')}` : null,
                    pMax > 0 ? `${'ব্যবহারিক'} ${formatNumber(pMax, 'bn')}` : null,
                    caMax > 0 ? `CA ${formatNumber(caMax, 'bn')}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  )
                </span>
                <div className="flex items-center gap-3">
                  {gradeSheet?.summary && (
                    <span className="text-sm text-muted-foreground">
                      {`এন্ট্রি সম্পন্ন: ${formatNumber(gradeSheet.summary.marksEnteredCount, 'bn')}/${formatNumber(gradeSheet.summary.totalStudents, 'bn')}`}
                    </span>
                  )}
                  <StatusBadge
                    enumName="ResultPublicationStatus"
                    value={exam.resultStatus as ResultPublicationStatus}
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-base">
                  <thead className="bg-surface-muted/70 text-sm text-muted-foreground border-b border-border">
                    <tr>
                      <th className="px-3 py-3 text-center w-16 font-semibold">{'রোল'}</th>
                      <th className="px-3 py-3 text-left min-w-[180px] font-semibold">{'শিক্ষার্থী'}</th>
                      <th className="px-3 py-3 text-center w-24 font-semibold">{'অনুপস্থিত'}</th>
                      {wMax > 0 && (
                        <th className="px-3 py-3 text-right w-28 font-semibold">
                          <div>{'লিখিত'}</div>
                          <div className="text-sm font-normal text-primary">({formatNumber(wMax, 'bn')})</div>
                        </th>
                      )}
                      {mMax > 0 && (
                        <th className="px-3 py-3 text-right w-28 font-semibold">
                          <div>MCQ</div>
                          <div className="text-sm font-normal text-primary">({formatNumber(mMax, 'bn')})</div>
                        </th>
                      )}
                      {pMax > 0 && (
                        <th className="px-3 py-3 text-right w-28 font-semibold">
                          <div>{'ব্যবহারিক'}</div>
                          <div className="text-sm font-normal text-primary">({formatNumber(pMax, 'bn')})</div>
                        </th>
                      )}
                      {caMax > 0 && (
                        <th className="px-3 py-3 text-right w-28 font-semibold">
                          <div>CA</div>
                          <div className="text-sm font-normal text-primary">({formatNumber(caMax, 'bn')})</div>
                        </th>
                      )}
                      <th className="px-3 py-3 text-right w-24 font-semibold">{'মোট'}</th>
                      <th className="px-3 py-3 text-center w-24 font-semibold">{'গ্রেড'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {students.map((stu) => {
                      const row = getRow(stu);
                      const rowLocked = Boolean(stu.mark?.isLocked);
                      const notEnrolledOptional = Boolean(
                        stu.isOptionalSubject && !stu.isEnrolledOptional
                      );
                      const rowEditable =
                        isEntryMode && canEdit && !rowLocked && !notEnrolledOptional;
                      const hasEntered =
                        !notEnrolledOptional &&
                        (Boolean(stu.mark) ||
                          row.isAbsent ||
                          row.written !== '' ||
                          row.mcq !== '' ||
                          row.practical !== '' ||
                          row.ca !== '');
                      const wNum = Number(row.written || 0);
                      const mNum = Number(row.mcq || 0);
                      const pNum = Number(row.practical || 0);
                      const caNum = Number(row.ca || 0);
                      const total = row.isAbsent ? 0 : wNum + mNum + pNum + caNum;
                      const grade = evaluateExamSubjectMark(
                        {
                          writtenMarks: wNum,
                          mcqMarks: mNum,
                          practicalMarks: pNum,
                          continuousAssessmentMarks: caNum,
                          isAbsent: row.isAbsent,
                        },
                        examSubject,
                        scaleRanges
                      );

                      return (
                        <tr
                          key={stu.studentEnrollmentId}
                          className={
                            notEnrolledOptional
                              ? 'bg-surface-muted/20 opacity-60'
                              : 'hover:bg-surface-muted/30'
                          }
                        >
                          <td className="px-3 py-2.5 text-center font-semibold">
                            {formatNumber(stu.roll, 'bn')}
                          </td>
                          <td className="px-3 py-2.5 font-medium">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>
                                {stu.nameBn || stu.name}
                              </span>
                              {stu.group && (
                                <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium">
                                  {stu.group}
                                </span>
                              )}
                              {notEnrolledOptional && (
                                <span className="text-[11px] px-1.5 py-0.5 rounded bg-warning/15 text-warning font-semibold">
                                  {'৪র্থ বিষয় নয়'}
                                </span>
                              )}
                              {rowLocked && (
                                <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <input
                              type="checkbox"
                              disabled={!rowEditable}
                              checked={row.isAbsent}
                              onChange={(e) =>
                                setEdits((prev) => ({
                                  ...prev,
                                  [stu.studentEnrollmentId]: {
                                    ...row,
                                    isAbsent: e.target.checked,
                                  },
                                }))
                              }
                              className="w-4 h-4 accent-primary cursor-pointer"
                            />
                          </td>
                          {wMax > 0 && (() => {
                            const overMax = !row.isAbsent && row.written !== '' && Number(row.written) > wMax;
                            return (
                              <td className="px-3 py-2.5 text-right">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label="লিখিত নম্বর"
                                  disabled={!rowEditable || row.isAbsent}
                                  value={row.isAbsent ? '' : row.written}
                                  onChange={(e) => {
                                    const v = sanitizeMarkInput(e.target.value);
                                    setEdits((prev) => ({
                                      ...prev,
                                      [stu.studentEnrollmentId]: { ...row, written: v },
                                    }));
                                  }}
                                  className={`w-16 text-right px-2 py-1.5 border rounded font-medium text-foreground ${
                                    row.isAbsent
                                      ? 'border-border/60 bg-surface-muted/40 opacity-40'
                                      : overMax
                                        ? 'border-destructive ring-1 ring-destructive/40 bg-destructive/5'
                                        : !isEntryMode
                                          ? 'border-border/60 bg-surface-muted/30'
                                          : 'border-border bg-surface'
                                  }`}
                                />
                                {overMax && (
                                  <div className="text-[11px] font-medium text-destructive mt-0.5">
                                    {`সর্বোচ্চ ${formatNumber(wMax, 'bn')}`}
                                  </div>
                                )}
                              </td>
                            );
                          })()}
                          {mMax > 0 && (() => {
                            const overMax = !row.isAbsent && row.mcq !== '' && Number(row.mcq) > mMax;
                            return (
                              <td className="px-3 py-2.5 text-right">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label="MCQ নম্বর"
                                  disabled={!rowEditable || row.isAbsent}
                                  value={row.isAbsent ? '' : row.mcq}
                                  onChange={(e) => {
                                    const v = sanitizeMarkInput(e.target.value);
                                    setEdits((prev) => ({
                                      ...prev,
                                      [stu.studentEnrollmentId]: { ...row, mcq: v },
                                    }));
                                  }}
                                  className={`w-16 text-right px-2 py-1.5 border rounded font-medium text-foreground ${
                                    row.isAbsent
                                      ? 'border-border/60 bg-surface-muted/40 opacity-40'
                                      : overMax
                                        ? 'border-destructive ring-1 ring-destructive/40 bg-destructive/5'
                                        : !isEntryMode
                                          ? 'border-border/60 bg-surface-muted/30'
                                          : 'border-border bg-surface'
                                  }`}
                                />
                                {overMax && (
                                  <div className="text-[11px] font-medium text-destructive mt-0.5">
                                    {`সর্বোচ্চ ${formatNumber(mMax, 'bn')}`}
                                  </div>
                                )}
                              </td>
                            );
                          })()}
                          {pMax > 0 && (() => {
                            const overMax = !row.isAbsent && row.practical !== '' && Number(row.practical) > pMax;
                            return (
                              <td className="px-3 py-2.5 text-right">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label="ব্যবহারিক নম্বর"
                                  disabled={!rowEditable || row.isAbsent}
                                  value={row.isAbsent ? '' : row.practical}
                                  onChange={(e) => {
                                    const v = sanitizeMarkInput(e.target.value);
                                    setEdits((prev) => ({
                                      ...prev,
                                      [stu.studentEnrollmentId]: { ...row, practical: v },
                                    }));
                                  }}
                                  className={`w-16 text-right px-2 py-1.5 border rounded font-medium text-foreground ${
                                    row.isAbsent
                                      ? 'border-border/60 bg-surface-muted/40 opacity-40'
                                      : overMax
                                        ? 'border-destructive ring-1 ring-destructive/40 bg-destructive/5'
                                        : !isEntryMode
                                          ? 'border-border/60 bg-surface-muted/30'
                                          : 'border-border bg-surface'
                                  }`}
                                />
                                {overMax && (
                                  <div className="text-[11px] font-medium text-destructive mt-0.5">
                                    {`সর্বোচ্চ ${formatNumber(pMax, 'bn')}`}
                                  </div>
                                )}
                              </td>
                            );
                          })()}
                          {caMax > 0 && (() => {
                            const overMax = !row.isAbsent && row.ca !== '' && Number(row.ca) > caMax;
                            return (
                              <td className="px-3 py-2.5 text-right">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label="ধারাবাহিক মূল্যায়ন নম্বর"
                                  disabled={!rowEditable || row.isAbsent}
                                  value={row.isAbsent ? '' : row.ca}
                                  onChange={(e) => {
                                    const v = sanitizeMarkInput(e.target.value);
                                    setEdits((prev) => ({
                                      ...prev,
                                      [stu.studentEnrollmentId]: { ...row, ca: v },
                                    }));
                                  }}
                                  className={`w-16 text-right px-2 py-1.5 border rounded font-medium text-foreground ${
                                    row.isAbsent
                                      ? 'border-border/60 bg-surface-muted/40 opacity-40'
                                      : overMax
                                        ? 'border-destructive ring-1 ring-destructive/40 bg-destructive/5'
                                        : !isEntryMode
                                          ? 'border-border/60 bg-surface-muted/30'
                                          : 'border-border bg-surface'
                                  }`}
                                />
                                {overMax && (
                                  <div className="text-[11px] font-medium text-destructive mt-0.5">
                                    {`সর্বোচ্চ ${formatNumber(caMax, 'bn')}`}
                                  </div>
                                )}
                              </td>
                            );
                          })()}
                          <td className="px-3 py-2.5 text-right font-bold">
                            {hasEntered ? formatNumber(total, 'bn') : '—'}
                          </td>
                          <td
                            className={`px-3 py-2.5 text-center font-bold ${
                              !hasEntered || (!hasGradeScale && !row.isAbsent)
                                ? 'text-muted-foreground'
                                : grade.isPassed
                                ? 'text-success'
                                : 'text-destructive'
                            }`}
                          >
                            {!hasEntered
                              ? '—'
                              : row.isAbsent
                              ? 'F'
                              : !hasGradeScale
                              ? '—'
                              : grade.letterGrade}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
