'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Landmark,
  Layers,
  Printer,
  Users,
} from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  getStaffPortrait,
  LoadingSkeleton,
  PageHeader,
  StatCard,
} from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { Button, Card } from '@/src/components/ui/primitives';
import { useGetPublicWebsiteManpowerQuery } from '@/src/features/content/api/content.api';
import { formatDateLong, formatNumber } from '@/src/lib/formatters';
import { cn, triggerPrint } from '@/src/lib/utils/cn';

interface NormalizedStructure {
  id: string;
  designation: string;
  staffType: string;
  departmentName?: string | null;
  total: number;
  filled: number;
  vacant: number;
}

function normalizeStructure(st: any): NormalizedStructure {
  const total = Number(st.totalPositions ?? st.approvedCount ?? 0);
  const filled = Number(st.filledPositions ?? st.filledCount ?? 0);
  return {
    id: st.id,
    designation: st.designation || '—',
    staffType: st.staffType || 'TEACHER',
    departmentName: st.department?.name ?? null,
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
        .map(normalizeStructure),
    [rawStructures]
  );

  const summary = useMemo(
    () =>
      structures.reduce(
        (acc, st) => {
          acc.approved += st.total;
          acc.filled += st.filled;
          acc.vacant += st.vacant;
          if (st.staffType === 'TEACHER') {
            acc.teacherApproved += st.total;
            acc.teacherFilled += st.filled;
          } else {
            acc.supportApproved += st.total;
            acc.supportFilled += st.filled;
          }
          return acc;
        },
        {
          approved: 0,
          filled: 0,
          vacant: 0,
          teacherApproved: 0,
          teacherFilled: 0,
          supportApproved: 0,
          supportFilled: 0,
        }
      ),
    [structures]
  );

  const organogram = useMemo(() => {
    const isHead = (d: string) =>
      /প্রধান শিক্ষক|^head\s*(teacher|master)/i.test(d) &&
      !/(?:সহকারী|সহঃ|assistant)/i.test(d);
    const isAssistantHead = (d: string) =>
      /(?:সহকারী|সহঃ)\s*প্রধান|assistant\s*head/i.test(d);

    return {
      headPosts: structures.filter((s) => isHead(s.designation)),
      assistantHeadPosts: structures.filter((s) => isAssistantHead(s.designation)),
      teacherPosts: structures.filter(
        (s) => s.staffType === 'TEACHER' && !isHead(s.designation) && !isAssistantHead(s.designation)
      ),
      officerPosts: structures.filter((s) => s.staffType === 'OFFICER'),
      employeePosts: structures.filter((s) => s.staffType === 'EMPLOYEE'),
    };
  }, [structures]);

  return (
    <ManpowerPageFrame
      breadcrumbLabel={'জনবল কাঠামো'}
      title={'প্রাতিষ্ঠানিক জনবল কাঠামো'}
      description={'বিদ্যালয়ের অনুমোদিত পদ ও কর্মরত জনবল, শূন্য পদের হিসাব এবং প্রশাসনিক স্তরবিন্যাস (অর্গানোগ্রাম)।'}
      isLoading={isLoading}
      isError={isError || !data}
      onRetry={() => void refetch()}
      actions={
        <div className="flex flex-wrap items-center gap-2 no-print">
          {structures.length > 0 && (
            <Button variant="outline" size="sm" onClick={triggerPrint}>
              <Printer className="w-4 h-4" />
              {'প্রিন্ট করুন'}
            </Button>
          )}
          <Link href="/about/teachers">
            <Button variant="outline" size="sm">
              {'শিক্ষকমণ্ডলী'}
            </Button>
          </Link>
        </div>
      }
    >
      {structures.length === 0 ? (
        <EmptyState
          title={'জনবল কাঠামোর তথ্য এখনো প্রকাশিত হয়নি'}
          description={'অ্যাডমিন প্যানেলের জনবল কাঠামো (Staff Structure) মডিউল থেকে পদ যুক্ত করলে এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।'}
        />
      ) : (
        <div className="space-y-8">
          {/* 1. Summary KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              meta={
                summary.approved > 0
                  ? `পূরণের হার ${formatNumber(Math.round((summary.filled / summary.approved) * 100), 'bn')}%`
                  : undefined
              }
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
            <StatCard
              label={'শিক্ষক বনাম অন্যান্য'}
              value={`${formatNumber(summary.teacherFilled, 'bn')} / ${formatNumber(summary.supportFilled, 'bn')}`}
              meta={`অনুমোদিত: শিক্ষক ${formatNumber(summary.teacherApproved, 'bn')} · কর্মকর্তা-কর্মচারী ${formatNumber(summary.supportApproved, 'bn')}`}
              accent="default"
              icon={<Users className="w-5 h-5" />}
            />
          </section>

          {/* 2. 3-Tier Visual Organogram / Institutional Hierarchy */}
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-foreground">
                {'প্রাতিষ্ঠানিক অর্গানোগ্রাম (স্তরবিন্যাস)'}
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {'বিদ্যালয়ের প্রশাসনিক নেতৃত্ব, একাডেমিক শিক্ষকবৃন্দ এবং অফিস ও সহায়ক শাখার কাঠামো।'}
              </p>
            </div>

            <Card className="p-5 sm:p-6 space-y-5 bg-surface-muted/30">
              {/* Tier 1: Governance & Head Teacher */}
              <div className="flex flex-col items-center">
                <div className="w-full max-w-md rounded-2xl border border-primary/30 bg-surface p-4 text-center shadow-xs space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Landmark className="w-3.5 h-3.5" />
                    <span>{'স্তর ১ · শীর্ষ প্রশাসন'}</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground">
                    {'বিদ্যালয় পরিচালনা পর্ষদ ও প্রধান শিক্ষক'}
                  </h3>
                  {organogram.headPosts.length > 0 && (
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {organogram.headPosts
                        .map(
                          (p) =>
                            `${p.designation}: ${formatNumber(p.filled, 'bn')}/${formatNumber(p.total, 'bn')} জন`
                        )
                        .join(' · ')}
                    </p>
                  )}
                </div>
                <div className="w-px h-6 bg-border" aria-hidden="true" />
              </div>

              {/* Tier 2: Academic Leadership & Teachers */}
              <div className="flex flex-col items-center">
                <div className="w-full max-w-3xl rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                      <Users className="w-3.5 h-3.5" />
                      <span>{'স্তর ২ · একাডেমিক নেতৃত্ব ও শিক্ষকমণ্ডলী'}</span>
                    </span>
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      {`কর্মরত ${formatNumber(summary.teacherFilled, 'bn')} / ${formatNumber(summary.teacherApproved, 'bn')} জন`}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {organogram.assistantHeadPosts.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-primary/25 bg-primary/5 p-3 flex items-center justify-between gap-2"
                      >
                        <span className="text-sm font-semibold text-foreground">{p.designation}</span>
                        <span className="text-xs font-bold text-primary tabular-nums whitespace-nowrap">
                          {`${formatNumber(p.filled, 'bn')}/${formatNumber(p.total, 'bn')}`}
                        </span>
                      </div>
                    ))}
                    {organogram.teacherPosts.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-border bg-surface-muted/40 p-3 flex items-center justify-between gap-2"
                      >
                        <span className="text-sm font-medium text-foreground">{p.designation}</span>
                        <span className="text-xs font-semibold text-muted-foreground tabular-nums whitespace-nowrap">
                          {`${formatNumber(p.filled, 'bn')}/${formatNumber(p.total, 'bn')}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="w-px h-6 bg-border" aria-hidden="true" />
              </div>

              {/* Tier 3: Officers & Support Staff */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
                {[
                  {
                    title: 'স্তর ৩(ক) · প্রশাসনিক কর্মকর্তা',
                    staffType: 'OFFICER',
                    emptyText: 'কোনো কর্মকর্তা পদ তালিকাভুক্ত নেই।',
                    posts: organogram.officerPosts,
                    Icon: Award,
                  },
                  {
                    title: 'স্তর ৩(খ) · সহায়ক কর্মচারী',
                    staffType: 'EMPLOYEE',
                    emptyText: 'কোনো কর্মচারী পদ তালিকাভুক্ত নেই।',
                    posts: organogram.employeePosts,
                    Icon: Building2,
                  },
                ].map(({ title, staffType, emptyText, posts, Icon }) => (
                  <div key={staffType} className="rounded-2xl border border-border bg-surface p-4 shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                        <Icon className="w-3.5 h-3.5" />
                        <span>{title}</span>
                      </span>
                      <StatusBadge enumName="StaffType" value={staffType} />
                    </div>
                    {posts.length === 0 ? (
                      <p className="text-xs text-muted-foreground">{emptyText}</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {posts.map((p) => (
                          <li
                            key={p.id}
                            className="flex items-center justify-between gap-2 text-sm py-1 border-b border-border/50 last:border-b-0"
                          >
                            <span className="text-foreground">{p.designation}</span>
                            <span className="text-xs font-semibold text-muted-foreground tabular-nums whitespace-nowrap">
                              {`${formatNumber(p.filled, 'bn')}/${formatNumber(p.total, 'bn')}`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </section>

          {/* 3. Detailed Position Table */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-foreground">
              {'অনুমোদিত পদ ও শূন্য পদের বিস্তারিত তালিকা'}
            </h2>
            <Card className="p-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-sm font-semibold text-muted-foreground">
                    <th className="py-2.5 pr-3">{'পদবি'}</th>
                    <th className="py-2.5 pr-3">{'শ্রেণি / ধরন'}</th>
                    <th className="py-2.5 pr-3 text-center">{'অনুমোদিত পদ'}</th>
                    <th className="py-2.5 pr-3 text-center">{'কর্মরত'}</th>
                    <th className="py-2.5 pr-3 text-center">{'শূন্য পদ'}</th>
                    <th className="py-2.5 min-w-[140px]">{'পূরণের হার'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {structures.map((st) => {
                    const pct = st.total > 0 ? Math.min(100, Math.round((st.filled / st.total) * 100)) : 0;
                    return (
                      <tr key={st.id} className="hover:bg-muted/20">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-foreground">{st.designation}</p>
                          {st.departmentName && (
                            <p className="text-xs text-muted-foreground">{st.departmentName}</p>
                          )}
                        </td>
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
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 rounded-full bg-surface-muted overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium text-muted-foreground tabular-nums w-10 text-right">
                              {`${formatNumber(pct, 'bn')}%`}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-border font-bold bg-surface-muted/30">
                    <td className="py-3 pr-3 text-foreground" colSpan={2}>
                      {'সর্বমোট'}
                    </td>
                    <td className="py-3 pr-3 text-center tabular-nums">
                      {formatNumber(summary.approved, 'bn')}
                    </td>
                    <td className="py-3 pr-3 text-center text-success tabular-nums">
                      {formatNumber(summary.filled, 'bn')}
                    </td>
                    <td className="py-3 pr-3 text-center text-warning tabular-nums">
                      {formatNumber(summary.vacant, 'bn')}
                    </td>
                    <td className="py-3 text-xs text-muted-foreground tabular-nums">
                      {summary.approved > 0
                        ? `${formatNumber(Math.round((summary.filled / summary.approved) * 100), 'bn')}% পূর্ণ`
                        : '—'}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {exTeachers.map((person) => {
            const portrait = getStaffPortrait(person.photo, person.gender, person.id);
            return (
              <Card key={person.id} className="p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 overflow-hidden border border-border">
                    <img
                      src={portrait}
                      alt={person.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-foreground truncate">{person.name}</h3>
                    <p className="text-sm text-primary font-medium truncate">{person.designation}</p>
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
            );
          })}
        </div>
      )}
    </ManpowerPageFrame>
  );
}
