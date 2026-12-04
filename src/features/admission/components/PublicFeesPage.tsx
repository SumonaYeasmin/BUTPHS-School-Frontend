'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Banknote,
  CalendarClock,
  CreditCard,
  FileSpreadsheet,
  Layers,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import {
  useGetPublicWebsiteFeesQuery,
  type PublicFeeFrequency,
  type PublicFeeStructureItem,
} from '@/src/features/content/api/content.api';
import { formatBdt, formatNumber } from '@/src/lib/formatters';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { Button, Card, Select } from '@/src/components/ui/primitives';

const FREQUENCY_LABELS: Record<PublicFeeFrequency, string> = {
  MONTHLY: 'মাসিক',
  ONE_TIME: 'এককালীন',
  ANNUAL: 'বার্ষিক',
  PER_EXAM: 'প্রতি পরীক্ষা',
};

const FREQUENCY_BADGE_CLASSES: Record<PublicFeeFrequency, string> = {
  MONTHLY: 'bg-primary/10 text-primary border-primary/20',
  ONE_TIME: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  ANNUAL: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  PER_EXAM: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
};

const FREQUENCY_ORDER: Record<PublicFeeFrequency, number> = {
  MONTHLY: 1,
  ONE_TIME: 2,
  ANNUAL: 3,
  PER_EXAM: 4,
};

function classDisplayName(cls?: { name: string; nameBn?: string | null } | null): string {
  if (!cls) return 'সকল শ্রেণি';
  return cls.nameBn?.trim() || cls.name;
}

