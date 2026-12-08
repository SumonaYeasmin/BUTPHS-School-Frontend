'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock } from 'lucide-react';
import { useGetAuthProfileQuery } from '@/src/features/auth/api/auth.api';
import { useGetParentSmsLogsQuery } from '@/src/features/attendance/api/attendance.api';
import {
  EmptyState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { Button, Card } from '@/src/components/ui/primitives';
import { formatDateLong, formatNumber } from '@/src/lib/formatters';

const PAGE_SIZE = 25;

export function ParentSmsHistoryPage() {
  const [page, setPage] = useState(1);
  const { data: meData, isLoading: loadingMe } = useGetAuthProfileQuery();
  const {
    data: smsData,
    isLoading: loadingSms,
    isError: errorSms,
  } = useGetParentSmsLogsQuery({
    page,
    limit: PAGE_SIZE,
  });

  if (loadingMe || loadingSms) {
    return <LoadingSkeleton rows={6} />;
  }

  const phone = smsData?.phone ?? meData?.parent?.phone ?? meData?.phone ?? '—';
  const logs = smsData?.items ?? [];
  const total = smsData?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        title={'হাজিরা SMS ইতিহাস'}
        description={`আপনার নিবন্ধিত নম্বর (${phone}) এ প্রেরিত স্বয়ংক্রিয় SMS তালিকা`}
        actions={
          <Link href="/parent/dashboard">
            <Button variant="outline" size="sm" className="whitespace-nowrap">
              <ArrowLeft className="w-4 h-4" />
              <span>{'ড্যাশবোর্ডে ফিরুন'}</span>
            </Button>
          </Link>
        }
      />

      {errorSms ? (
        <Card className="p-8">
          <EmptyState
            title={'SMS ইতিহাস লোড করা যায়নি'}
            description={'সার্ভার থেকে তথ্য আনতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'}
          />
        </Card>
      ) : logs.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            title={'কোনো SMS ইতিহাস পাওয়া যায়নি'}
            description={'আপনার সন্তানের অনুপস্থিতি বা প্রবেশ/প্রস্থানের কোনো SMS পাঠানো হলে এখানে দেখতে পাবেন।'}
          />
        </Card>
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {logs.map((log) => (
              <Card key={log.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-foreground truncate min-w-0">
                    {log.studentName}
                  </h3>
                  <StatusBadge
                    enumName="SmsStatus"
                    value={log.status}
                    className="shrink-0"
                  />
                </div>

                <p className="text-sm text-foreground leading-relaxed bg-muted/35 border border-border/60 rounded-xl p-3">
                  {log.message}
                </p>

                <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground tabular-nums">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>{formatDateLong(log.sentAt ?? log.createdAt, 'bn')}</span>
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <Card className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead className="bg-surface-muted/70 text-[15px] font-semibold text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-5 py-3.5 text-left whitespace-nowrap">
                      {'তারিখ ও সময়'}
                    </th>
                    <th className="px-5 py-3.5 text-left whitespace-nowrap">
                      {'শিক্ষার্থী'}
                    </th>
                    <th className="px-5 py-3.5 text-left">{'বার্তা'}</th>
                    <th className="px-5 py-3.5 text-left whitespace-nowrap">
                      {'অবস্থা'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm tabular-nums">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-surface-muted/25 transition-colors">
                      <td className="px-5 py-3.5 whitespace-nowrap font-medium text-muted-foreground">
                        {formatDateLong(log.sentAt ?? log.createdAt, 'bn')}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-foreground whitespace-nowrap">
                        {log.studentName}
                      </td>
                      <td className="px-5 py-3.5 text-foreground leading-relaxed">
                        {log.message}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <StatusBadge enumName="SmsStatus" value={log.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground tabular-nums">
                {`${formatNumber((page - 1) * PAGE_SIZE + 1, 'bn')}–${formatNumber(
                  Math.min(page * PAGE_SIZE, total),
                  'bn'
                )} / ${formatNumber(total, 'bn')}`}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  {'আগের'}
                </Button>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {`${formatNumber(page, 'bn')} / ${formatNumber(totalPages, 'bn')}`}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                >
                  {'পরের'}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
