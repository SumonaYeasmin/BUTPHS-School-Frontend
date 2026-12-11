'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronRight,
  Eye,
  KeyRound,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatNumber } from '@/src/lib/formatters';
import { exportToCsv } from '@/src/lib/utils/cn';
import { DataTable } from '@/src/components/shared/DataTable';
import { LoadingSkeleton } from '@/src/components/shared/Feedback';
import { Button, Card, Select } from '@/src/components/ui/primitives';
import {
  useCreateParentPortalAccountMutation,
  useGetParentsQuery,
  useToggleParentPortalAccessMutation,
  type ParentListItem,
} from '../api/parents.api';
import { shownPhone } from './ParentFormModal';

const PAGE_SIZE = 10;
const SORTABLE_FIELDS = new Set(['name', 'phone', 'occupation']);

const RELATIONSHIP_LABELS: Record<string, string> = {
  FATHER: 'পিতা',
  MOTHER: 'মাতা',
  GUARDIAN: 'আইনগত অভিভাবক',
};

export function ParentDirectory() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [portalStatus, setPortalStatus] = useState<'ALL' | 'ACTIVE' | 'PENDING' | 'NONE'>('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'phone' | 'occupation'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const toggleExpand = (parentId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(parentId)) next.delete(parentId);
      else next.add(parentId);
      return next;
    });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: pageResult, isLoading, isFetching } = useGetParentsQuery({
    page,
    limit: PAGE_SIZE,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(portalStatus !== 'ALL' ? { portalStatus } : {}),
    sortBy,
    sortOrder,
  });

  const [createPortalAccount, { isLoading: provisioning }] =
    useCreateParentPortalAccountMutation();
  const [togglePortalAccess, { isLoading: togglingPortal }] =
    useToggleParentPortalAccessMutation();

  const handleTogglePortal = async (parent: ParentListItem) => {
    if (!parent.user) return;
    const nextState = !parent.user.isActive;
    try {
      await togglePortalAccess({ id: parent.id, isActive: nextState }).unwrap();
      toast.success(
        nextState
          ? `${parent.nameBn || parent.name}-এর পোর্টাল অ্যাক্সেস চালু হয়েছে।`
          : `${parent.nameBn || parent.name}-এর পোর্টাল অ্যাক্সেস বন্ধ করা হয়েছে।`
      );
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; message?: string };
      toast.error(
        e?.data?.message ||
          e?.message ||
          'পোর্টাল অ্যাক্সেস পরিবর্তন করা যায়নি।'
      );
    }
  };

  const handleSort = (key: string) => {
    if (!SORTABLE_FIELDS.has(key)) return;
    const typedKey = key as 'name' | 'phone' | 'occupation';
    if (sortBy === typedKey) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(typedKey);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleGrantPortal = async (parent: ParentListItem) => {
    try {
      await createPortalAccount(parent.id).unwrap();
      toast.success(
        `${parent.nameBn || parent.name}-এর জন্য পোর্টাল লগইন অ্যাকাউন্ট তৈরি হয়েছে।`
      );
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; message?: string };
      toast.error(
        e?.data?.message ||
          e?.message ||
          'পোর্টাল অ্যাকাউন্ট তৈরি করা যায়নি।'
      );
    }
  };

  if (isLoading && !pageResult) {
    return <LoadingSkeleton />;
  }

  const renderPortalCell = (p: ParentListItem) => {
    if (p.user) {
      return (
        <div className="inline-flex items-center gap-2 whitespace-nowrap">
          <span
            className={`text-xs font-semibold ${
              !p.user.isActive
                ? 'text-destructive'
                : p.user.mustSetPassword
                  ? 'text-amber-700'
                  : 'text-emerald-700'
            }`}
          >
            {!p.user.isActive
              ? 'বন্ধ রয়েছে'
              : p.user.mustSetPassword
                ? 'পাসওয়ার্ড বাকি'
                : 'সক্রিয়'}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={togglingPortal || isFetching}
            onClick={() => handleTogglePortal(p)}
            title={
              p.user.isActive
                ? 'পোর্টাল অ্যাক্সেস বন্ধ করুন'
                : 'পোর্টাল অ্যাক্সেস চালু করুন'
            }
          >
            {p.user.isActive ? (
              <ShieldOff className="w-3.5 h-3.5 text-amber-600" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            )}
          </Button>
        </div>
      );
    }
    const hasContact = Boolean(shownPhone(p.phone) || p.email);
    if (!hasContact) {
      return (
        <span className="text-xs text-muted-foreground">
          {'নম্বর/ইমেইল নেই'}
        </span>
      );
    }
    return (
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={provisioning || isFetching}
        onClick={() => handleGrantPortal(p)}
        className="whitespace-nowrap"
      >
        <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
        <span>{'অ্যাক্সেস দিন'}</span>
      </Button>
    );
  };

  const rows = pageResult?.items ?? [];
  const meta = pageResult?.meta;
  const stats = meta?.stats ?? {
    totalParents: meta?.total ?? rows.length,
    linkedActiveStudents: 0,
    totalActiveStudents: 0,
    activeSmsLinks: 0,
    coverageGapCount: 0,
  };
  const numLocale = 'bn';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-3.5 sm:p-5 flex flex-col justify-between gap-2">
          <p className="text-sm sm:text-base font-bold text-foreground">
            {'মোট নিবন্ধিত অভিভাবক'}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground tabular-nums mt-1">
            {formatNumber(stats.totalParents, numLocale)}
          </p>
        </Card>
        <Card className="p-3.5 sm:p-5 flex flex-col justify-between gap-2">
          <p className="text-sm sm:text-base font-bold text-foreground">
            {'সংযুক্ত সক্রিয় শিক্ষার্থী'}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary tabular-nums mt-1">
            {formatNumber(stats.linkedActiveStudents, numLocale)}
            <span className="text-sm font-semibold text-muted-foreground">
              {' '}
              / {formatNumber(stats.totalActiveStudents, numLocale)}
            </span>
          </p>
        </Card>
        <Card className="p-3.5 sm:p-5 flex flex-col justify-between gap-2">
          <p className="text-sm sm:text-base font-bold text-foreground">
            {'সক্রিয় SMS প্রাপক সংযোগ'}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-success tabular-nums mt-1">
            {formatNumber(stats.activeSmsLinks, numLocale)}
          </p>
        </Card>
        <Card className="p-3.5 sm:p-5 flex flex-col justify-between gap-2">
          <p className="text-sm sm:text-base font-bold text-foreground">
            {'অসম্পূর্ণ কভারেজ'}
          </p>
          <p
            className={`text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums mt-1 ${
              stats.coverageGapCount > 0 ? 'text-warning' : 'text-success'
            }`}
          >
            {formatNumber(stats.coverageGapCount, numLocale)}
          </p>
        </Card>
      </div>

      <DataTable
        data={rows}
        isLoading={isFetching && !rows.length}
        tableClassName="min-w-[980px]"
        exportFilename="guardians.csv"
        searchPlaceholder={'নাম, মোবাইল, এনআইডি বা শিক্ষার্থীর আইডি/নাম...'}
        emptyTitle={'কোনো অভিভাবক পাওয়া যায়নি'}
        server={{
          search,
          onSearch: setSearch,
          meta,
          onPage: setPage,
          sortBy,
          sortOrder,
          onSort: handleSort,
          onExport: () =>
            exportToCsv(
              rows.map((r) => ({
                name: r.nameBn || r.name,
                nameEn: r.name,
                phone: shownPhone(r.phone) || '',
                occupation: r.occupation || '',
                children: r.childrenSummary || '',
                smsLinks: r.smsCount,
              })),
              'guardians.csv'
            ),
        }}
        toolbarExtra={
          <Select
            aria-label={'পোর্টাল স্ট্যাটাস ফিল্টার'}
            value={portalStatus}
            onChange={(e) => {
              setPortalStatus(e.target.value as 'ALL' | 'ACTIVE' | 'PENDING' | 'NONE');
              setPage(1);
            }}
            className="h-9 text-sm w-full sm:w-44"
          >
            <option value="ALL">{'সকল পোর্টাল স্ট্যাটাস'}</option>
            <option value="ACTIVE">{'পোর্টাল: সক্রিয়'}</option>
            <option value="PENDING">{'পাসওয়ার্ড বাকি'}</option>
            <option value="NONE">{'অ্যাকাউন্ট নেই'}</option>
          </Select>
        }
        onRowClick={(parent) => {
          if ((parent.subGuardians?.length ?? 0) > 0) {
            toggleExpand(parent.id);
          }
        }}
        getRowClassName={(parent) => {
          const hasSubs = (parent.subGuardians?.length ?? 0) > 0;
          const isExpanded = expandedIds.has(parent.id);
          return [
            hasSubs ? 'cursor-pointer select-none' : '',
            isExpanded ? 'bg-primary/[0.03]' : '',
          ]
            .filter(Boolean)
            .join(' ');
        }}
        columns={[
          {
            accessorKey: 'name',
            header: 'নাম',
            cell: ({ row }) => {
              const item = row.original;
              const subCount = item.subGuardians?.length ?? 0;
              const isExpanded = expandedIds.has(item.id);
              const relLabel = item.relationship
                ? RELATIONSHIP_LABELS[item.relationship] || item.relationship
                : null;
              return (
                <div className="flex items-center gap-2.5 min-w-[250px]">
                  {subCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      aria-expanded={isExpanded}
                      aria-label={
                        isExpanded
                          ? 'অন্যান্য অভিভাবক লুকান'
                          : 'অন্যান্য অভিভাবক দেখুন'
                      }
                      className={`inline-flex shrink-0 items-center justify-center transition-colors cursor-pointer ${
                        isExpanded
                          ? 'text-primary'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <ChevronRight
                        className={`w-5 h-5 transition-transform duration-200 ${
                          isExpanded ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                  ) : (
                    <span className="w-5 shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-foreground">
                        {item.nameBn || item.name}
                      </span>
                      {relLabel && (
                        <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                          {item.isPrimary ? `প্রধান · ${relLabel}` : relLabel}
                        </span>
                      )}
                      {subCount > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.id)}
                          className="inline-flex items-center rounded-full border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          +{formatNumber(subCount, numLocale)}
                        </button>
                      )}
                    </div>
                    <span className="block text-xs font-normal text-muted-foreground">
                      {item.name}
                    </span>
                  </div>
                </div>
              );
            },
          },
          {
            accessorKey: 'phone',
            header: 'মোবাইল',
            cell: ({ row }) => (
              <span className="font-mono text-sm tabular-nums whitespace-nowrap">
                {shownPhone(row.original.phone) || '—'}
              </span>
            ),
          },
          {
            accessorKey: 'occupation',
            header: 'পেশা',
            cell: ({ row }) => (
              <span className="whitespace-nowrap">
                {row.original.occupation || '—'}
              </span>
            ),
          },
          {
            accessorKey: 'childrenSummary',
            header: 'সন্তান',
            enableSorting: false,
            cell: ({ row }) => (
              <div className="min-w-[180px] max-w-[260px]">
                {row.original.childrenSummary || '—'}
              </div>
            ),
          },
          {
            accessorKey: 'smsCount',
            header: 'SMS সংযোগ',
            enableSorting: false,
            cell: ({ row }) => (
              <span className="tabular-nums font-medium whitespace-nowrap">
                {formatNumber(row.original.smsCount, numLocale)}
              </span>
            ),
          },
          {
            id: 'portal',
            header: 'পোর্টাল অ্যাক্সেস',
            enableSorting: false,
            cell: ({ row }) => renderPortalCell(row.original),
          },
          {
            id: 'actions',
            header: 'কার্যক্রম',
            enableSorting: false,
            cell: ({ row }) => (
              <Link
                href={`/admin/parents/${row.original.id}`}
                aria-label={`${row.original.nameBn || row.original.name}-এর বিস্তারিত দেখুন`}
                title="বিস্তারিত দেখুন"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-colors"
              >
                <Eye className="w-4 h-4" />
              </Link>
            ),
          },
        ]}
        renderSubRows={(parent) => {
          const subs = parent.subGuardians ?? [];
          if (subs.length === 0) return null;
          const isExpanded = expandedIds.has(parent.id);
          return (
            <AnimatePresence initial={false}>
              {isExpanded &&
                subs.map((sub, subIdx) => {
                  const subRelLabel = sub.relationship
                    ? RELATIONSHIP_LABELS[sub.relationship] || sub.relationship
                    : 'সাব-অভিভাবক';
                  const isLastSub = subIdx === subs.length - 1;
                  const rowDivider =
                    subIdx > 0 ? 'border-t border-t-border/70' : '';
                  const cellBg = `bg-surface-muted/55 group-hover/sub:bg-surface-muted/80 transition-colors h-[66px] ${rowDivider}`;
                  return (
                    <tr
                      key={`${parent.id}-sub-${sub.id}`}
                      className={`bg-transparent group/sub ${isLastSub ? 'border-b border-border' : ''}`}
                    >
                      <td className="p-0 align-top">
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className={`ml-[25px] min-w-[225px] border-l-2 border-l-primary/65 pl-5 pr-4 py-2.5 flex flex-col justify-center ${cellBg}`}>
                            <div className="flex items-center gap-1.5 whitespace-nowrap">
                              <span className="font-semibold text-foreground truncate max-w-[170px]">
                                {sub.nameBn || sub.name}
                              </span>
                              <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                                {subRelLabel}
                              </span>
                            </div>
                            <span className="block text-xs font-normal text-foreground/75 truncate max-w-[240px]">
                              {sub.name}
                            </span>
                          </div>
                        </motion.div>
                      </td>
                      <td className="p-0 align-top">
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className={`px-4 py-2.5 flex items-center font-mono text-sm tabular-nums text-foreground whitespace-nowrap ${cellBg}`}>
                            {shownPhone(sub.phone) || '—'}
                          </div>
                        </motion.div>
                      </td>
                      <td className="p-0 align-top">
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className={`px-4 py-2.5 flex items-center text-foreground whitespace-nowrap ${cellBg}`}>
                            {sub.occupation || '—'}
                          </div>
                        </motion.div>
                      </td>
                      <td className="p-0 align-top">
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className={`px-4 py-2.5 flex items-center text-foreground ${cellBg}`}>
                            <span className="min-w-[180px] max-w-[260px] truncate">
                              {sub.childrenSummary || '—'}
                            </span>
                          </div>
                        </motion.div>
                      </td>
                      <td className="p-0 align-top">
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className={`px-4 py-2.5 flex items-center tabular-nums font-medium text-foreground whitespace-nowrap ${cellBg}`}>
                            {formatNumber(sub.smsCount, numLocale)}
                          </div>
                        </motion.div>
                      </td>
                      <td className="p-0 align-top">
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className={`px-4 py-2.5 flex items-center ${cellBg}`}>
                            {renderPortalCell(sub)}
                          </div>
                        </motion.div>
                      </td>
                      <td className="p-0 align-top">
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className={`mr-4 border-r border-r-border/60 px-4 py-2.5 flex items-center ${cellBg}`}>
                            <Link
                              href={`/admin/parents/${sub.id}`}
                              aria-label={`${sub.nameBn || sub.name}-এর বিস্তারিত দেখুন`}
                              title="বিস্তারিত দেখুন"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                          </div>
                        </motion.div>
                      </td>
                    </tr>
                  );
                })}
            </AnimatePresence>
          );
        }}
      />
    </div>
  );
}
