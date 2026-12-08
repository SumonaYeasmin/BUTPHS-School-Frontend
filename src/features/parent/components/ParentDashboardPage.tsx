'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  MessageSquare,
  Users,
} from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useGetAuthProfileQuery } from '@/src/features/auth/api/auth.api';
import {
  useGetParentByIdQuery,
  useGetSchoolClassesQuery,
  type ParentChildItem,
} from '@/src/services/academic';
import {
  useGetParentChildAttendanceQuery,
  useGetParentSmsLogsQuery,
} from '@/src/features/attendance/api/attendance.api';
import {
  useGetExamsQuery,
  useGetStudentTranscriptQuery,
} from '@/src/features/examinations/api/examinations.api';
import { useAppSelector } from '@/src/store/hooks';
import {
  EmptyState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { Card } from '@/src/components/ui/primitives';
import {
  formatDateLong,
  formatNumber,
} from '@/src/lib/formatters';
import {
  ExamStatus,
  ExamType,
  ResultPublicationStatus,
  ResultStatus,
} from '@/src/types/enums';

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
    <Card className="p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-2.5 bg-muted/30">
      <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-muted-foreground">
        <Users className="w-4 h-4 text-primary shrink-0" />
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
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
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

export function ParentDashboardPage() {
  const auth = useAppSelector((s) => s.auth);
  const { data: meData, isLoading: loadingMe } = useGetAuthProfileQuery();
  const { data: allClasses = [] } = useGetSchoolClassesQuery();

  const parentId = meData?.parent?.id || auth.user?.parentId || '';

  const {
    data: parentDetail,
    isLoading: loadingParent,
  } = useGetParentByIdQuery(parentId, { skip: !parentId });

  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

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

  const enrollmentId = activeChild?.enrollmentId ?? '';
  const classId = activeChild?.classId ?? '';

  const { data: attendanceData } = useGetParentChildAttendanceQuery(
    { studentEnrollmentId: enrollmentId },
    { skip: !enrollmentId }
  );

  const { data: smsData } = useGetParentSmsLogsQuery(
    { page: 1, limit: 3 },
    { skip: !parentId }
  );

  const { data: examsData } = useGetExamsQuery(
    { classId: classId || undefined, limit: 50 },
    { skip: !classId }
  );

  const childExams = useMemo(
    () =>
      (examsData?.items ?? [])
        .filter(
          (e) =>
            !e.isDeleted &&
            e.classId === classId &&
            e.examType !== ExamType.CONSOLIDATED
        )
        .sort((a, b) => {
          const rank = (s: ExamStatus) =>
            s === ExamStatus.ONGOING
              ? 0
              : s === ExamStatus.UPCOMING
                ? 1
                : s === ExamStatus.COMPLETED
                  ? 2
                  : 3;
          return rank(a.status) - rank(b.status);
        }),
    [examsData, classId]
  );

  const latestPublishedExam = useMemo(
    () =>
      childExams.find((e) => e.resultStatus === ResultPublicationStatus.PUBLISHED) ??
      null,
    [childExams]
  );

  const { data: latestTranscript } = useGetStudentTranscriptQuery(
    {
      enrollmentId,
      examId: latestPublishedExam?.id ?? '',
    },
    { skip: !enrollmentId || !latestPublishedExam?.id }
  );

  if (loadingMe || (Boolean(parentId) && loadingParent)) {
    return <LoadingSkeleton rows={6} />;
  }

  if (!parentId || !parentDetail) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={'অভিভাবক ড্যাশবোর্ড'}
          description={'সন্তানের পড়াশোনা, উপস্থিতি ও পরীক্ষার সার্বিক চিত্র এক নজরে দেখুন'}
        />
        <EmptyState
          title={'অভিভাবক প্রোফাইল যুক্ত নেই'}
          description={'আপনার অ্যাকাউন্টের সাথে এখনো কোনো অভিভাবক প্রোফাইল লিংক করা হয়নি।'}
        />
      </div>
    );
  }

  if (!activeChild) {
    return (
      <div className="space-y-5">
        <PageHeader
          title={`স্বাগতম, ${parentDetail.nameBn || parentDetail.name}`}
          description={'উপস্থিতি, পরীক্ষা, ফলাফল ও নোটিফিকেশনের সার্বিক বিবরণ'}
        />
        <EmptyState
          title={'কোনো সন্তান সংযুক্ত নেই'}
          description={'আপনার অভিভাবক প্রোফাইলের সাথে এখনো কোনো শিক্ষার্থীর তথ্য যুক্ত করা হয়নি।'}
        />
      </div>
    );
  }

  const attSummary = attendanceData?.summary ?? {
    totalDays: 0,
    present: 0,
    late: 0,
    absent: 0,
    leave: 0,
    percentage: 0,
  };
  const mySms = smsData?.items ?? [];
  const latestResult = latestTranscript?.resultSummary;
  const isIncompleteResult = latestResult?.resultStatus === ResultStatus.INCOMPLETE;
  const latestGpa = latestResult?.gpa;

  const attendanceChartData = [
    { name: 'উপস্থিত', value: attSummary.present, color: '#10b981' },
    { name: 'অনুপস্থিত', value: attSummary.absent, color: '#ef4444' },
    ...(attSummary.late > 0
      ? [{ name: 'বিলম্ব', value: attSummary.late, color: '#f59e0b' }]
      : []),
    ...(attSummary.leave > 0
      ? [{ name: 'ছুটি', value: attSummary.leave, color: '#64748b' }]
      : []),
  ];
  const hasAttendanceData = attSummary.totalDays > 0;
  const activePieSlices = attendanceChartData.filter((d) => d.value > 0);

  return (
    <div className="space-y-5">
      {/* Compact Welcome Header */}
      <PageHeader
        title={`স্বাগতম, ${parentDetail.nameBn || parentDetail.name}`}
        description={'উপস্থিতি, পরীক্ষা, ফলাফল ও নোটিফিকেশনের সার্বিক বিবরণ'}
      />

      {/* Multi-Child Switcher (only shown if parent has multiple children) */}
      <ChildSwitcherBar
        childrenList={children}
        selectedStudentId={activeChild.studentId}
        classNameMap={classNameMap}
        onChange={setSelectedStudentId}
      />

      {/* Balanced 4 KPI Cards (2x2 Mobile, 4-Col Desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Link href="/parent/attendance" className="block group">
          <Card className="p-4 sm:p-5 h-full flex flex-col justify-between gap-2 transition-colors group-hover:border-primary/40">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 flex-1 text-sm leading-snug font-semibold text-muted-foreground">
                {'উপস্থিতির হার'}
              </span>
              <span className="p-1.5 rounded-lg bg-success/10 text-success shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight text-success">
                {formatNumber(attSummary.percentage, 'bn')}%
              </p>
            </div>
          </Card>
        </Link>

        <Link href="/parent/results" className="block group">
          <Card className="p-4 sm:p-5 h-full flex flex-col justify-between gap-2 transition-colors group-hover:border-primary/40">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 flex-1 text-sm leading-snug font-semibold text-muted-foreground">
                {'সর্বশেষ জিপিএ'}
              </span>
              <span className="p-1.5 rounded-lg bg-primary/10 text-primary shrink-0">
                <Award className="w-4 h-4" />
              </span>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight text-primary">
                {isIncompleteResult
                  ? '—'
                  : latestGpa != null
                    ? formatNumber(latestGpa, 'bn', 2)
                    : '—'}
              </p>
            </div>
          </Card>
        </Link>

        <Link href="/parent/examinations" className="block group">
          <Card className="p-4 sm:p-5 h-full flex flex-col justify-between gap-2 transition-colors group-hover:border-primary/40">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 flex-1 text-sm leading-snug font-semibold text-muted-foreground">
                {'মোট পরীক্ষা'}
              </span>
              <span className="p-1.5 rounded-lg bg-info/10 text-info shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {formatNumber(childExams.length, 'bn')}
              </p>
            </div>
          </Card>
        </Link>

        <Link href="/parent/sms-history" className="block group">
          <Card className="p-4 sm:p-5 h-full flex flex-col justify-between gap-2 transition-colors group-hover:border-primary/40">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 flex-1 text-sm leading-snug font-semibold text-muted-foreground">
                {'হাজিরা SMS'}
              </span>
              <span className="p-1.5 rounded-lg bg-warning/10 text-warning shrink-0">
                <MessageSquare className="w-4 h-4" />
              </span>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {formatNumber(smsData?.total ?? mySms.length, 'bn')}
              </p>
            </div>
          </Card>
        </Link>
      </div>

      {/* Bottom 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Attendance Pie Chart Card */}
        <Card className="p-4 sm:p-5 flex min-w-0 flex-col justify-between">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
            <div className="min-w-0">
              <h2 className="min-w-0 text-sm leading-snug font-bold text-foreground">
                {'উপস্থিতি ও অনুপস্থিতির অনুপাত'}
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5 tabular-nums">
                {`মোট কার্যদিবস: ${formatNumber(attSummary.totalDays, 'bn')} দিন`}
              </p>
            </div>
            <Link
              href="/parent/attendance"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline shrink-0"
            >
              <span>{'বিস্তারিত'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!hasAttendanceData ? (
            <div className="py-8">
              <EmptyState title={'এখনো কোনো হাজিরার তথ্য রেকর্ড করা হয়নি'} />
            </div>
          ) : (
            <div className="flex flex-col xl:flex-row items-center justify-center gap-5 xl:gap-7 py-5 my-auto min-w-0">
              <div className="relative w-full max-w-44 aspect-square shrink-0 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activePieSlices}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={activePieSlices.length > 1 ? 3 : 0}
                      startAngle={90}
                      endAngle={-270}
                      stroke="none"
                    >
                      {activePieSlices.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown, name: unknown) => [
                        `${formatNumber(Number(val ?? 0), 'bn')} দিন`,
                        String(name ?? ''),
                      ]}
                      contentStyle={{
                        backgroundColor: 'var(--card)',
                        borderColor: 'var(--border)',
                        borderRadius: '0.5rem',
                        fontSize: '0.75rem',
                        color: 'var(--foreground)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none leading-tight">
                  <span className="text-2xl font-bold text-foreground tracking-tight tabular-nums">
                    {formatNumber(attSummary.percentage, 'bn')}%
                  </span>
                  <span className="text-sm text-muted-foreground font-medium mt-0.5">
                    {'উপস্থিতি'}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 w-full min-w-0 xl:w-auto xl:min-w-[165px]">
                {attendanceChartData.map((item) => {
                  const pct = Math.round(
                    (item.value / (attSummary.totalDays || 1)) * 100
                  );
                  return (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-4 text-base"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-medium text-foreground">
                          {item.name}
                        </span>
                      </div>
                      <span className="font-semibold text-foreground tabular-nums">
                        {formatNumber(item.value, 'bn')} দিন ({formatNumber(pct, 'bn')}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Recent SMS Card */}
        <Card className="p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
            <h2 className="min-w-0 text-sm leading-snug font-bold text-foreground">
              {'সাম্প্রতিক SMS বার্তা'}
            </h2>
            <Link
              href="/parent/sms-history"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline shrink-0"
            >
              <span>{'সব SMS দেখুন'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {mySms.length === 0 ? (
            <div className="py-4">
              <EmptyState title={'কোনো SMS বার্তা পাওয়া যায়নি'} />
            </div>
          ) : (
            <div className="space-y-3 pt-3">
              {mySms.map((sms) => (
                <div
                  key={sms.id}
                  className="p-3 rounded-lg border border-border/70 bg-muted/20 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {formatDateLong(sms.sentAt ?? sms.createdAt, 'bn')}
                    </span>
                    <StatusBadge enumName="SmsStatus" value={sms.status} className="text-sm" />
                  </div>
                  <p className="text-base text-foreground leading-relaxed">
                    {sms.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
