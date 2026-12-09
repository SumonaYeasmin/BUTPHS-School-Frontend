'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Printer } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { Button, Card } from '@/src/components/ui/primitives';
import { formatNumber, toBnDigits } from '@/src/lib/formatters';
import { triggerPrint } from '@/src/lib/utils/cn';
import {
  useGetPublicWebsiteAcademicsQuery,
  useGetPublicWebsiteHomeQuery,
} from '@/src/store/api';

interface CountBreakdown {
  total: number;
  male: number;
  female: number;
}

interface StudentStatsPayload {
  totalStudents: number;
  maleCount: number;
  femaleCount: number;
  byClass: Record<string, CountBreakdown>;
  bySection: Record<string, CountBreakdown>;
  byGroup: Record<string, number>;
}

interface ClassRowData {
  id: string;
  nameBn: string;
  sections: Array<{ id: string; name: string; studentCount: number }>;
  studentCount: number;
}

function resolveStudentStats(
  academicsDb: unknown,
  fallbackTotalStudents: number
): { stats: StudentStatsPayload; hasBreakdown: boolean } {
  const db = academicsDb as
    | {
        studentStats?: StudentStatsPayload;
        students?: Array<{ id: string; status?: string; gender?: string }>;
        enrollments?: Array<{
          studentId: string;
          academicYearId?: string;
          classId: string;
          sectionId: string;
          groupId?: string | null;
          status?: string;
        }>;
        currentAcademicYear?: { id: string } | null;
      }
    | undefined;

  if (db?.studentStats) {
    return {
      stats: {
        ...db.studentStats,
        totalStudents: db.studentStats.totalStudents ?? fallbackTotalStudents,
      },
      hasBreakdown: typeof db.studentStats.byClass === 'object' && db.studentStats.byClass !== null,
    };
  }

  // Fallback computation when running in mock dataset mode with raw arrays
  if (db?.students?.length && db?.enrollments?.length) {
    const activeStudents = db.students.filter((s) => s.status === 'ACTIVE');
    const studentById = new Map(activeStudents.map((s) => [s.id, s]));
    const yearId = db.currentAcademicYear?.id;
    const yearEnrollments = db.enrollments.filter(
      (e) =>
        e.status === 'ACTIVE' &&
        studentById.has(e.studentId) &&
        (!yearId || e.academicYearId === yearId)
    );
    const effective =
      yearEnrollments.length > 0
        ? yearEnrollments
        : db.enrollments.filter((e) => e.status === 'ACTIVE' && studentById.has(e.studentId));

    const byClass: Record<string, CountBreakdown> = {};
    const bySection: Record<string, CountBreakdown> = {};
    const byGroup: Record<string, number> = {};

    for (const enr of effective) {
      const gender = studentById.get(enr.studentId)?.gender;
      const isMale = gender === 'MALE';
      const isFemale = gender === 'FEMALE';

      if (!byClass[enr.classId]) byClass[enr.classId] = { total: 0, male: 0, female: 0 };
      byClass[enr.classId].total += 1;
      if (isMale) byClass[enr.classId].male += 1;
      if (isFemale) byClass[enr.classId].female += 1;

      if (!bySection[enr.sectionId]) bySection[enr.sectionId] = { total: 0, male: 0, female: 0 };
      bySection[enr.sectionId].total += 1;
      if (isMale) bySection[enr.sectionId].male += 1;
      if (isFemale) bySection[enr.sectionId].female += 1;

      if (enr.groupId) byGroup[enr.groupId] = (byGroup[enr.groupId] ?? 0) + 1;
    }

    return {
      stats: {
        totalStudents: activeStudents.length || fallbackTotalStudents,
        maleCount: activeStudents.filter((s) => s.gender === 'MALE').length,
        femaleCount: activeStudents.filter((s) => s.gender === 'FEMALE').length,
        byClass,
        bySection,
        byGroup,
      },
      hasBreakdown: effective.length > 0,
    };
  }

  return {
    stats: {
      totalStudents: fallbackTotalStudents,
      maleCount: 0,
      femaleCount: 0,
      byClass: {},
      bySection: {},
      byGroup: {},
    },
    hasBreakdown: false,
  };
}

