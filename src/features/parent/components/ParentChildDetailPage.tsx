'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Copy, Phone } from 'lucide-react';
import { useParams } from '@/src/lib/navigation';
import { useGetStudentByIdQuery } from '@/src/features/students/api/students.api';
import {
  EmptyState,
  LoadingSkeleton,
} from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { Button, Card } from '@/src/components/ui/primitives';
import { formatDateShort, formatNumber } from '@/src/lib/formatters';
import { getEnumMeta } from '@/src/lib/constants/enums';
import type { Student } from '@/src/types/entities';
import {
  BLOOD_LABEL,
  studentInitials,
} from '@/src/features/students/components/admin/studentShared';

interface StudentDetailWithRelations extends Student {
  enrollments?: Array<{
    id: string;
    roll: number;
    status: string;
    schoolClass?: { id: string; name: string; nameBn?: string | null };
    section?: { id: string; name: string };
    group?: { id: string; name: string; nameBn?: string | null } | null;
    academicYear?: { id: string; name: string };
  }>;
  parents?: Array<{
    id: string;
    relationship: string;
    isPrimary: boolean;
    isEmergencyContact?: boolean;
    isSmsReceiver?: boolean;
    parent: {
      id: string;
      name: string;
      nameBn?: string | null;
      phone?: string | null;
      occupation?: string | null;
    };
  }>;
}

