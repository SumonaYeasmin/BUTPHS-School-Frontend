'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ClipboardCheck, DoorOpen, FileSpreadsheet } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGetAuthProfileQuery } from '@/src/features/auth/api/auth.api';
import {
  useGetClassTeachersQuery,
  useGetCurrentAcademicYearQuery,
  useGetMyTeacherAssignmentsQuery,
  useGetSchoolClassesQuery,
  useGetTeacherWeeklyRoutineQuery,
} from '@/src/services/academic';
import { useGetEnrollmentsQuery } from '@/src/features/students/api/students.api';
import { useGetPortalNoticesQuery } from '@/src/features/notices/api/notices.api';
import { useAppSelector } from '@/src/store/hooks';
import {
  EmptyState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
} from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { Button, Card } from '@/src/components/ui/primitives';
import { formatDateShort, formatNumber } from '@/src/lib/formatters';
import { ENUM_LABELS } from '@/src/lib/constants/enums';
import { EnrollmentStatus, WeekDay } from '@/src/types/enums';
import { useSchoolSchedule } from '@/src/features/institution/hooks/useSchoolSchedule';

const REALTIME_QUERY_OPTIONS = {
  refetchOnMountOrArgChange: true,
  pollingInterval: 30_000,
} as const;

function getTodayWeekDay(): WeekDay {
  const map: WeekDay[] = [
    WeekDay.SUNDAY,
    WeekDay.MONDAY,
    WeekDay.TUESDAY,
    WeekDay.WEDNESDAY,
    WeekDay.THURSDAY,
    WeekDay.FRIDAY,
    WeekDay.SATURDAY,
  ];
  return map[new Date().getDay()] ?? WeekDay.SUNDAY;
}

