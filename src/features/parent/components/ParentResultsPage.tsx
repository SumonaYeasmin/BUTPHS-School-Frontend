'use client';

import React, { useMemo, useState } from 'react';
import { Printer, Users } from 'lucide-react';
import { useGetAuthProfileQuery } from '@/src/features/auth/api/auth.api';
import {
  useGetParentByIdQuery,
  useGetSchoolClassesQuery,
  type ParentChildItem,
} from '@/src/services/academic';
import {
  useGetExamsQuery,
  useGetStudentTranscriptQuery,
} from '@/src/features/examinations/api/examinations.api';
import { useGetStudentByIdQuery } from '@/src/features/students/api/students.api';
import { useAppSelector } from '@/src/store/hooks';
import {
  EmptyState,
  LoadingSkeleton,
} from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import {
  PrintableMarksheet,
  type PrintableMarksheetProps,
} from '@/src/components/print/PrintDocuments';
import { Button, Card, Select } from '@/src/components/ui/primitives';
import { formatYear } from '@/src/lib/formatters';
import { triggerPrint } from '@/src/lib/utils/cn';
import { useLiveSchoolProfile } from '@/src/features/institution/hooks/useSchoolProfile';
import { ResultPublicationStatus } from '@/src/types/enums';

interface StudentEnrollmentOption {
  id: string;
  roll: number;
  status: string;
  academicYearId: string;
  classId: string;
  enrollmentDate?: string;
  academicYear?: { id: string; name: string; isActive?: boolean };
  schoolClass?: { id: string; name: string; nameBn?: string | null; numericValue?: number };
  section?: { id: string; name: string };
}

function getEnrollmentPriority(e: StudentEnrollmentOption): number {
  const activeYearBonus = e.academicYear?.isActive ? 100 : 0;
  const activeStatusBonus = e.status === 'ACTIVE' ? 10 : 0;
  return activeYearBonus + activeStatusBonus;
}

function toTimestamp(value?: string | null): number {
  if (!value) return 0;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? 0 : ms;
}

function ChildSwitcherBar({
  childrenList,
  selectedStudentId,
  classNameMap,
  onChange,
}: {
  childrenList: ParentChildItem[];
  selectedStudentId: string;
  classNameMap: Map<string, string>;
  onChange: (id: string) => void;
}) {
  if (childrenList.length <= 1) return null;
  return (
    <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3 bg-muted/30">
      <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Users className="w-4 h-4 text-primary" />
        <span>{'সন্তান নির্বাচন করুন:'}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {childrenList.map((c) => {
          const active = c.studentId === selectedStudentId;
          const clsLabel = c.currentClass
            ? classNameMap.get(c.currentClass) ?? c.currentClass
            : '';
          return (
            <button
              key={c.mappingId}
              type="button"
              onClick={() => onChange(c.studentId)}
              className={`px-3 py-1.5 rounded-[var(--radius)] text-sm font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background text-foreground border-border hover:bg-muted/50'
              }`}
            >
              {c.studentNameBn || c.studentNameEn}
              {clsLabel ? ` · ${clsLabel}` : ''}
              {c.currentSection ? ` (${c.currentSection})` : ''}
            </button>
          );
        })}
      </div>
    </Card>
  );
}

