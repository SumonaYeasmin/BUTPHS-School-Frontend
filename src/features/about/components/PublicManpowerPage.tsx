'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
} from '@/src/components/shared/Feedback';
import { StaffPortrait } from './PublicTeachersListPage';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { Button, Card } from '@/src/components/ui/primitives';
import { useGetPublicWebsiteManpowerQuery } from '@/src/features/content/api/content.api';
import { formatDateLong, formatNumber } from '@/src/lib/formatters';
import { cn } from '@/src/lib/utils/cn';

interface NormalizedStructure {
  id: string;
  staffType: string;
  total: number;
  filled: number;
  vacant: number;
}

const STAFF_TYPE_ORDER = ['TEACHER', 'OFFICER', 'EMPLOYEE'] as const;

function normalizeStructure(st: any): NormalizedStructure {
  const total = Number(st.totalPositions ?? st.approvedCount ?? 0);
  const filled = Number(st.filledPositions ?? st.filledCount ?? 0);
  return {
    id: st.id,
    staffType: st.staffType || 'TEACHER',
    total,
    filled,
    vacant: Math.max(0, total - filled),
  };
}

function ManpowerPageFrame({
  breadcrumbLabel,
  title,
  description,
  actions,
  isLoading,
  isError,
  onRetry,
  children,
}: {
  breadcrumbLabel: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  children: React.ReactNode;
}) {
  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <ErrorState onRetry={onRetry} />
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm no-print">
        <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'হোম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <span className="text-foreground font-bold">{breadcrumbLabel}</span>
      </nav>

      <PageHeader title={title} description={description} actions={actions} />

      {children}
    </div>
  );
}

