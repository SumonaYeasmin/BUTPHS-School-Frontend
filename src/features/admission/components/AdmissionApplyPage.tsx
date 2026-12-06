'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Lock,
  Search,
} from 'lucide-react';
import { useGetPublicAdmissionCatalogQuery } from '@/src/features/admission/api/admission.api';
import { formatBdt, formatDateLong, formatNumber } from '@/src/lib/formatters';
import { ErrorState, LoadingSkeleton, PageHeader } from '@/src/components/shared/Feedback';
import { Button, Card } from '@/src/components/ui/primitives';
import {
  getClassApplyHref,
  getClassCardSummaryBn,
  normalizePublicAdmissionCatalog,
} from './publicAdmissionUtils';

export function AdmissionApplyPage() {
  const { data: catalogData, isLoading, isError, refetch } = useGetPublicAdmissionCatalogQuery();

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto p-6">
        <LoadingSkeleton />
      </div>
    );
  }

  if (isError || !catalogData) {
    return (
      <div className="max-w-[1440px] mx-auto p-6">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const { db, activeClasses, openClassIdSet } = normalizePublicAdmissionCatalog(catalogData);
  const admissionContent = db.admissionContent ?? {};
  const cycleStatus = admissionContent.admissionStatus ?? 'CLOSED';

  if (cycleStatus !== 'OPEN') {
    return (
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6">
        <PageHeader
          title="অনলাইন ভর্তি আবেদন"
          description={[
            admissionContent.schoolNameBn,
            admissionContent.academicSession
              ? `শিক্ষাবর্ষ ${admissionContent.academicSession}`
              : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        />
        <Card className="p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-bold text-foreground">
            {cycleStatus === 'UPCOMING'
              ? 'অনলাইন ভর্তি আবেদন শীঘ্রই শুরু হবে'
              : 'বর্তমান শিক্ষাবর্ষের অনলাইন ভর্তি আবেদন বন্ধ রয়েছে'}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {cycleStatus === 'UPCOMING'
              ? `নির্ধারিত তারিখ (${formatDateLong(admissionContent.startDate ?? '', 'bn')}) থেকে অনলাইন আবেদন গ্রহণ শুরু হবে। ইতোমধ্যে ভর্তি নির্দেশিকা ও প্রয়োজনীয় কাগজপত্রের তালিকা দেখে নিতে পারেন।`
              : 'চলমান শিক্ষাবর্ষের আবেদন গ্রহণের সময়সীমা শেষ হয়েছে। পূর্বে জমাকৃত আবেদনের অবস্থা জানতে স্ট্যাটাস যাচাই পেজ ব্যবহার করুন অথবা বিদ্যালয় অফিসে যোগাযোগ করুন।'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/admission/status">
              <Button variant="primary">
                <Search className="w-4 h-4" />
                {'আবেদনের স্ট্যাটাস যাচাই'}
              </Button>
            </Link>
            <Link href="/admission/guidelines">
              <Button variant="outline">{'ভর্তি নির্দেশিকা'}</Button>
            </Link>
            <Link href="/admission/download-form">
              <Button variant="ghost">
                <Download className="w-4 h-4" />
                {'নমুনা ফরম'}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 sm:space-y-8">
      <PageHeader
        title="অনলাইন ভর্তি আবেদন"
        description={[
          admissionContent.schoolNameBn,
          admissionContent.academicSession
            ? `শিক্ষাবর্ষ ${admissionContent.academicSession}`
            : null,
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admission/status">
              <Button variant="outline" size="sm">
                <Search className="w-4 h-4" />
                {'স্ট্যাটাস যাচাই'}
              </Button>
            </Link>
            <Link href="/admission/download-form">
              <Button variant="ghost" size="sm">
                <FileText className="w-4 h-4" />
                {'নমুনা ফরম'}
              </Button>
            </Link>
          </div>
        }
      />

      {/* Process & Key Schedule Bar */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-primary-foreground">
            <span className="tabular-nums">১.</span>
            <span>শ্রেণি নির্বাচন</span>
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3.5 py-1.5 text-muted-foreground">
            <span className="tabular-nums">২.</span>
            <span>আবেদন ফরম পূরণ</span>
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3.5 py-1.5 text-muted-foreground">
            <span className="tabular-nums">৩.</span>
            <span>তথ্য যাচাই ও চূড়ান্ত জমা</span>
          </span>
        </div>

        {(admissionContent.endDate || admissionContent.applicationFee) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-muted-foreground tabular-nums">
            {admissionContent.endDate && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-destructive shrink-0" aria-hidden="true" />
                <span>শেষ তারিখ:</span>
                <strong className="text-foreground">
                  {formatDateLong(admissionContent.endDate, 'bn')}
                </strong>
              </span>
            )}
            {admissionContent.applicationFee ? (
              <span>
                আবেদন ফি:{' '}
                <strong className="text-foreground">
                  {formatBdt(admissionContent.applicationFee, 'bn')}
                </strong>
              </span>
            ) : null}
          </div>
        )}
      </div>

      {/* Class Selection Grid */}
      <section aria-labelledby="select-class-heading" className="space-y-4">
        <h2 id="select-class-heading" className="text-lg sm:text-xl font-bold text-foreground">
          ভর্তিচ্ছু শ্রেণি নির্বাচন করুন
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {activeClasses.map((cls) => {
            const isOpen = openClassIdSet.has(cls.id);
            const summary = getClassCardSummaryBn(cls.numericValue);
            const href = getClassApplyHref(cls);

            if (!isOpen) {
              return (
                <div
                  key={cls.id}
                  aria-disabled="true"
                  className="rounded-2xl border border-border/70 bg-surface-muted/40 p-5 sm:p-6 flex flex-col justify-between gap-5 opacity-70"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="size-11 sm:size-12 rounded-2xl bg-muted flex items-center justify-center text-lg font-extrabold text-muted-foreground tabular-nums">
                        {formatNumber(cls.numericValue, 'bn')}
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                        <Lock className="w-3 h-3" />
                        {'আবেদন বন্ধ'}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-bold text-foreground">
                        {cls.nameBn || cls.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-0.5">{summary.prevLabel}</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground pt-3 border-t border-border/70">
                    এই শ্রেণিতে বর্তমানে অনলাইন আবেদন গ্রহণ বন্ধ রয়েছে।
                  </p>
                </div>
              );
            }

            return (
              <Link
                key={cls.id}
                href={href}
                className="group rounded-2xl border border-border bg-surface p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="size-11 sm:size-12 rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15 flex items-center justify-center text-lg sm:text-xl font-extrabold tabular-nums transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      {formatNumber(cls.numericValue, 'bn')}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-2.5 py-1 text-xs font-semibold text-secondary ring-1 ring-secondary/20">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {'আবেদন চলছে'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                      {cls.nameBn || cls.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">{summary.prevLabel}</p>
                  </div>

                  <div className="space-y-1.5 pt-1 text-sm text-foreground/85">
                    <p className="flex items-start gap-2">
                      <GraduationCap className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span>{summary.typeLabel}</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <BookOpen className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                      <span>{summary.streamLabel}</span>
                    </p>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-border/80 flex items-center justify-between text-sm font-semibold text-primary">
                  <span>আবেদন ফরম পূরণ করুন</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
