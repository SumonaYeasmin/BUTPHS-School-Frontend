'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useGetAuthProfileQuery } from '@/src/features/auth/api/auth.api';
import {
  useGetParentByIdQuery,
  useGetSchoolClassesQuery,
} from '@/src/services/academic';
import { useAppSelector } from '@/src/store/hooks';
import {
  EmptyState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { Button, Card } from '@/src/components/ui/primitives';
import { formatNumber, formatYear } from '@/src/lib/formatters';
import { ENUM_LABELS } from '@/src/lib/constants/enums';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ParentChildrenPage() {
  const auth = useAppSelector((s) => s.auth);
  const { data: meData, isLoading: loadingMe } = useGetAuthProfileQuery();

  const parentId = meData?.parent?.id || auth.user?.parentId || '';

  const {
    data: parentDetail,
    isLoading: loadingParent,
    isError: errorParent,
  } = useGetParentByIdQuery(parentId, { skip: !parentId });

  const { data: allClasses = [] } = useGetSchoolClassesQuery();

  const classNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cls of allClasses) {
      map.set(cls.name, cls.nameBn || cls.name);
    }
    return map;
  }, [allClasses]);

  if (loadingMe || (Boolean(parentId) && loadingParent)) {
    return <LoadingSkeleton />;
  }

  if (errorParent) {
    return (
      <EmptyState
        title={'সন্তানদের তথ্য লোড করা যায়নি'}
        description={'সার্ভার থেকে তথ্য আনতে সমস্যা হয়েছে। অনুগ্রহ করে পেজটি রিফ্রেশ করুন।'}
      />
    );
  }

  const children = parentDetail?.children ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={'আমার সন্তানসমূহ'}
        description={
          parentDetail
            ? `${parentDetail.nameBn || parentDetail.name} · আপনার অধীনে অধ্যয়নরত সন্তানদের একাডেমিক প্রোফাইল`
            : 'অধ্যয়নরত সন্তানদের একাডেমিক প্রোফাইল'
        }
      />

      {!parentId ? (
        <EmptyState
          title={'অভিভাবক প্রোফাইল যুক্ত নেই'}
          description={'আপনার অ্যাকাউন্টের সাথে এখনো কোনো অভিভাবক প্রোফাইল লিংক করা হয়নি। অনুগ্রহ করে বিদ্যালয় অফিসে যোগাযোগ করুন।'}
        />
      ) : children.length === 0 ? (
        <EmptyState
          title={'কোনো সন্তান লিংক করা নেই'}
          description={'আপনার অভিভাবক প্রোফাইলের সাথে এখনো কোনো শিক্ষার্থীর তথ্য যুক্ত করা হয়নি।'}
        />
      ) : (
        <div
          className={
            children.length === 1
              ? 'max-w-xl'
              : 'grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6'
          }
        >
          {children.map((child) => {
            const displayName = child.studentNameBn || child.studentNameEn || child.studentName;
            const classDisplay = child.currentClass
              ? classNameMap.get(child.currentClass) ?? child.currentClass
              : 'ভর্তি তথ্য নেই';
            const genderLabel =
              (ENUM_LABELS.Gender as Record<string, { bn: string }> | undefined)?.[
                child.gender
              ]?.bn ?? child.gender;

            return (
              <Card
                key={child.mappingId}
                className="overflow-hidden border border-border/90 shadow-xs hover:shadow-md hover:border-primary/40 transition-all flex flex-col justify-between"
              >
                <div className="h-1.5 w-full bg-gradient-to-r from-primary via-primary/80 to-secondary" />

                <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
                  {/* Identity Header */}
                  <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                    {child.photo ? (
                      <img
                        src={child.photo}
                        alt={displayName}
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-border shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-primary/10 text-primary font-extrabold text-lg sm:text-xl flex items-center justify-center border border-primary/15 shrink-0">
                        {getInitials(child.studentNameEn || displayName)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-lg sm:text-xl font-bold text-foreground truncate">
                        {displayName}
                      </h3>
                      {child.studentNameEn && (
                        <p className="text-xs sm:text-sm font-medium text-muted-foreground uppercase tracking-wide truncate">
                          {child.studentNameEn}
                        </p>
                      )}
                      {child.groupName && (
                        <div className="pt-0.5">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-surface-muted text-foreground/85 border border-border/70 text-xs font-medium">
                            {child.groupName}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Core Academic Summary Grid */}
                  <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] sm:grid-cols-2 gap-x-4 gap-y-3.5 bg-surface-muted/40 border border-border/70 p-4 rounded-xl tabular-nums">
                    <div>
                      <p className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                        {'শ্রেণি ও শাখা'}
                      </p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">
                        {classDisplay}
                        {child.currentSection ? ` (${child.currentSection} শাখা)` : ''}
                      </p>
                    </div>
                    <div>
                      <p className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                        {'রোল নম্বর'}
                      </p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">
                        {child.currentRoll != null ? formatNumber(child.currentRoll, 'bn') : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                        {'শিক্ষাবর্ষ'}
                      </p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">
                        {formatYear(child.academicYear, 'bn')}
                      </p>
                    </div>
                    <div>
                      <p className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                        {'লিঙ্গ'}
                      </p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">
                        {genderLabel || '—'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-4 sm:px-6 py-3.5 bg-surface-muted/30 border-t border-border flex items-center justify-end">
                  <Link href={`/parent/children/${child.studentId}`} className="w-full sm:w-auto">
                    <Button variant="primary" size="sm" className="w-full sm:w-auto">
                      <BookOpen className="w-4 h-4" />
                      <span>{'বিস্তারিত দেখুন'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