export function PublicManpowerPage() {
  const { data, isLoading, isError, refetch } = useGetPublicWebsiteManpowerQuery();
  const rawStructures: any[] = data?.structures ?? [];

  const structures = useMemo<NormalizedStructure[]>(
    () =>
      rawStructures
        .filter((st) => st.isActive !== false && !st.isDeleted)
        .map(normalizeStructure)
        .sort(
          (a, b) =>
            STAFF_TYPE_ORDER.indexOf(a.staffType as (typeof STAFF_TYPE_ORDER)[number]) -
            STAFF_TYPE_ORDER.indexOf(b.staffType as (typeof STAFF_TYPE_ORDER)[number])
        ),
    [rawStructures]
  );

  const summary = useMemo(
    () =>
      structures.reduce(
        (acc, st) => {
          acc.approved += st.total;
          acc.filled += st.filled;
          acc.vacant += st.vacant;
          return acc;
        },
        {
          approved: 0,
          filled: 0,
          vacant: 0,
        }
      ),
    [structures]
  );

  return (
    <ManpowerPageFrame
      breadcrumbLabel={'জনবল কাঠামো'}
      title={'জনবল কাঠামো'}
      description={'বিদ্যালয়ের শিক্ষক, কর্মকর্তা ও কর্মচারীর অনুমোদিত পদ, কর্মরত জনবল এবং শূন্য পদের তথ্য।'}
      isLoading={isLoading}
      isError={isError || !data}
      onRetry={() => void refetch()}
    >
      {structures.length === 0 ? (
        <EmptyState
          title={'জনবল কাঠামোর তথ্য এখনো প্রকাশিত হয়নি'}
          description={'অ্যাডমিন প্যানেলের জনবল কাঠামো (Staff Structure) মডিউল থেকে পদ যুক্ত করলে এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।'}
        />
      ) : (
        <div className="space-y-8">
          {/* 1. Summary KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label={'মোট অনুমোদিত পদ'}
              value={formatNumber(summary.approved, 'bn')}
              meta={'সরকারি ও প্রাতিষ্ঠানিক অনুমোদিত পদ'}
              accent="primary"
              icon={<Layers className="w-5 h-5" />}
            />
            <StatCard
              label={'বর্তমান কর্মরত জনবল'}
              value={formatNumber(summary.filled, 'bn')}
              accent="success"
              icon={<CheckCircle2 className="w-5 h-5" />}
            />
            <StatCard
              label={'মোট শূন্য পদ'}
              value={formatNumber(summary.vacant, 'bn')}
              meta={summary.vacant > 0 ? 'নিয়োগযোগ্য শূন্য পদ' : 'সকল অনুমোদিত পদ পূর্ণ'}
              accent={summary.vacant > 0 ? 'warning' : 'default'}
              icon={<Briefcase className="w-5 h-5" />}
            />
          </section>

          {/* 2. Summary Table */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">
              {'অনুমোদিত পদ, কর্মরত ও শূন্য পদের বিবরণ'}
            </h2>
            <Card className="p-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-sm font-semibold text-muted-foreground">
                    <th className="py-2.5 pr-3">{'স্টাফের ধরন'}</th>
                    <th className="py-2.5 pr-3 text-center">{'অনুমোদিত পদ'}</th>
                    <th className="py-2.5 pr-3 text-center">{'কর্মরত'}</th>
                    <th className="py-2.5 pr-3 text-center">{'শূন্য পদ'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {structures.map((st) => (
                    <tr key={st.id} className="hover:bg-muted/20">
                      <td className="py-3 pr-3">
                        <StatusBadge enumName="StaffType" value={st.staffType} />
                      </td>
                      <td className="py-3 pr-3 text-center font-medium tabular-nums">
                        {formatNumber(st.total, 'bn')}
                      </td>
                      <td className="py-3 pr-3 text-center font-medium text-success tabular-nums">
                        {formatNumber(st.filled, 'bn')}
                      </td>
                      <td
                        className={cn(
                          'py-3 pr-3 text-center font-medium tabular-nums',
                          st.vacant > 0 ? 'text-warning' : 'text-muted-foreground'
                        )}
                      >
                        {formatNumber(st.vacant, 'bn')}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-border font-bold bg-surface-muted/30">
                    <td className="py-3 pr-3 text-foreground">{'সর্বমোট'}</td>
                    <td className="py-3 pr-3 text-center tabular-nums">
                      {formatNumber(summary.approved, 'bn')}
                    </td>
                    <td className="py-3 pr-3 text-center text-success tabular-nums">
                      {formatNumber(summary.filled, 'bn')}
                    </td>
                    <td className="py-3 pr-3 text-center text-warning tabular-nums">
                      {formatNumber(summary.vacant, 'bn')}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </Card>
          </section>
        </div>
      )}
    </ManpowerPageFrame>
  );
}

export function PublicExTeachersPage() {
  const { data, isLoading, isError, refetch } = useGetPublicWebsiteManpowerQuery('EX_TEACHER');
  const exTeachers: any[] = data?.exTeachers ?? [];

  return (
    <ManpowerPageFrame
      breadcrumbLabel={'প্রাক্তন শিক্ষকবৃন্দ'}
      title={'প্রাক্তন শিক্ষকবৃন্দ'}
      description={'বিদ্যালয়ের শিক্ষা ও ঐতিহ্য নির্মাণে অবদান রাখা শ্রদ্ধেয় অবসরপ্রাপ্ত ও প্রাক্তন শিক্ষকমণ্ডলীর তালিকা।'}
      isLoading={isLoading}
      isError={isError || !data}
      onRetry={() => void refetch()}
      actions={
        <div className="flex flex-wrap items-center gap-2 no-print">
          <Link href="/about/teachers">
            <Button variant="outline" size="sm">
              {'বর্তমান শিক্ষকমণ্ডলী'}
            </Button>
          </Link>
          <Link href="/about/manpower">
            <Button variant="outline" size="sm">
              {'জনবল কাঠামো'}
            </Button>
          </Link>
        </div>
      }
    >
      {exTeachers.length === 0 ? (
        <EmptyState
          title={'প্রাক্তন শিক্ষকদের তালিকা এখনো প্রকাশিত হয়নি'}
          description={'অ্যাডমিন প্যানেলের স্টাফ মডিউলে অবসরপ্রাপ্ত বা প্রাক্তন শিক্ষকের তথ্য যুক্ত হলে এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।'}
        />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {exTeachers.map((person) => (
              <Card key={person.id} className="min-w-0 overflow-hidden p-2.5 space-y-3 sm:p-5">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
                  <div className="h-36 w-full shrink-0 overflow-hidden rounded-lg bg-surface-muted sm:h-12 sm:w-12 sm:rounded-full sm:border sm:border-border sm:bg-primary/10">
                    <StaffPortrait photo={person.photo} name={person.name} compact className="h-full w-full object-contain sm:object-cover sm:object-top" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-foreground wrap-break-word sm:truncate">{person.name}</h3>
                    <p className="text-sm text-primary font-medium wrap-break-word sm:truncate">{person.designation}</p>
                  </div>
                </div>
                {person.status && (
                  <div>
                    <StatusBadge enumName="StaffStatus" value={person.status} />
                  </div>
                )}
                <div className="space-y-1 text-sm text-muted-foreground">
                  {person.department?.name && <p>{`বিভাগ: ${person.department.name}`}</p>}
                  {person.qualification && <p>{`যোগ্যতা: ${person.qualification}`}</p>}
                  {person.joiningDate && (
                    <p className="inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>{`যোগদান: ${formatDateLong(person.joiningDate, 'bn')}`}</span>
                    </p>
                  )}
                </div>
              </Card>
          ))}
        </div>
      )}
    </ManpowerPageFrame>
  );
}