export function TeacherDashboardPage() {
  const auth = useAppSelector((s) => s.auth);
  const { data: meData, isLoading: loadingMe } = useGetAuthProfileQuery(
    undefined,
    { refetchOnMountOrArgChange: true }
  );
  const { data: currentAcademicYear, isLoading: loadingYear } =
    useGetCurrentAcademicYearQuery(undefined, { refetchOnMountOrArgChange: true });
  const {
    data: myAssignments = [],
    isLoading: loadingAssignments,
    isError: errorAssignments,
  } = useGetMyTeacherAssignmentsQuery(undefined, REALTIME_QUERY_OPTIONS);
  const { data: allClasses = [], isLoading: loadingClasses } =
    useGetSchoolClassesQuery();
  const { data: classTeachers = [], isLoading: loadingClassTeachers } =
    useGetClassTeachersQuery(
      currentAcademicYear?.id ? { academicYearId: currentAcademicYear.id } : undefined,
      { skip: loadingYear, ...REALTIME_QUERY_OPTIONS }
    );
  const { data: enrollmentsList = [], isLoading: loadingEnrollments } =
    useGetEnrollmentsQuery(
      currentAcademicYear?.id ? { academicYearId: currentAcademicYear.id } : undefined,
      { skip: loadingYear, ...REALTIME_QUERY_OPTIONS }
    );
  const { data: noticesData } = useGetPortalNoticesQuery(
    { page: 1, limit: 5 },
    REALTIME_QUERY_OPTIONS
  );

  const staffId = meData?.staff?.id || auth.user?.staffId || myAssignments[0]?.staffId || '';

  const { data: routineData, isLoading: loadingRoutine } =
    useGetTeacherWeeklyRoutineQuery(
      { staffId, academicYearId: currentAcademicYear?.id },
      { skip: !staffId || loadingYear, ...REALTIME_QUERY_OPTIONS }
    );

  const todayDay = getTodayWeekDay();
  // Working days come from the admin-managed school schedule (/admin/academic/school-schedule).
  const { schoolDays } = useSchoolSchedule();
  const chartDays = useMemo(() => {
    // Keep any legacy slot that sits on a day which is now a weekly holiday visible.
    const extra = (routineData?.weeklySchedule ?? [])
      .filter((d) => !schoolDays.includes(d.day as WeekDay) && (d.classes?.length ?? 0) > 0)
      .map((d) => d.day as WeekDay);
    return [...schoolDays, ...extra];
  }, [schoolDays, routineData?.weeklySchedule]);

  const classMap = useMemo(() => {
    const map = new Map<string, (typeof allClasses)[number]>();
    for (const c of allClasses) map.set(c.id, c);
    return map;
  }, [allClasses]);

  const activeAssignments = useMemo(
    () =>
      myAssignments.filter(
        (a) =>
          a.isActive &&
          (!currentAcademicYear?.id || a.academicYearId === currentAcademicYear.id)
      ),
    [myAssignments, currentAcademicYear?.id]
  );

  const myClassTeacherLinks = useMemo(
    () =>
      classTeachers.filter(
        (ct) =>
          ct.staffId === staffId &&
          (!currentAcademicYear?.id || ct.academicYearId === currentAcademicYear.id)
      ),
    [classTeachers, staffId, currentAcademicYear?.id]
  );

  const mySectionIds = useMemo(() => {
    const ids = new Set<string>();
    for (const a of activeAssignments) if (a.sectionId) ids.add(a.sectionId);
    for (const ct of myClassTeacherLinks) if (ct.sectionId) ids.add(ct.sectionId);
    return Array.from(ids);
  }, [activeAssignments, myClassTeacherLinks]);

  const myClassIds = useMemo(() => {
    const ids = new Set<string>();
    for (const a of activeAssignments) if (a.classId) ids.add(a.classId);
    for (const ct of myClassTeacherLinks) {
      if (ct.section?.classId) ids.add(ct.section.classId);
    }
    return Array.from(ids);
  }, [activeAssignments, myClassTeacherLinks]);

  const activeEnrollments = useMemo(
    () =>
      enrollmentsList.filter(
        (e) =>
          e.status === EnrollmentStatus.ACTIVE &&
          (!currentAcademicYear?.id || e.academicYearId === currentAcademicYear.id)
      ),
    [enrollmentsList, currentAcademicYear?.id]
  );

  const enrollmentCountBySection = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of activeEnrollments) {
      map.set(e.sectionId, (map.get(e.sectionId) ?? 0) + 1);
    }
    return map;
  }, [activeEnrollments]);

  const weeklySchedule = routineData?.weeklySchedule ?? [];

  const totalWeeklyPeriods = useMemo(
    () =>
      chartDays.reduce((sum, day) => {
        const entry = weeklySchedule.find((d) => d.day === day);
        return sum + (entry?.classes?.length ?? 0);
      }, 0),
    [weeklySchedule, chartDays]
  );

  const todayRoutines = useMemo(() => {
    const entry = weeklySchedule.find((d) => d.day === todayDay);
    return [...(entry?.classes ?? [])].sort((a, b) => a.periodNumber - b.periodNumber);
  }, [weeklySchedule, todayDay]);

  const weeklyChartData = useMemo(() => {
    return chartDays.map((day) => {
      const entry = weeklySchedule.find((d) => d.day === day);
      return {
        day: ENUM_LABELS.WeekDay?.[day]?.bn ?? day,
        classes: entry?.classes?.length ?? 0,
      };
    });
  }, [weeklySchedule, chartDays]);

  const uniqueSubjectCount = useMemo(
    () =>
      new Set(
        activeAssignments
          .map((a) => a.classSubject?.subject?.id || a.classSubjectId)
          .filter(Boolean)
      ).size,
    [activeAssignments]
  );

  const notices = noticesData?.items ?? [];

  if (
    loadingMe ||
    loadingYear ||
    loadingAssignments ||
    loadingClasses ||
    loadingClassTeachers ||
    loadingEnrollments ||
    (Boolean(staffId) && loadingRoutine)
  ) {
    return <LoadingSkeleton rows={6} />;
  }

  if (errorAssignments) {
    return (
      <EmptyState
        title={'ড্যাশবোর্ডের তথ্য লোড করা যায়নি'}
        description={'সার্ভার থেকে আপনার দায়িত্বের তথ্য আনতে সমস্যা হয়েছে। অনুগ্রহ করে পেজটি রিফ্রেশ করুন।'}
      />
    );
  }

  // Same source as /teacher/profile: the Staff record (admin edits it at /admin/staff/[id]).
  const teacherName =
    meData?.staff?.name || meData?.name || auth.user?.name || routineData?.teacher?.name || 'শিক্ষক';
  const teacherDesignation =
    meData?.staff?.designation || routineData?.teacher?.designation || 'শিক্ষক';
  const teacherEmployeeId =
    meData?.staff?.employeeId || routineData?.teacher?.employeeId || '—';

  const todayLabelBn = ENUM_LABELS.WeekDay?.[todayDay]?.bn ?? todayDay;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`স্বাগতম, ${teacherName}`}
        description={`${teacherDesignation} · কর্মচারী আইডি: ${teacherEmployeeId}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/teacher/attendance">
              <Button variant="primary" size="sm">
                <ClipboardCheck className="w-4 h-4" />
                {'হাজিরা নিন'}
              </Button>
            </Link>
            <Link href="/teacher/marks-entry">
              <Button variant="outline" size="sm">
                <FileSpreadsheet className="w-4 h-4" />
                {'নম্বর এন্ট্রি'}
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={'নির্ধারিত শ্রেণি'}
          value={formatNumber(myClassIds.length, 'bn')}
          meta={
            mySectionIds.length > 0
              ? `শাখা: ${formatNumber(mySectionIds.length, 'bn')}টি`
              : 'এখনো কোনো শ্রেণি নির্ধারিত নয়'
          }
          accent="primary"
        />
        <StatCard
          label={'নির্ধারিত বিষয়'}
          value={formatNumber(uniqueSubjectCount, 'bn')}
        />
        <StatCard
          label={`আজকের ক্লাস (${todayLabelBn})`}
          value={formatNumber(todayRoutines.length, 'bn')}
          accent="success"
        />
        <StatCard
          label={'সাপ্তাহিক পিরিয়ড'}
          value={formatNumber(totalWeeklyPeriods, 'bn')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">
                {`আজকের ক্লাস রুটিন (${todayLabelBn})`}
              </h2>
              <p className="text-sm text-muted-foreground">
                {'আপনার নির্ধারিত পিরিয়ডসমূহ'}
              </p>
            </div>
            <Link href="/teacher/routines" className="text-sm font-medium text-primary hover:underline">
              {'পূর্ণ রুটিন দেখুন'}
            </Link>
          </div>
          {todayRoutines.length === 0 ? (
            <EmptyState
              title={'আজ কোনো পিরিয়ড নির্ধারিত নেই'}
              description={'সাপ্তাহিক পূর্ণাঙ্গ রুটিন দেখতে ডান পাশের "পূর্ণ রুটিন দেখুন" লিংকে ক্লিক করুন।'}
            />
          ) : (
            <div className="divide-y divide-border">
              {todayRoutines.map((r) => {
                const clsMeta = classMap.get(r.class.id);
                const className = clsMeta?.nameBn || r.class.name;
                return (
                  <div key={r.routineId} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-base lg:text-lg font-semibold">
                        {r.subject?.nameBn || r.subject?.name || 'বিষয়'}
                        {r.group ? ` (${r.group.nameBn || r.group.name})` : ''}
                      </p>
                      <div className="text-sm lg:text-base text-muted-foreground flex flex-wrap items-center justify-between gap-2 mt-1">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-medium text-foreground/90">{className}</span>
                          {r.room && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <DoorOpen className="w-3.5 h-3.5" />
                                {r.room}
                              </span>
                            </>
                          )}
                        </div>
                        <span className="font-medium text-foreground/90 shrink-0">
                          {`${r.section.name} শাখা`}
                        </span>
                      </div>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <p className="text-sm lg:text-base font-semibold text-primary">
                        {r.time?.displayTime || `${r.time?.startTime} – ${r.time?.endTime}`}
                      </p>
                      <p className="text-sm lg:text-base text-muted-foreground">
                        {r.periodName || `পিরিয়ড ${formatNumber(r.periodNumber, 'bn')}`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold mb-1">
            {'সাপ্তাহিক ক্লাস বিন্যাস'}
          </h2>
          <p className="text-sm text-muted-foreground mb-4">
            {'বার অনুযায়ী নির্ধারিত ক্লাস সংখ্যা'}
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="classes"
                  fill="#0074D9"
                  radius={[4, 4, 0, 0]}
                  name={'ক্লাস সংখ্যা'}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold">
              {'শ্রেণি শিক্ষক দায়িত্ব'}
            </h2>
            <Link href="/teacher/classes" className="text-sm font-medium text-primary hover:underline">
              {'সকল শ্রেণি'}
            </Link>
          </div>
          {myClassTeacherLinks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {'কোনো শাখার শ্রেণি শিক্ষক হিসেবে নির্ধারিত নন।'}
            </p>
          ) : (
            <div className="space-y-3">
              {myClassTeacherLinks.map((ct) => {
                const secId = ct.section?.id ?? ct.sectionId;
                const clsName =
                  classMap.get(ct.section?.classId ?? '')?.nameBn ||
                  ct.section?.schoolClass?.name ||
                  'শ্রেণি';
                const secName = ct.section?.name ?? '—';
                const studentCount = enrollmentCountBySection.get(secId) ?? 0;
                return (
                  <div
                    key={ct.id}
                    className="p-4 rounded-[var(--radius)] border border-border bg-muted/30 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-base font-semibold">
                        {clsName} — {'শাখা'} {secName}
                      </p>
                      <p className="text-sm text-muted-foreground mt-0.5 tabular-nums">
                        {'শিক্ষার্থী:'} {formatNumber(studentCount, 'bn')} {'জন'}
                      </p>
                    </div>
                    <Link href={`/teacher/classes/${secId}`}>
                      <Button variant="outline" size="sm">
                        {'বিস্তারিত'}
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold">{'সাম্প্রতিক নোটিশ'}</h2>
            <Link href="/teacher/notices" className="text-sm font-medium text-primary hover:underline">
              {'সব নোটিশ'}
            </Link>
          </div>
          {notices.length === 0 ? (
            <EmptyState title={'কোনো নোটিশ পাওয়া যায়নি'} />
          ) : (
            <div className="divide-y divide-border">
              {notices.map((n) => (
                <div key={n.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{n.title}</p>
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {formatDateShort(n.publishedAt ?? n.createdAt, 'bn')}
                    </p>
                  </div>
                  <StatusBadge enumName="NoticeStatus" value={n.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