export function PublicFeesPage() {
  const [selectedYearId, setSelectedYearId] = useState<string>('');
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');

  const { data, isLoading, isError, refetch } = useGetPublicWebsiteFeesQuery(
    selectedYearId ? { academicYearId: selectedYearId } : undefined
  );

  const activeYear = data?.activeAcademicYear;
  const classes = data?.classes ?? [];
  const feeStructures = data?.feeStructures ?? [];
  const admissionFee = data?.admissionFeeInfo;

  // Class-specific vs school-wide fee items
  const classFeeStructures = useMemo(
    () => feeStructures.filter((s) => s.classId !== null),
    [feeStructures]
  );
  const generalFeeStructures = useMemo(
    () => feeStructures.filter((s) => s.classId === null),
    [feeStructures]
  );

  // Unique fee heads used in class matrix, sorted sensibly
  const matrixHeads = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; code: string; frequency: PublicFeeFrequency }
    >();
    for (const s of classFeeStructures) {
      if (!map.has(s.feeHeadId)) {
        map.set(s.feeHeadId, {
          id: s.feeHead.id,
          name: s.feeHead.name,
          code: s.feeHead.code,
          frequency: s.feeHead.frequency,
        });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => FREQUENCY_ORDER[a.frequency] - FREQUENCY_ORDER[b.frequency]
    );
  }, [classFeeStructures]);

  // Matrix lookup: classId -> feeHeadId -> PublicFeeStructureItem[]
  const matrixLookup = useMemo(() => {
    const byClass = new Map<string, Map<string, PublicFeeStructureItem[]>>();
    for (const s of classFeeStructures) {
      if (!s.classId) continue;
      if (!byClass.has(s.classId)) byClass.set(s.classId, new Map());
      const headMap = byClass.get(s.classId)!;
      const list = headMap.get(s.feeHeadId) ?? [];
      list.push(s);
      headMap.set(s.feeHeadId, list);
    }
    return byClass;
  }, [classFeeStructures]);

  const visibleClasses = useMemo(() => {
    const withFees = classes.filter((c) => matrixLookup.has(c.id));
    const base = withFees.length > 0 ? withFees : classes;
    if (selectedClassId === 'ALL') return base;
    return base.filter((c) => c.id === selectedClassId);
  }, [classes, matrixLookup, selectedClassId]);

  const tuitionRange = useMemo(() => {
    const amounts = feeStructures
      .filter((s) => s.feeHead.frequency === 'MONTHLY' && s.amount > 0)
      .map((s) => s.amount);
    if (amounts.length === 0) return null;
    const min = Math.min(...amounts);
    const max = Math.max(...amounts);
    return min === max
      ? formatBdt(min, 'bn')
      : `${formatBdt(min, 'bn')} – ${formatBdt(max, 'bn')}`;
  }, [feeStructures]);

  const commonDueDay = useMemo(() => {
    const found = feeStructures.find(
      (s) => s.feeHead.frequency === 'MONTHLY' && s.dueDay && s.dueDay > 0
    );
    return found?.dueDay ?? null;
  }, [feeStructures]);

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <ErrorState
          message="বেতন ও ফি কাঠামোর তথ্য লোড করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।"
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-8 font-bn">
      <PageHeader
        title="বেতন ও ফি কাঠামো"
        description={
          [
            data.schoolProfile?.name,
            activeYear ? `শিক্ষাবর্ষ ${activeYear.name}` : null,
            'বিদ্যালয়ের নির্ধারিত শ্রেণিভিত্তিক মাসিক বেতন, ভর্তি ও অন্যান্য ফি',
          ]
            .filter(Boolean)
            .join(' · ')
        }
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            {data.academicYears.length > 1 && (
              <Select
                value={selectedYearId || activeYear?.id || ''}
                onChange={(e) => {
                  setSelectedYearId(e.target.value);
                  setSelectedClassId('ALL');
                }}
                aria-label="শিক্ষাবর্ষ নির্বাচন করুন"
                className="w-40"
              >
                {data.academicYears.map((yr) => (
                  <option key={yr.id} value={yr.id}>
                    {`শিক্ষাবর্ষ ${yr.name}`}
                  </option>
                ))}
              </Select>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              {'প্রিন্ট করুন'}
            </Button>
            <Link href="/admission/apply">
              <Button variant="primary" size="sm" className="whitespace-nowrap">
                {'অনলাইন আবেদন'}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <Card className="p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{'মাসিক বেতন (৬ষ্ঠ–১০ম)'}</p>
            <p className="text-lg font-bold text-foreground mt-0.5">
              {tuitionRange ?? 'নির্ধারিত হয়নি'}
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{'সক্রিয় ফি খাত ও আইটেম'}</p>
            <p className="text-lg font-bold text-foreground mt-0.5">
              {`${formatNumber(data.feeHeads.length, 'bn')}টি খাত · ${formatNumber(feeStructures.length, 'bn')}টি তালিকা`}
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{'ভর্তি আবেদন ফরম ফি'}</p>
            <p className="text-lg font-bold text-foreground mt-0.5">
              {admissionFee?.applicationFee
                ? formatBdt(admissionFee.applicationFee, 'bn')
                : 'অফিস থেকে নির্ধারিত'}
            </p>
          </div>
        </Card>

        <Card className="p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{'মাসিক বেতন পরিশোধের সময়'}</p>
            <p className="text-lg font-bold text-foreground mt-0.5">
              {commonDueDay
                ? `প্রতি মাসের ${formatNumber(commonDueDay, 'bn')} তারিখের মধ্যে`
                : 'প্রতি মাসের ১০ তারিখের মধ্যে'}
            </p>
          </div>
        </Card>
      </div>

      {/* Class Filter Chips */}
      {classes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => setSelectedClassId('ALL')}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
              selectedClassId === 'ALL'
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card text-foreground border-border hover:bg-surface-muted'
            }`}
          >
            {'সকল শ্রেণি'}
          </button>
          {classes.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => setSelectedClassId(cls.id)}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                selectedClassId === cls.id
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card text-foreground border-border hover:bg-surface-muted'
              }`}
            >
              {classDisplayName(cls)}
            </button>
          ))}
        </div>
      )}

      {feeStructures.length === 0 ? (
        <EmptyState
          title="বর্তমানে কোনো ফি কাঠামো প্রকাশিত হয়নি"
          description="বিদ্যালয়ের হিসাব ও প্রশাসন বিভাগ কর্তৃক শ্রেণিভিত্তিক ফি কাঠামো নির্ধারণ করা হলে তা এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।"
        />
      ) : (
        <>
          {/* Class-wise Matrix Table */}
          {matrixHeads.length > 0 && visibleClasses.length > 0 && (
            <Card className="overflow-hidden">
              <div className="px-5 py-4 border-b border-border bg-surface-muted/40 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    {'শ্রেণিভিত্তিক বেতন ও ফি তালিকা'}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {'ডাটাবেজে নির্ধারিত সক্রিয় ফি কাঠামো অনুযায়ী সকল শ্রেণির হার'}
                  </p>
                </div>
                {activeYear && (
                  <span className="text-sm font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                    {`শিক্ষাবর্ষ ${activeYear.name}`}
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted/30">
                      <th className="py-3.5 px-4 text-sm font-bold text-foreground whitespace-nowrap">
                        {'শ্রেণি'}
                      </th>
                      {matrixHeads.map((head) => (
                        <th
                          key={head.id}
                          className="py-3.5 px-4 text-sm font-bold text-foreground whitespace-nowrap"
                        >
                          <div>{head.name}</div>
                          <div className="text-sm font-normal text-muted-foreground">
                            {FREQUENCY_LABELS[head.frequency]}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border tabular-nums">
                    {visibleClasses.map((cls) => {
                      const headMap = matrixLookup.get(cls.id);
                      return (
                        <tr key={cls.id} className="even:bg-surface-muted/15 hover:bg-surface-muted/30 transition-colors">
                          <td className="py-3.5 px-4 text-base font-bold text-foreground whitespace-nowrap">
                            {classDisplayName(cls)}
                          </td>
                          {matrixHeads.map((head) => {
                            const entries = headMap?.get(head.id) ?? [];
                            return (
                              <td
                                key={head.id}
                                className="py-3.5 px-4 text-base text-foreground whitespace-nowrap"
                              >
                                {entries.length === 0 ? (
                                  <span className="text-muted-foreground">{'—'}</span>
                                ) : (
                                  <div className="space-y-1">
                                    {entries.map((entry) => (
                                      <div key={entry.id}>
                                        <span className="font-semibold">
                                          {formatBdt(entry.amount, 'bn')}
                                        </span>
                                        {entry.exam?.name && (
                                          <span className="block text-sm text-muted-foreground">
                                            {entry.exam.name}
                                          </span>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Bottom 2 concise cards: General/Service Fees + Payment Policies */}
          <div
            className={`grid grid-cols-1 gap-6 ${
              generalFeeStructures.length > 0 ? 'lg:grid-cols-2' : ''
            }`}
          >
            {generalFeeStructures.length > 0 && (
              <Card className="p-5 sm:p-6 space-y-4 tabular-nums">
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h3 className="text-lg font-bold text-foreground">
                      {'সাধারণ ও সেবা সংক্রান্ত ফি'}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {'সকল শ্রেণির জন্য প্রযোজ্য সনদ, ফরম ও অন্যান্য নির্ধারিত চার্জ'}
                    </p>
                  </div>
                </div>
                <div className="divide-y divide-border">
                  {generalFeeStructures.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-foreground">
                            {item.feeHead.name}
                          </span>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium border ${
                              FREQUENCY_BADGE_CLASSES[item.feeHead.frequency]
                            }`}
                          >
                            {FREQUENCY_LABELS[item.feeHead.frequency]}
                          </span>
                        </div>
                        {item.feeHead.description && (
                          <p className="text-sm text-muted-foreground">
                            {item.feeHead.description}
                          </p>
                        )}
                      </div>
                      <span className="text-base font-bold text-primary shrink-0">
                        {formatBdt(item.amount, 'bn')}
                      </span>
                    </div>
                  ))}
                  {admissionFee?.applicationFee && (
                    <div className="py-3 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-foreground">
                            {'ভর্তি আবেদন ফরম ফি'}
                          </span>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium border bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25">
                            {'এককালীন'}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {admissionFee.academicSession
                            ? `শিক্ষাবর্ষ ${admissionFee.academicSession}-এর অনলাইন/অফলাইন ভর্তি ফরম`
                            : 'নতুন ভর্তি আবেদনের জন্য নির্ধারিত ফরম ফি'}
                        </p>
                      </div>
                      <span className="text-base font-bold text-primary shrink-0">
                        {formatBdt(admissionFee.applicationFee, 'bn')}
                      </span>
                    </div>
                  )}
                </div>
              </Card>
            )}

            <Card className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-primary border-b border-border pb-3">
                <CreditCard className="w-5 h-5 shrink-0" />
                <h3 className="text-lg font-bold text-foreground">
                  {'বেতন পরিশোধের নিয়মাবলি, মওকুফ ও হেল্পলাইন'}
                </h3>
              </div>
              <ul className="space-y-3 text-sm sm:text-base text-foreground/90 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-1" />
                  <span>
                    {'বিদ্যালয়ের নির্ধারিত হিসাব শাখা (ক্যাশ কাউন্টার) অথবা অনুমোদিত বিকাশ, নগদ, রকেট ও ব্যাংক মাধ্যমে বেতন পরিশোধ করা যায় এবং প্রতিটি লেনদেনের বিপরীতে অফিসিয়াল মানি রসিদ প্রদান করা হয়।'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-1" />
                  <span>
                    {'সরকারি নীতিমালা অনুযায়ী আর্থিকভাবে অসচ্ছল, মেধাবী ও বৃত্তিপ্রাপ্ত শিক্ষার্থীদের জন্য প্রধান শিক্ষকের অনুমোদনক্রমে বেতন মওকুফ বা বিশেষ ছাড়ের সুবিধা রয়েছে।'}
                  </span>
                </li>
                {admissionFee?.helplinePhone && (
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-1" />
                    <span>
                      {`ভর্তি ও ফি সংক্রান্ত যেকোনো তথ্যের জন্য অফিস হেল্পলাইন: ${admissionFee.helplinePhone}`}
                    </span>
                  </li>
                )}
              </ul>
              <div className="pt-2 flex flex-wrap gap-2 no-print">
                <Link href="/others/admission-form">
                  <Button variant="outline" size="sm">
                    {'ভর্তি ফরম (প্রিন্ট)'}
                  </Button>
                </Link>
                <Link href="/admission/status">
                  <Button variant="ghost" size="sm">
                    {'আবেদনের অবস্থা যাচাই'}
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