function formatSectionLabel(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'শাখা';
  return trimmed.includes('শাখা') ? trimmed : `${trimmed} শাখা`;
}
function getAcademicYearLabel(academicsDb: unknown): string {
  const db = academicsDb as
    | { currentAcademicYear?: { name?: string } | null; academicYears?: Array<{ name?: string; isActive?: boolean }> }
    | undefined;
  const raw =
    db?.currentAcademicYear?.name ??
    db?.academicYears?.find((y) => y.isActive)?.name ??
    null;
  return raw ? toBnDigits(raw) : null;
}

/**
 * Clean public student overview page (`/academics/students`) focused strictly on
 * class, section, and stream-wise student counts.
 */
export function PublicStudentsPage() {
  const {
    data: acadDb,
    isLoading: acadLoading,
    isError: acadError,
    refetch: refetchAcad,
  } = useGetPublicWebsiteAcademicsQuery();
  const { data: homeData } = useGetPublicWebsiteHomeQuery();

  const yearLabel = useMemo(() => getAcademicYearLabel(acadDb), [acadDb]);

  const { stats, hasBreakdown } = useMemo(
    () => resolveStudentStats(acadDb, homeData?.stats?.totalStudents ?? 0),
    [acadDb, homeData?.stats?.totalStudents]
  );

  const classes = useMemo(
    () =>
      [...(acadDb?.classes ?? [])]
        .filter((cls) => cls.isActive !== false && cls.numericValue >= 6 && cls.numericValue <= 10)
        .sort((a, b) => (a.numericValue ?? 0) - (b.numericValue ?? 0)),
    [acadDb?.classes]
  );

  const activeSections = useMemo(
    () => (acadDb?.sections ?? []).filter((sec) => sec.isActive !== false),
    [acadDb?.sections]
  );

  const classRows = useMemo<ClassRowData[]>(() => {
    if (!acadDb) return [];
    return classes.map((cls) => {
      const fromFlat = activeSections.filter((s) => s.classId === cls.id);
      const fromNested = (cls.sections ?? []).filter((s) => s.isActive !== false);
      const merged = fromFlat.length > 0 ? fromFlat : fromNested;
      const clsSections = merged.map((s) => ({
        id: s.id,
        name: s.name,
        studentCount: stats.bySection[s.id]?.total ?? 0,
      }));

      return {
        id: cls.id,
        nameBn: cls.nameBn || cls.name,
        sections: clsSections,
        studentCount: stats.byClass[cls.id]?.total ?? 0,
      };
    });
  }, [acadDb, activeSections, classes, stats.byClass, stats.bySection]);

  const streams = useMemo(() => {
    if (!acadDb) return [];
    return (acadDb.academicGroups ?? [])
      .filter((grp) => grp.isActive !== false)
      .map((grp) => ({
        id: grp.id,
        title: grp.nameBn || grp.name,
        studentCount: stats.byGroup[grp.id] ?? 0,
      }));
  }, [acadDb, stats.byGroup]);

  if (acadLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (acadError || !acadDb) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <ErrorState onRetry={refetchAcad} />
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm no-print">
        <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'হোম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <Link href="/academics" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'একাডেমিক'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <span className="text-foreground font-bold">{'শিক্ষার্থী তথ্য'}</span>
      </nav>

      {/* Clean Minimal Header */}
      <PageHeader
        title={'শিক্ষার্থী তথ্য'}
        description={yearLabel ? `শিক্ষাবর্ষ ${yearLabel}-এর ৬ষ্ঠ–১০ম শ্রেণির শিক্ষার্থী পরিসংখ্যান।` : 'চলতি শিক্ষাবর্ষের পরিসংখ্যান এখনো পাওয়া যায়নি।'}
        actions={
          <Button variant="outline" size="sm" onClick={triggerPrint} className="no-print">
            <Printer className="w-4 h-4" />
            {'প্রিন্ট'}
          </Button>
        }
      />

      {/* Main Clean Cards Grid: Class, Active Sections, Section-wise Student Count */}
      <section aria-label="শ্রেণি ও শাখাভিত্তিক শিক্ষার্থীর সংখ্যা" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-foreground">
              {'শ্রেণি ও শাখাভিত্তিক শিক্ষার্থী সংখ্যা'}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {yearLabel && `শিক্ষাবর্ষ ${yearLabel}-এ সক্রিয় ভর্তি রেকর্ড অনুযায়ী শিক্ষার্থীর সংখ্যা।`}
            </p>
          </div>
          <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-semibold tabular-nums self-start sm:self-auto">
            {`মোট ভর্তিকৃত (৬ষ্ঠ–১০ম): ${formatNumber(stats.totalStudents, 'bn')} জন`}
          </span>
        </div>

        {classRows.length === 0 ? (
          <EmptyState title={'কোনো শ্রেণির তথ্য পাওয়া যায়নি'} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {classRows.map((row) => (
              <Card
                key={row.id}
                className="p-5 rounded-2xl border border-border bg-surface flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-foreground">
                    {row.nameBn}
                  </h3>
                  {hasBreakdown ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-xs sm:text-sm font-bold tabular-nums">
                      {`মোট ${formatNumber(row.studentCount, 'bn')} জন`}
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-muted border border-border text-xs font-medium text-muted-foreground tabular-nums">
                      {`${formatNumber(row.sections.length, 'bn')}টি শাখা`}
                    </span>
                  )}
                </div>

                {row.sections.length > 0 ? (
                  <div className="space-y-2">
                    {row.sections.map((sec) => (
                      <div
                        key={sec.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-surface-muted/45 border border-border/70 px-3.5 py-2.5 text-sm"
                      >
                        <span className="font-medium text-foreground">
                          {formatSectionLabel(sec.name)}
                        </span>
                        <span
                          className={
                            hasBreakdown
                              ? 'font-bold text-primary tabular-nums'
                              : 'text-xs font-medium text-muted-foreground'
                          }
                        >
                          {hasBreakdown
                            ? `${formatNumber(sec.studentCount, 'bn')} জন`
                            : 'আপডেট অপেক্ষমাণ'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-surface-muted/45 border border-border/70 px-3.5 py-2.5 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{'শিক্ষার্থী'}</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {hasBreakdown
                        ? `${formatNumber(row.studentCount, 'bn')} জন`
                        : 'আপডেট অপেক্ষমাণ'}
                    </span>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Secondary Streams: Student Counts Only */}
      {streams.length > 0 && (
        <section aria-label="মাধ্যমিক স্তরের বিভাগভিত্তিক শিক্ষার্থী" className="space-y-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-foreground">
              {'মাধ্যমিক স্তরের বিভাগভিত্তিক শিক্ষার্থী (৯ম ও ১০ম শ্রেণি)'}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {'নবম ও দশম শ্রেণিতে প্রতিটি বিভাগে অধ্যয়নরত শিক্ষার্থীর সংখ্যা।'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {streams.map((stream) => (
              <Card
                key={stream.id}
                className="p-5 sm:p-6 rounded-2xl border border-border bg-surface flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    {'৯ম – ১০ম শ্রেণি'}
                  </p>
                  <h3 className="text-lg font-bold text-foreground">
                    {stream.title}
                  </h3>
                </div>
                <div className="text-right shrink-0">
                  {hasBreakdown ? (
                    <>
                      <p className="text-2xl font-bold text-primary tabular-nums">
                        {formatNumber(stream.studentCount, 'bn')}
                      </p>
                      <p className="text-xs font-medium text-muted-foreground">
                        {'জন শিক্ষার্থী'}
                      </p>
                    </>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-muted text-xs font-medium text-muted-foreground">
                      {'আপডেট অপেক্ষমাণ'}
                    </span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
