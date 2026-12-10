'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from '@/src/lib/navigation';
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
} from 'lucide-react';
import {
  useGetPublicTeacherDetailQuery,
  useGetPublicWebsiteLayoutQuery,
  useGetPublicWebsiteTeachersQuery,
} from '@/src/store/api';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '@/src/components/shared/Feedback';
import { Button } from '@/src/components/ui/primitives';
import { formatDateLong } from '@/src/lib/formatters';
import { StaffType } from '@/src/types/enums';
import { StaffPortrait } from './PublicTeachersListPage';
import { compareStaffByRank } from '@/src/lib/staff-order';

export function PublicTeacherDetailPage({
  mode = 'teachers',
}: {
  mode?: 'teachers' | 'staff';
} = {}) {
  const isStaffMode = mode === 'staff';
  const { id } = useParams();
  const teacherId = typeof id === 'string' ? id : '';
  const {
    data: teacher,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetPublicTeacherDetailQuery(teacherId, { skip: !teacherId });
  const {
    data: teacherList,
    isError: listError,
    refetch: refetchList,
  } = useGetPublicWebsiteTeachersQuery(isStaffMode ? 'STAFF' : 'TEACHER');
  const {
    data: layout,
    isError: layoutError,
    refetch: refetchLayout,
  } = useGetPublicWebsiteLayoutQuery();

  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;

  const errorStatus = (error as { status?: number } | undefined)?.status;
  if (isError && errorStatus !== 404) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-12">
        <ErrorState
          message={'শিক্ষকের বিস্তারিত তথ্য লোড করতে সমস্যা হয়েছে।'}
          onRetry={refetch}
        />
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          title={isStaffMode ? 'কর্মকর্তা বা কর্মচারীর তথ্য পাওয়া যায়নি' : 'শিক্ষকের তথ্য পাওয়া যায়নি'}
          action={
            <Link href={isStaffMode ? '/about/staff' : '/about/teachers'}>
              <Button variant="outline">{'তালিকায় ফিরুন'}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const dept = teacher.department;
  const assignments = teacher.teacherAssignments ?? [];
  const schoolName = layout?.schoolProfile?.name ?? '';
  const email = teacher.email?.trim();
  const classDuties = teacher.sectionClassTeachers ?? [];
  const otherTeachers = (teacherList?.teachers ?? [])
    .filter((s) => {
      if (s.id === teacher.id) return false;
      return isStaffMode
        ? s.staffType === StaffType.OFFICER || s.staffType === StaffType.EMPLOYEE
        : s.staffType === StaffType.TEACHER;
    })
    .sort(compareStaffByRank)
    .slice(0, 4);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={isStaffMode ? '/about/staff' : '/about/teachers'}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isStaffMode ? 'কর্মকর্তা ও কর্মচারী তালিকায় ফিরুন' : 'শিক্ষকমণ্ডলীর তালিকায় ফিরুন'}</span>
        </Link>
        {layoutError ? (
          <button
            type="button"
            onClick={() => refetchLayout()}
            className="text-xs text-destructive hover:underline cursor-pointer"
          >
            {'প্রতিষ্ঠানের নাম লোড হয়নি · পুনরায় চেষ্টা'}
          </button>
        ) : (
          <span className="text-sm text-muted-foreground tabular-nums">
            {schoolName}
          </span>
        )}
      </div>

      {/* Editorial Portrait Profile Card */}
      <section className="bg-surface border border-border rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 bg-surface-muted min-h-[300px] sm:min-h-[340px]">
            <StaffPortrait photo={teacher.photo} name={teacher.name} />
          </div>

          <div className="md:col-span-8 p-6 sm:p-8 flex flex-col gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>{schoolName}</span>
              </div>

              <div className="space-y-1">
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                  {teacher.name}
                </h1>
                <p className="text-base font-medium text-primary">
                  {teacher.designation}
                </p>
              </div>

              <dl className="grid grid-cols-1 gap-4 border-t border-border pt-4 text-sm sm:grid-cols-2">
                {dept && (
                  <div>
                    <dt className="text-muted-foreground">বিভাগ</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">{dept.name}</dd>
                  </div>
                )}
                {teacher.qualification && (
                  <div>
                    <dt className="text-muted-foreground">শিক্ষাগত যোগ্যতা</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">{teacher.qualification}</dd>
                  </div>
                )}
                {teacher.joiningDate && (
                  <div>
                    <dt className="text-muted-foreground">যোগদানের তারিখ</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-foreground">
                      {formatDateLong(teacher.joiningDate, 'bn')}
                    </dd>
                  </div>
                )}
                {!isStaffMode && (
                  <div className="min-w-0">
                    <dt className="text-muted-foreground">ইমেইল</dt>
                    <dd className="mt-0.5 break-all font-semibold text-foreground">
                      {email ? (
                        <a href={`mailto:${email}`} className="hover:text-primary hover:underline">{email}</a>
                      ) : '-'}
                    </dd>
                  </div>
                )}
                {!isStaffMode && typeof teacher.isMpo === 'boolean' && (
                  <div>
                    <dt className="text-muted-foreground">এমপিও অবস্থা</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">{teacher.isMpo ? 'এমপিওভুক্ত' : 'নন-এমপিও'}</dd>
                  </div>
                )}
                {!isStaffMode && teacher.isMpo && teacher.mpoIndexNo && (
                  <div>
                    <dt className="text-muted-foreground">এমপিও ইনডেক্স নম্বর</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-foreground">{teacher.mpoIndexNo}</dd>
                  </div>
                )}
                {classDuties.length > 0 && (
                  <div>
                    <dt className="text-muted-foreground">শ্রেণি শিক্ষকের দায়িত্ব</dt>
                    {classDuties.map(({ id, section }) => (
                      <dd key={id} className="mt-0.5 font-semibold text-foreground">
                        {section.schoolClass.nameBn || section.schoolClass.name} · শাখা {section.name}
                      </dd>
                    ))}
                  </div>
                )}
                {assignments.length > 0 && (
                  <div>
                    <dt className="text-muted-foreground">চলতি শিক্ষাবর্ষের পাঠদান</dt>
                    {assignments.map(({ id, classSubject, section }) => (
                      <dd key={id} className="mt-0.5 font-semibold text-foreground">
                        {[
                          classSubject?.subject?.nameBn || classSubject?.subject?.name,
                          classSubject?.schoolClass?.nameBn || classSubject?.schoolClass?.name,
                          section?.name && `শাখা ${section.name}`,
                        ].filter(Boolean).join(' · ')}
                      </dd>
                    ))}
                  </div>
                )}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Other Faculty Members Strip */}
      {listError ? (
        <ErrorState
          message={'অন্যান্য শিক্ষকের তালিকা লোড করতে সমস্যা হয়েছে।'}
          onRetry={refetchList}
        />
      ) : otherTeachers.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground">
              {isStaffMode ? 'অন্যান্য কর্মকর্তা ও কর্মচারী' : 'অন্যান্য শিক্ষকমণ্ডলী'}
            </h2>
            <Link
              href={isStaffMode ? '/about/staff' : '/about/teachers'}
              className="text-sm font-semibold text-primary hover:underline"
            >
              {isStaffMode ? 'সকল তালিকা দেখুন' : 'সকল শিক্ষক দেখুন'}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {otherTeachers.map((other) => (
              <Link
                key={other.id}
                href={isStaffMode ? `/about/staff/${other.id}` : `/about/teachers/${other.id}`}
                className="group flex items-center gap-3 p-3 rounded-xl bg-surface border border-border hover:border-primary/45 transition-colors"
              >
                <div className="w-12 h-14 rounded-lg overflow-hidden border border-border shrink-0">
                  <StaffPortrait photo={other.photo} name={other.name} compact />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                    {other.name}
                  </p>
                  <p className="text-sm text-muted-foreground truncate mt-0.5">
                    {other.designation}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