export function ParentChildDetailPage() {
  const { id } = useParams();
  const studentId = typeof id === 'string' ? id : Array.isArray(id) ? id[0] ?? '' : '';
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const {
    data: rawStudent,
    isLoading,
    isError,
  } = useGetStudentByIdQuery(studentId, {
    skip: !studentId,
  });
  const student = rawStudent as StudentDetailWithRelations | undefined;

  const copyText = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
      setCopiedText(text);
      setTimeout(() => setCopiedText((prev) => (prev === text ? null : prev)), 1500);
    }
  };

  if (isLoading) return <LoadingSkeleton rows={6} />;

  if (isError) {
    return (
      <EmptyState
        title={'শিক্ষার্থীর তথ্য লোড করা যায়নি'}
        description={'সার্ভার থেকে শিক্ষার্থীর বিস্তারিত আনতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'}
        action={
          <Link href="/parent/children">
            <Button variant="primary" size="sm">
              {'আমার সন্তানে ফিরুন'}
            </Button>
          </Link>
        }
      />
    );
  }

  if (!student) {
    return (
      <EmptyState
        title={'শিক্ষার্থীর তথ্য পাওয়া যায়নি'}
        description={'অনুগ্রহ করে আমার সন্তান তালিকা থেকে আবার নির্বাচন করুন।'}
        action={
          <Link href="/parent/children">
            <Button variant="primary" size="sm">
              {'সকল সন্তান'}
            </Button>
          </Link>
        }
      />
    );
  }

  const activeEnrollment =
    student.enrollments?.find((e) => e.status === 'ACTIVE') ?? student.enrollments?.[0];
  const className =
    activeEnrollment?.schoolClass?.nameBn || activeEnrollment?.schoolClass?.name || '—';
  const sectionName = activeEnrollment?.section?.name;

  const bloodLabel = student.bloodGroup
    ? BLOOD_LABEL[student.bloodGroup] ?? student.bloodGroup
    : null;
  const religionLabel = student.religion
    ? getEnumMeta('Religion', student.religion).bn
    : '—';
  const guardians = student.parents ?? [];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/parent/children"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{'আমার সন্তান তালিকায় ফিরুন'}</span>
        </Link>
      </div>

      {/* Hero Profile Header Card */}
      <Card className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 sm:gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {student.photo ? (
              <img
                src={student.photo}
                alt={student.nameBn || student.nameEn}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-border shrink-0"
              />
            ) : (
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-primary/10 text-primary font-extrabold text-lg sm:text-xl flex items-center justify-center shrink-0">
                {studentInitials(student.nameEn)}
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                <h1 className="text-[17px] sm:text-2xl font-bold text-foreground truncate min-w-0">
                  {student.nameBn || student.nameEn}
                </h1>
                <StatusBadge
                  enumName="StudentStatus"
                  value={student.status}
                  className="border-0 bg-transparent px-0 py-0 gap-1 shrink-0"
                />
              </div>

              {student.nameEn && (
                <p className="text-xs sm:text-sm font-medium text-muted-foreground uppercase tracking-wide truncate">
                  {student.nameEn}
                </p>
              )}

              {student.studentId && (
                <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground pt-0.5 tabular-nums">
                  <span>{'আইডি:'}</span>
                  <span className="font-mono font-semibold text-foreground">
                    {student.studentId}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(student.studentId)}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={'আইডি কপি করুন'}
                  >
                    {copiedText === student.studentId ? (
                      <Check className="w-3.5 h-3.5 text-success" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border/70 sm:border-t-0 sm:pt-0 sm:justify-end sm:shrink-0 tabular-nums">
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 text-xs sm:text-sm font-semibold">
              {`${className}${sectionName ? ` (${sectionName})` : ''}`}
            </span>
            {activeEnrollment?.roll != null && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-muted/60 text-foreground border border-border/70 text-xs sm:text-sm font-medium">
                {`রোল ${formatNumber(activeEnrollment.roll, 'bn')}`}
              </span>
            )}
            {bloodLabel && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-muted/60 text-foreground border border-border/70 text-xs sm:text-sm font-medium">
                {`রক্তের গ্রুপ: ${bloodLabel}`}
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Two-Column Dossier: Personal/Registration + Guardians */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        <Card className="lg:col-span-7 xl:col-span-8">
          <div className="p-4 sm:p-6 space-y-3.5 sm:space-y-5">
            <h2 className="text-lg font-bold text-foreground">
              {'ব্যক্তিগত ও নিবন্ধন তথ্য'}
            </h2>

            <dl className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.15fr)_minmax(185px,0.85fr)] xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] gap-x-3 sm:gap-x-5 xl:gap-x-6 gap-y-3.5 sm:gap-y-5">
              <div>
                <dt className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                  {'জন্ম তারিখ'}
                </dt>
                <dd className="mt-0.5 sm:mt-1 text-sm font-medium text-foreground tabular-nums">
                  {student.dateOfBirth ? formatDateShort(student.dateOfBirth, 'bn') : '—'}
                </dd>
              </div>

              <div>
                <dt className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                  {'জন্ম নিবন্ধন নম্বর (BRN)'}
                </dt>
                <dd className="mt-0.5 sm:mt-1 flex items-center gap-1.5 font-mono text-sm font-medium text-foreground">
                  <span className="break-all">{student.birthCertificateNo || '—'}</span>
                  {student.birthCertificateNo && (
                    <button
                      type="button"
                      onClick={() => copyText(student.birthCertificateNo!)}
                      className="text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                      aria-label={'কপি করুন'}
                    >
                      {copiedText === student.birthCertificateNo ? (
                        <Check className="w-3.5 h-3.5 text-success" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </dd>
              </div>

              <div>
                <dt className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                  {'বোর্ড রোল নম্বর'}
                </dt>
                <dd className="mt-0.5 sm:mt-1 flex items-center gap-1.5 font-mono text-sm font-medium text-foreground">
                  <span className="break-all">{student.boardRoll || '—'}</span>
                  {student.boardRoll && (
                    <button
                      type="button"
                      onClick={() => copyText(student.boardRoll!)}
                      className="text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                      aria-label={'কপি করুন'}
                    >
                      {copiedText === student.boardRoll ? (
                        <Check className="w-3.5 h-3.5 text-success" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </dd>
              </div>

              <div>
                <dt className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                  {'বোর্ড রেজিস্ট্রেশন নম্বর'}
                </dt>
                <dd className="mt-0.5 sm:mt-1 flex items-center gap-1.5 font-mono text-sm font-medium text-foreground">
                  <span className="break-all">{student.boardRegistrationNo || '—'}</span>
                  {student.boardRegistrationNo && (
                    <button
                      type="button"
                      onClick={() => copyText(student.boardRegistrationNo!)}
                      className="text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                      aria-label={'কপি করুন'}
                    >
                      {copiedText === student.boardRegistrationNo ? (
                        <Check className="w-3.5 h-3.5 text-success" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </dd>
              </div>

              <div>
                <dt className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                  {'পূর্বের শিক্ষা প্রতিষ্ঠান ও GPA'}
                </dt>
                <dd className="mt-0.5 sm:mt-1 break-words text-sm font-medium text-foreground">
                  {[
                    student.previousSchoolName || null,
                    student.previousGpa != null
                      ? `GPA ${formatNumber(student.previousGpa, 'bn')}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </dd>
              </div>

              <div>
                <dt className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                  {'ধর্ম'}
                </dt>
                <dd className="mt-0.5 sm:mt-1 text-sm font-medium text-foreground">
                  {religionLabel}
                </dd>
              </div>

              <div className="col-span-2">
                <dt className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                  {'বর্তমান ঠিকানা'}
                </dt>
                <dd className="mt-0.5 sm:mt-1 text-sm font-medium text-foreground leading-relaxed">
                  {student.presentAddress || '—'}
                </dd>
              </div>

              <div className="col-span-2">
                <dt className="text-[15px] sm:text-base font-semibold text-muted-foreground">
                  {'স্থায়ী ঠিকানা'}
                </dt>
                <dd className="mt-0.5 sm:mt-1 text-sm font-medium text-foreground leading-relaxed">
                  {student.permanentAddress || student.presentAddress || '—'}
                </dd>
              </div>
            </dl>
          </div>
        </Card>

        {/* Right Column: Guardians & Contact */}
        <Card className="lg:col-span-5 xl:col-span-4 p-4 sm:p-6 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-foreground min-w-0">
              {'অভিভাবক ও যোগাযোগ'}
            </h2>
            <span className="text-sm font-medium text-muted-foreground tabular-nums whitespace-nowrap shrink-0">
              {formatNumber(guardians.length, 'bn')} {'জন'}
            </span>
          </div>

          {guardians.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {'কোনো অভিভাবক সংযুক্ত করা হয়নি।'}
            </p>
          ) : (
            <div className="divide-y divide-border">
              {guardians.map((link) => {
                const parent = link.parent;
                if (!parent) return null;
                const cleanPhone =
                  parent.phone && !parent.phone.startsWith('unused-') ? parent.phone : null;
                const relMeta = getEnumMeta('RelationshipType', link.relationship);

                return (
                  <div key={link.id} className="py-3 sm:py-4 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-base text-foreground truncate">
                          {parent.nameBn || parent.name}
                        </p>
                        {parent.nameBn && parent.name && parent.name !== parent.nameBn && (
                          <p className="text-sm text-muted-foreground truncate">
                            {parent.name}
                          </p>
                        )}
                      </div>
                      <span className="text-sm font-medium text-muted-foreground shrink-0">
                        {relMeta.bn}
                      </span>
                    </div>

                    {cleanPhone && (
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <a
                          href={`tel:${cleanPhone}`}
                          className="inline-flex items-center gap-1.5 font-mono font-medium text-primary hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{cleanPhone}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => copyText(cleanPhone)}
                          className="text-muted-foreground hover:text-foreground cursor-pointer"
                          aria-label={'নম্বর কপি করুন'}
                        >
                          {copiedText === cleanPhone ? (
                            <Check className="w-3.5 h-3.5 text-success" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}

                    {(link.isPrimary ||
                      link.isEmergencyContact ||
                      link.isSmsReceiver ||
                      parent.occupation) && (
                      <p className="text-sm text-muted-foreground">
                        {[
                          link.isPrimary ? 'প্রধান অভিভাবক' : null,
                          link.isEmergencyContact ? 'জরুরি যোগাযোগ' : null,
                          link.isSmsReceiver ? 'SMS প্রাপক' : null,
                          parent.occupation || null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