export function ParentResultsPage() {
  const auth = useAppSelector((s) => s.auth);
  const { data: meData, isLoading: loadingMe } = useGetAuthProfileQuery();
  const { data: allClasses = [] } = useGetSchoolClassesQuery();

  const parentId = meData?.parent?.id || auth.user?.parentId || '';

  const {
    data: parentDetail,
    isLoading: loadingParent,
  } = useGetParentByIdQuery(parentId, { skip: !parentId });

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState('');
  const [selectedExamId, setSelectedExamId] = useState('');

  const schoolProfile = useLiveSchoolProfile();

  const classNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cls of allClasses) {
      map.set(cls.name, cls.nameBn || cls.name);
    }
    return map;
  }, [allClasses]);

  const children = parentDetail?.children ?? [];
  const activeChild = useMemo(() => {
    if (children.length === 0) return null;
    if (selectedStudentId) {
      const found = children.find((c) => c.studentId === selectedStudentId);
      if (found) return found;
    }
    return children[0] ?? null;
  }, [children, selectedStudentId]);

  const { data: studentDetail } = useGetStudentByIdQuery(
    activeChild?.studentId ?? '',
    { skip: !activeChild?.studentId }
  );

  const enrollmentHistory = useMemo<StudentEnrollmentOption[]>(() => {
    const rawEnrollments = (
      studentDetail as { enrollments?: StudentEnrollmentOption[] } | undefined
    )?.enrollments;
    if (rawEnrollments && rawEnrollments.length > 0) {
      return [...rawEnrollments].sort((a, b) => {
        const prioDiff = getEnrollmentPriority(b) - getEnrollmentPriority(a);
        if (prioDiff !== 0) return prioDiff;
        const yrDiff =
          (Number(b.academicYear?.name) || 0) - (Number(a.academicYear?.name) || 0);
        if (yrDiff !== 0) return yrDiff;
        return toTimestamp(b.enrollmentDate) - toTimestamp(a.enrollmentDate);
      });
    }
    if (activeChild?.enrollmentId && activeChild?.classId) {
      return [
        {
          id: activeChild.enrollmentId,
          roll: activeChild.currentRoll ?? 1,
          status: 'ACTIVE',
          academicYearId: activeChild.academicYearId ?? '',
          classId: activeChild.classId,
          academicYear: activeChild.academicYear
            ? {
                id: activeChild.academicYearId ?? '',
                name: activeChild.academicYear,
                isActive: true,
              }
            : undefined,
          schoolClass: activeChild.currentClass
            ? {
                id: activeChild.classId,
                name: activeChild.currentClass,
                nameBn: classNameMap.get(activeChild.currentClass) ?? activeChild.currentClass,
              }
            : undefined,
          section: activeChild.currentSection
            ? { id: activeChild.sectionId ?? '', name: activeChild.currentSection }
            : undefined,
        },
      ];
    }
    return [];
  }, [studentDetail, activeChild, classNameMap]);

  const activeEnrollment = useMemo(() => {
    if (enrollmentHistory.length === 0) return null;
    if (selectedEnrollmentId) {
      const found = enrollmentHistory.find((e) => e.id === selectedEnrollmentId);
      if (found) return found;
    }
    return (
      enrollmentHistory.find((e) => e.academicYear?.isActive && e.status === 'ACTIVE') ??
      enrollmentHistory.find((e) => e.academicYear?.isActive) ??
      enrollmentHistory.find((e) => e.status === 'ACTIVE') ??
      enrollmentHistory[0] ??
      null
    );
  }, [enrollmentHistory, selectedEnrollmentId]);

  const resolvedClassId = activeEnrollment?.classId ?? activeChild?.classId ?? '';
  const resolvedAcademicYearId =
    activeEnrollment?.academicYearId ?? activeChild?.academicYearId ?? '';

  const {
    data: examsData,
    isLoading: loadingExams,
  } = useGetExamsQuery(
    {
      ...(resolvedAcademicYearId ? { academicYearId: resolvedAcademicYearId } : {}),
      classId: resolvedClassId || undefined,
      resultStatus: ResultPublicationStatus.PUBLISHED,
      limit: 100,
    },
    { skip: !resolvedClassId }
  );

  const publishedExams = useMemo(
    () =>
      (examsData?.items ?? [])
        .filter((e) => !e.isDeleted && e.resultStatus === ResultPublicationStatus.PUBLISHED)
        .sort((a, b) => {
          const examDateDiff =
            (toTimestamp(b.endDate) || toTimestamp(b.startDate)) -
            (toTimestamp(a.endDate) || toTimestamp(a.startDate));
          if (examDateDiff !== 0) return examDateDiff;
          const pubDiff = toTimestamp(b.publishedAt) - toTimestamp(a.publishedAt);
          if (pubDiff !== 0) return pubDiff;
          return toTimestamp(b.createdAt) - toTimestamp(a.createdAt);
        }),
    [examsData]
  );

  const enrollmentId = activeEnrollment?.id ?? activeChild?.enrollmentId ?? '';

  const activeExam = useMemo(() => {
    if (publishedExams.length === 0) return null;
    if (selectedExamId) {
      const found = publishedExams.find((e) => e.id === selectedExamId);
      if (found) return found;
    }
    return publishedExams[0] ?? null;
  }, [publishedExams, selectedExamId]);

  const examId = activeExam?.id ?? '';

  const {
    data: transcript,
    isLoading: loadingTranscript,
    isFetching: fetchingTranscript,
    isError: transcriptError,
  } = useGetStudentTranscriptQuery(
    { enrollmentId, examId },
    { skip: !enrollmentId || !examId }
  );

  const marksheetProps: PrintableMarksheetProps | null = useMemo(() => {
    if (!transcript || !activeExam) return null;
    const clsName = transcript.student.class;
    const clsNameBn = classNameMap.get(clsName) ?? clsName;

    return {
      school: schoolProfile,
      examName: transcript.examination.name || activeExam.name,
      student: {
        studentId: transcript.student.studentId,
        nameEn: transcript.student.name,
        nameBn: transcript.student.nameBn,
        roll: transcript.student.roll,
        className: clsName,
        classNameBn: clsNameBn,
        sectionName: transcript.student.section,
        academicYear: transcript.student.academicYear,
      },
      summary: {
        totalFullMarks: transcript.resultSummary.totalFullMarks,
        totalMarks: transcript.resultSummary.totalMarks,
        gpa: transcript.resultSummary.gpa,
        gpaWithoutOptional: transcript.resultSummary.gpaWithoutOptional,
        letterGrade: transcript.resultSummary.letterGrade,
        meritPosition: transcript.resultSummary.meritPosition,
        sectionMeritPosition: transcript.resultSummary.sectionMeritPosition,
        failedSubjectCount: transcript.resultSummary.failedSubjectCount,
        resultStatus: transcript.resultSummary.resultStatus,
        publishedAt: transcript.resultSummary.publishedAt,
      },
      subjects: transcript.subjects.map((s) => ({
        subjectCode: s.officialCode ?? '—',
        subjectName: s.subjectName,
        subjectNameBn: s.subjectName,
        fullMarks: s.fullMarks,
        writtenMarks: s.obtainedMarks,
        mcqMarks: 0,
        practicalMarks: 0,
        totalMarks: s.obtainedMarks,
        letterGrade: s.letterGrade,
        gradePoint: s.gradePoint,
        isPassed: s.isPassed,
        isOptional: s.isOptional,
        bonusGradePoint: s.bonusGradePoint,
        isAbsent: s.isAbsent,
      })),
    };
  }, [transcript, activeExam, classNameMap, schoolProfile]);

  if (loadingMe || (Boolean(parentId) && loadingParent)) {
    return <LoadingSkeleton />;
  }

  const activeChildClassLabel = activeChild?.currentClass
    ? classNameMap.get(activeChild.currentClass) ?? activeChild.currentClass
    : '';
  const activeChildDisplayName = activeChild
    ? activeChild.studentNameBn || activeChild.studentNameEn || activeChild.studentName
    : '';

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-border">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight font-bn">
            {'প্রকাশিত ফলাফল ও মার্কশিট'}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1.5 leading-relaxed font-bn">
            {activeChild
              ? `${activeChildDisplayName}${activeChildClassLabel ? ` · ${activeChildClassLabel}` : ''}${activeChild.currentSection ? ` (${activeChild.currentSection})` : ''}`
              : 'পরীক্ষার বিষয়ভিত্তিক নম্বর, জিপিএ ও মার্কশিট'}
          </p>
        </div>
        {marksheetProps && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => triggerPrint()}
            className="self-end sm:self-auto shrink-0"
          >
            <Printer className="w-4 h-4" />
            {'মার্কশিট প্রিন্ট করুন'}
          </Button>
        )}
      </div>

      {!parentId ? (
        <EmptyState
          title={'অভিভাবক প্রোফাইল যুক্ত নেই'}
          description={'আপনার অ্যাকাউন্টের সাথে এখনো কোনো অভিভাবক প্রোফাইল লিংক করা হয়নি।'}
        />
      ) : !activeChild ? (
        <EmptyState
          title={'কোনো সন্তান লিংক করা নেই'}
          description={'আপনার অভিভাবক প্রোফাইলের সাথে কোনো শিক্ষার্থীর তথ্য যুক্ত করা হলে এখানে ফলাফল ও মার্কশিট দেখতে পাবেন।'}
        />
      ) : (
        <>
          <div className="no-print space-y-4">
            <ChildSwitcherBar
              childrenList={children}
              selectedStudentId={activeChild.studentId}
              classNameMap={classNameMap}
              onChange={(id) => {
                setSelectedStudentId(id);
                setSelectedEnrollmentId('');
                setSelectedExamId('');
              }}
            />

            {(enrollmentHistory.length > 1 || publishedExams.length > 0) && (
              <Card className="p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 sm:gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 flex-1 sm:max-w-xl">
                    {enrollmentHistory.length > 1 && (
                      <div>
                        <label
                          htmlFor="parent-result-session"
                          className="block text-sm font-semibold text-muted-foreground mb-1.5"
                        >
                          {'শ্রেণি ও শিক্ষাবর্ষ'}
                        </label>
                        <Select
                          id="parent-result-session"
                          aria-label={'শ্রেণি ও শিক্ষাবর্ষ'}
                          value={activeEnrollment?.id ?? ''}
                          onChange={(e) => {
                            setSelectedEnrollmentId(e.target.value);
                            setSelectedExamId('');
                          }}
                          className="w-full"
                        >
                          {enrollmentHistory.map((enr) => {
                            const yrLabel = formatYear(enr.academicYear?.name, 'bn');
                            const clsLabel =
                              enr.schoolClass?.nameBn ||
                              (enr.schoolClass?.name
                                ? classNameMap.get(enr.schoolClass.name) ?? enr.schoolClass.name
                                : '');
                            const secLabel = enr.section?.name ? ` (${enr.section.name})` : '';
                            return (
                              <option key={enr.id} value={enr.id}>
                                {`${clsLabel}${secLabel} — ${yrLabel}`}
                              </option>
                            );
                          })}
                        </Select>
                      </div>
                    )}

                    {publishedExams.length > 0 && (
                      <div className={enrollmentHistory.length <= 1 ? 'sm:col-span-2 sm:max-w-xs' : ''}>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label
                            htmlFor="parent-result-exam"
                            className="block text-sm font-semibold text-muted-foreground"
                          >
                            {'পরীক্ষা নির্বাচন করুন'}
                          </label>
                          {activeExam && (
                            <StatusBadge
                              enumName="ResultPublicationStatus"
                              value={activeExam.resultStatus}
                              className="sm:hidden border-0 bg-transparent px-0 py-0 gap-1 shrink-0"
                            />
                          )}
                        </div>
                        <Select
                          id="parent-result-exam"
                          aria-label={'পরীক্ষা নির্বাচন করুন'}
                          value={activeExam?.id ?? ''}
                          onChange={(e) => setSelectedExamId(e.target.value)}
                          className="w-full"
                        >
                          {publishedExams.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                              {ex.name}
                            </option>
                          ))}
                        </Select>
                      </div>
                    )}
                  </div>

                  {activeExam && (
                    <StatusBadge
                      enumName="ResultPublicationStatus"
                      value={activeExam.resultStatus}
                      className="hidden sm:inline-flex shrink-0 sm:mb-1"
                    />
                  )}
                </div>
              </Card>
            )}
          </div>

          {!enrollmentId || !resolvedClassId ? (
            <EmptyState
              title={'চলমান ভর্তি তথ্য পাওয়া যায়নি'}
              description={'এই শিক্ষার্থীর চলমান শিক্ষাবর্ষের ভর্তি তথ্য এখনো সক্রিয় নেই।'}
            />
          ) : loadingExams || loadingTranscript || fetchingTranscript ? (
            <LoadingSkeleton />
          ) : !activeExam ? (
            <EmptyState
              title={'কোনো প্রকাশিত ফলাফল পাওয়া যায়নি'}
              description={'খসড়া বা স্থগিত ফলাফল এখানে প্রদর্শিত হয় না। বিদ্যালয় থেকে ফলাফল প্রকাশিত হলে এখানে দেখতে পাবেন।'}
            />
          ) : transcriptError || !marksheetProps ? (
            <EmptyState
              title={'এই পরীক্ষার ফলাফল পাওয়া যায়নি'}
              description={'নির্বাচিত পরীক্ষার জন্য এই শিক্ষার্থীর ফলাফল এখনো তৈরি বা প্রকাশিত হয়নি।'}
            />
          ) : (
            <PrintableMarksheet {...marksheetProps} />
          )}
        </>
      )}
    </div>
  );
}
