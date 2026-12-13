'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ChevronLeft, ChevronRight, Eye, KeyRound, Pencil, Plus, Search, ShieldCheck, ShieldOff, Trash2, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { formatDateShort, formatNumber } from '@/src/lib/formatters';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { Button, Card, Input, Modal, Select } from '@/src/components/ui/primitives';
import { EmploymentType, StaffStatus, StaffType } from '@/src/types/enums';
import type { Staff } from '@/src/types/entities';
import { StaffFormModal } from './StaffFormModal';
import {
  useCreateStaffPortalAccountMutation,
  useDeleteStaffMutation,
  useDeactivateStaffMutation,
  useGetStaffPageQuery,
  useGetStaffStatisticsQuery,
  useGetStaffWorkspaceQuery,
  useToggleStaffPortalAccessMutation,
  type StaffQueryParams,
} from '../api/staff.api';

export type StaffDirectoryKind =
  | 'all'
  | 'teachers'
  | 'officers'
  | 'employees'
  | 'former-teachers';

const PAGE_SIZE = 15;

type StaffSortKey = 'rank' | 'employeeId' | 'name' | 'joiningDate';

const SORT_OPTIONS: Array<{ value: StaffSortKey; label: string }> = [
  { value: 'rank', label: 'সাজানো: পদ অনুযায়ী' },
  { value: 'employeeId', label: 'সাজানো: আইডি অনুযায়ী' },
  { value: 'name', label: 'সাজানো: নাম অনুযায়ী' },
  { value: 'joiningDate', label: 'সাজানো: যোগদান অনুযায়ী' },
];

const STAFF_TYPE_GROUP_LABELS: Record<StaffType, string> = {
  [StaffType.TEACHER]: 'শিক্ষক',
  [StaffType.OFFICER]: 'কর্মকর্তা',
  [StaffType.EMPLOYEE]: 'কর্মচারী',
};

/** Must match UNRANKED_DESIGNATION in the backend's designation-rank.helper.ts */
const UNRANKED_POST = 999;

export function StaffDirectory({
  kind = 'all',
  createOpen = false,
}: {
  kind?: StaffDirectoryKind;
  createOpen?: boolean;
}) {
  const [formOpen, setFormOpen] = useState(createOpen);
  const [editingMember, setEditingMember] = useState<Staff | null>(null);
  const [deletingMember, setDeletingMember] = useState<Staff | null>(null);
  const [filter, setFilter] = useState<StaffDirectoryKind>(kind);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [mpoFilter, setMpoFilter] = useState<'ALL' | 'MPO' | 'NON_MPO'>('ALL');
  // Post filter value: `${staffType}:${designationRank}` or 'ALL'
  const [postFilter, setPostFilter] = useState<string>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [employmentFilter, setEmploymentFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<StaffSortKey>('rank');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setFilter(kind);
    // Posts belong to a staff type, so a post chosen on another tab no longer applies
    setPostFilter('ALL');
    setPage(1);
  }, [kind]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const queryParams: StaffQueryParams = {
    page,
    limit: PAGE_SIZE,
    // Default 'rank': teacher → officer → employee, highest post first, then seniority
    sortBy,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(mpoFilter !== 'ALL' ? { isMpo: mpoFilter === 'MPO' } : {}),
    ...(departmentFilter !== 'ALL' ? { departmentId: departmentFilter } : {}),
    ...(employmentFilter !== 'ALL' ? { employmentType: employmentFilter } : {}),
  };

  if (filter === 'teachers') {
    queryParams.staffType = StaffType.TEACHER;
    queryParams.status = StaffStatus.ACTIVE;
  } else if (filter === 'officers') {
    queryParams.staffType = StaffType.OFFICER;
    queryParams.status = StaffStatus.ACTIVE;
  } else if (filter === 'employees') {
    queryParams.staffType = StaffType.EMPLOYEE;
    queryParams.status = StaffStatus.ACTIVE;
  } else if (filter === 'former-teachers') {
    queryParams.staffType = StaffType.TEACHER;
    queryParams.isFormer = true;
  } else if (statusFilter !== 'ALL') {
    queryParams.status = statusFilter;
  }

  if (postFilter !== 'ALL') {
    const [postType, postRank] = postFilter.split(':');
    queryParams.staffType = postType;
    queryParams.designationRank = Number(postRank);
  }

  const { data: workspace } = useGetStaffWorkspaceQuery();
  const departmentOptions = workspace?.departments ?? [];
  const postTypes: StaffType[] =
    filter === 'teachers' || filter === 'former-teachers'
      ? [StaffType.TEACHER]
      : filter === 'officers'
        ? [StaffType.OFFICER]
        : filter === 'employees'
          ? [StaffType.EMPLOYEE]
          : [StaffType.TEACHER, StaffType.OFFICER, StaffType.EMPLOYEE];

  const hasActiveFilters =
    Boolean(search) ||
    statusFilter !== 'ALL' ||
    mpoFilter !== 'ALL' ||
    postFilter !== 'ALL' ||
    departmentFilter !== 'ALL' ||
    employmentFilter !== 'ALL' ||
    sortBy !== 'rank';

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setMpoFilter('ALL');
    setPostFilter('ALL');
    setDepartmentFilter('ALL');
    setEmploymentFilter('ALL');
    setSortBy('rank');
    setPage(1);
  };

  const filterControlsDisabled = formOpen || Boolean(deletingMember);

  const {
    data: pageResult,
    // currentData is undefined while a new query (search/filter/page) loads,
    // so the table never shows rows that belong to the previous query.
    currentData: currentPageResult,
    isLoading,
    isFetching,
    refetch: refetchPage,
  } = useGetStaffPageQuery(queryParams);
  // The user is still typing (debounce not yet fired) or the new result is in flight.
  const isSearchPending = search.trim() !== debouncedSearch;
  const showLoadingRows =
    isLoading || isSearchPending || (isFetching && !currentPageResult);
  const { data: stats, refetch: refetchStats } = useGetStaffStatisticsQuery();
  const [deleteStaff, { isLoading: deleting }] = useDeleteStaffMutation();
  const [deactivateStaff, { isLoading: deactivating }] = useDeactivateStaffMutation();
  const [deleteBlockedReason, setDeleteBlockedReason] = useState<string | null>(null);
  const [createPortalAccount, { isLoading: creatingPortal }] = useCreateStaffPortalAccountMutation();
  const [togglePortalAccess, { isLoading: togglingPortal }] = useToggleStaffPortalAccessMutation();

  const handleTogglePortalAccess = async (member: Staff) => {
    const user = (member as any).user as { isActive: boolean } | undefined;
    if (!user) return;
    const nextState = !user.isActive;
    try {
      await togglePortalAccess({ id: member.id, isActive: nextState }).unwrap();
      await Promise.all([refetchPage(), refetchStats()]);
      toast.success(
        nextState
          ? `${member.name}-এর পোর্টাল অ্যাক্সেস চালু হয়েছে।`
          : `${member.name}-এর পোর্টাল অ্যাক্সেস বন্ধ করা হয়েছে।`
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

  const handleGrantPortalAccess = async (member: Staff) => {
    try {
      await createPortalAccount({
        id: member.id,
        portalRole: member.staffType === StaffType.TEACHER ? 'TEACHER' : 'ACCOUNTANT',
      }).unwrap();
      await Promise.all([refetchPage(), refetchStats()]);
      toast.success(
        `${member.name}-এর জন্য পোর্টাল লগইন অ্যাকাউন্ট তৈরি হয়েছে।`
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

  const confirmDelete = async () => {
    if (!deletingMember) return;
    try {
      await deleteStaff(deletingMember.id).unwrap();
      await Promise.all([refetchPage(), refetchStats()]);
      toast.success('স্টাফ সদস্য সফলভাবে মুছে ফেলা হয়েছে।');
      setDeleteBlockedReason(null);
      setDeletingMember(null);
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; message?: string };
      const msg = e?.data?.message || e?.message || 'মুছে ফেলা যায়নি।';
      setDeleteBlockedReason(msg);
      toast.error(msg);
    }
  };

  const handleDeactivateMember = async () => {
    if (!deletingMember) return;
    try {
      await deactivateStaff(deletingMember.id).unwrap();
      await Promise.all([refetchPage(), refetchStats()]);
      toast.success('স্টাফ সদস্যকে নিষ্ক্রিয়/প্রাক্তন হিসেবে সংরক্ষণ করা হয়েছে।');
      setDeleteBlockedReason(null);
      setDeletingMember(null);
    } catch (err: unknown) {
      const e = err as { data?: { message?: string }; message?: string };
      toast.error(e?.data?.message || e?.message || 'নিষ্ক্রিয় করা যায়নি।');
    }
  };

  const rows = currentPageResult?.items ?? [];
  const meta = pageResult?.meta;

  const activeTeachers = stats?.activeTeachers ?? 0;
  const activeOfficers = stats?.activeOfficers ?? 0;
  const activeEmployees = stats?.activeEmployees ?? 0;
  const formerTeachers = stats?.formerTeachers ?? 0;
  const activeMpoStaff = stats?.mpo?.activeStaff ?? 0;
  const activeMpoTeachers = stats?.mpo?.activeTeachers ?? 0;
  const activeMpoNonTeachers = stats?.mpo?.activeNonTeachers ?? 0;
  const defaultCreateType =
    filter === 'officers'
      ? StaffType.OFFICER
      : filter === 'employees'
        ? StaffType.EMPLOYEE
        : StaffType.TEACHER;

  const createButtonLabelMap: Record<StaffDirectoryKind, string> = {
    all: 'নতুন স্টাফ',
    teachers: 'নতুন শিক্ষক',
    officers: 'নতুন কর্মকর্তা',
    employees: 'নতুন কর্মচারী',
    'former-teachers': 'প্রাক্তন শিক্ষক',
  };
  const createButtonLabel = createButtonLabelMap[filter];
  const lockCreateType = filter !== 'all';
  const defaultCreateStatus =
    filter === 'former-teachers' ? StaffStatus.RETIRED : StaffStatus.ACTIVE;

  const openCreate = () => {
    setEditingMember(null);
    setFormOpen(true);
  };

  const openEdit = (member: Staff) => {
    setEditingMember(member);
    setFormOpen(true);
  };

  const numLocale = 'bn';

  return (
    <div className="space-y-5">
      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        <Card className="min-w-0 p-3.5 sm:p-5 flex flex-col justify-between gap-2">
          <p className="text-base font-bold text-foreground">
            {'বর্তমান শিক্ষক'}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary tabular-nums mt-1">
            {formatNumber(activeTeachers, numLocale)}
          </p>
        </Card>
        <Card className="min-w-0 p-3.5 sm:p-5 flex flex-col justify-between gap-2">
          <p className="text-base font-bold text-foreground">
            {'কর্মকর্তা'}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground tabular-nums mt-1">
            {formatNumber(activeOfficers, numLocale)}
          </p>
        </Card>
        <Card className="min-w-0 p-3.5 sm:p-5 flex flex-col justify-between gap-2">
          <p className="text-base font-bold text-foreground">
            {'কর্মচারী'}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground tabular-nums mt-1">
            {formatNumber(activeEmployees, numLocale)}
          </p>
        </Card>
        <Card className="min-w-0 p-3.5 sm:p-5 flex flex-col justify-between gap-2">
          <p className="text-base font-bold text-foreground">
            {'প্রাক্তন শিক্ষকবৃন্দ'}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-amber-600 tabular-nums mt-1">
            {formatNumber(formerTeachers, numLocale)}
          </p>
        </Card>
        <Card className="col-span-2 min-w-0 p-3.5 sm:col-span-1 sm:p-5 flex flex-col justify-between gap-2">
          <p className="text-base font-bold text-foreground">
            {'এমপিওভুক্ত (কর্মরত)'}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-emerald-700 tabular-nums mt-1">
            {formatNumber(activeMpoStaff, numLocale)}
          </p>
          <p className="text-sm text-muted-foreground">
            {`শিক্ষক ${formatNumber(activeMpoTeachers, numLocale)} · অন্যান্য ${formatNumber(activeMpoNonTeachers, numLocale)}`}
          </p>
        </Card>
      </div>

      {/* Category Filter Tabs + Add Button */}
      <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-3">
        <Select
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value as StaffDirectoryKind);
            setPostFilter('ALL');
            setPage(1);
          }}
          className="w-full min-w-0 sm:w-auto sm:min-w-[220px]"
          aria-label={'স্টাফের ধরন'}
        >
          <option value="all">{'সকল'}</option>
          <option value="teachers">{'শিক্ষক'}</option>
          <option value="officers">{'কর্মকর্তা'}</option>
          <option value="employees">{'কর্মচারী'}</option>
          <option value="former-teachers">{'প্রাক্তন শিক্ষকবৃন্দ'}</option>
        </Select>

        <Button variant="primary" size="sm" onClick={openCreate} className="w-full sm:w-auto justify-center">
          <Plus className="w-4 h-4" />
          <span>{createButtonLabel}</span>
        </Button>
      </div>

      {/* Search, Sort & Filter Toolbar (all filters are applied by the backend) */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              type="search"
              autoComplete="off"
              disabled={filterControlsDisabled}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={'নাম, আইডি, পদবি বা মোবাইল দিয়ে খুঁজুন...'}
              className="pl-10 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <Select
            disabled={filterControlsDisabled}
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value as StaffSortKey);
              setPage(1);
            }}
            className="w-full sm:w-56"
            aria-label={'তালিকা সাজানোর ক্রম'}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={filterControlsDisabled}
              onClick={resetFilters}
              className="shrink-0"
            >
              <X className="w-4 h-4" />
              <span>{'ফিল্টার মুছুন'}</span>
            </Button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <Select
            disabled={filterControlsDisabled}
            value={postFilter}
            onChange={(event) => {
              setPostFilter(event.target.value);
              setPage(1);
            }}
            aria-label={'পদ অনুযায়ী ফিল্টার'}
          >
            <option value="ALL">{'পদ: সকল'}</option>
            {postTypes.map((type) => (
              <optgroup key={type} label={STAFF_TYPE_GROUP_LABELS[type]}>
                {(workspace?.designationRanks?.[type] ?? []).map((post) => (
                  <option key={`${type}:${post.rank}`} value={`${type}:${post.rank}`}>
                    {post.label}
                  </option>
                ))}
                <option value={`${type}:${UNRANKED_POST}`}>
                  {`অন্যান্য পদ (${STAFF_TYPE_GROUP_LABELS[type]})`}
                </option>
              </optgroup>
            ))}
          </Select>

          <Select
            disabled={filterControlsDisabled}
            value={departmentFilter}
            onChange={(event) => {
              setDepartmentFilter(event.target.value);
              setPage(1);
            }}
            aria-label={'বিভাগ অনুযায়ী ফিল্টার'}
          >
            <option value="ALL">{'বিভাগ: সকল'}</option>
            {departmentOptions.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </Select>

          <Select
            disabled={filterControlsDisabled}
            value={employmentFilter}
            onChange={(event) => {
              setEmploymentFilter(event.target.value);
              setPage(1);
            }}
            aria-label={'নিয়োগের ধরন অনুযায়ী ফিল্টার'}
          >
            <option value="ALL">{'নিয়োগ: সকল'}</option>
            <option value={EmploymentType.PERMANENT}>{'স্থায়ী'}</option>
            <option value={EmploymentType.PROBATIONARY}>{'প্রবেশন'}</option>
            <option value={EmploymentType.CONTRACTUAL}>{'চুক্তিভিত্তিক'}</option>
            <option value={EmploymentType.PART_TIME}>{'খণ্ডকালীন'}</option>
          </Select>

          <Select
            disabled={filterControlsDisabled}
            value={mpoFilter}
            onChange={(event) => {
              setMpoFilter(event.target.value as 'ALL' | 'MPO' | 'NON_MPO');
              setPage(1);
            }}
            aria-label={'এমপিও অনুযায়ী ফিল্টার'}
          >
            <option value="ALL">{'এমপিও: সকল'}</option>
            <option value="MPO">{'এমপিওভুক্ত'}</option>
            <option value="NON_MPO">{'নন-এমপিও'}</option>
          </Select>

          {filter === 'all' && (
            <Select
              disabled={filterControlsDisabled}
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              aria-label={'অবস্থা অনুযায়ী ফিল্টার'}
            >
              <option value="ALL">{'অবস্থা: সকল'}</option>
              <option value={StaffStatus.ACTIVE}>{'কর্মরত'}</option>
              <option value={StaffStatus.RETIRED}>{'অবসরপ্রাপ্ত'}</option>
              <option value={StaffStatus.RESIGNED}>{'পদত্যাগকৃত'}</option>
              <option value={StaffStatus.TRANSFERRED}>{'বদলিজনিত'}</option>
              <option value={StaffStatus.TERMINATED}>{'অব্যাহতিপ্রাপ্ত'}</option>
            </Select>
          )}
        </div>
      </Card>

      {/* Responsive Horizontally Scrollable Table */}
      <Card className="overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[980px] text-base">
            <thead className="bg-surface-muted text-sm text-muted-foreground border-b border-border">
              <tr>
                <th className="p-3.5 text-left whitespace-nowrap">{'আইডি'}</th>
                <th className="p-3.5 text-left whitespace-nowrap">{'নাম ও পদবি'}</th>
                <th className="p-3.5 text-left whitespace-nowrap">{'মোবাইল'}</th>
                <th className="p-3.5 text-left whitespace-nowrap">{'ধরন'}</th>
                <th className="p-3.5 text-left whitespace-nowrap">
                  {filter === 'former-teachers'
                    ? 'বিদায় / অবসরের তারিখ'
                    : 'নিয়োগ'}
                </th>
                <th className="p-3.5 text-left whitespace-nowrap">{'অবস্থা'}</th>
                <th className="p-3.5 text-right whitespace-nowrap">{'কার্যক্রম'}</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-border ${isFetching && !showLoadingRows ? 'opacity-60' : ''}`}>
              {showLoadingRows ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-base text-muted-foreground">
                    {debouncedSearch || isSearchPending
                      ? 'অনুসন্ধান করা হচ্ছে...'
                      : 'তথ্য লোড হচ্ছে...'}
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Users className="w-8 h-8 opacity-50" />
                      <p className="text-base font-medium text-foreground">
                        {'কোনো স্টাফ পাওয়া যায়নি'}
                      </p>
                      <p className="text-sm">
                        {debouncedSearch
                          ? 'অনুসন্ধানের শব্দ পরিবর্তন করে আবার চেষ্টা করুন।'
                          : `তথ্য যুক্ত করতে "${createButtonLabel}" বাটনে ক্লিক করুন।`}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((member) => (
                  <tr key={member.id} className="hover:bg-surface-muted/40 transition-colors">
                    <td className="p-3.5 font-mono text-sm text-muted-foreground whitespace-nowrap">
                      {member.employeeId || '—'}
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <Link
                        href={`/admin/staff/${member.id}`}
                        className="group block text-left"
                      >
                        <span className="text-base font-semibold text-primary group-hover:underline block">
                          {member.nameBn || member.name}
                        </span>
                        <span className="block text-sm font-normal text-muted-foreground">
                          {member.designation}
                        </span>
                      </Link>
                    </td>
                    <td className="p-3.5 text-base text-muted-foreground whitespace-nowrap">
                      <span className="tabular-nums">{member.phone || '—'}</span>
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <div className="flex flex-col gap-1 items-start">
                        <StatusBadge enumName="StaffType" value={member.staffType} />
                        {member.isMpo ? (
                          <span
                            className="text-sm font-semibold text-emerald-700"
                            title={
                              member.mpoIndexNo
                                ? `এমপিও ইনডেক্স: ${member.mpoIndexNo}`
                                : undefined
                            }
                          >
                            {'এমপিওভুক্ত'}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      {filter === 'former-teachers' ? (
                        <span className="text-sm text-muted-foreground tabular-nums">
                          {member.leavingDate
                            ? formatDateShort(member.leavingDate, numLocale)
                            : '—'}
                        </span>
                      ) : (
                        <StatusBadge enumName="EmploymentType" value={member.employmentType} />
                      )}
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <div className="flex flex-col gap-1 items-start">
                        <StatusBadge enumName="StaffStatus" value={member.status} />
                        {(member as any).user ? (
                          <span
                            className={`text-sm font-medium ${
                              !(member as any).user.isActive
                                ? 'text-destructive'
                                : (member as any).user.mustSetPassword
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {!(member as any).user.isActive
                              ? 'পোর্টাল: বন্ধ রয়েছে'
                              : (member as any).user.mustSetPassword
                                ? 'পোর্টাল: পাসওয়ার্ড বাকি'
                                : 'পোর্টাল: সক্রিয়'}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {(member as any).user ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={togglingPortal}
                            onClick={() => handleTogglePortalAccess(member)}
                            title={
                              (member as any).user.isActive
                                ? 'পোর্টাল অ্যাক্সেস বন্ধ করুন'
                                : 'পোর্টাল অ্যাক্সেস চালু করুন'
                            }
                          >
                            {(member as any).user.isActive ? (
                              <ShieldOff className="w-4 h-4 text-amber-600" />
                            ) : (
                              <ShieldCheck className="w-4 h-4 text-emerald-600" />
                            )}
                          </Button>
                        ) : (
                          !(member as any).userId &&
                          member.status === StaffStatus.ACTIVE &&
                          (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={
                                creatingPortal || !(member.email || member.phone)
                              }
                              onClick={() => handleGrantPortalAccess(member)}
                              title={
                                member.email || member.phone
                                  ? 'পোর্টাল অ্যাক্সেস দিন'
                                  : 'পোর্টাল অ্যাকাউন্ট তৈরির আগে মোবাইল নম্বর বা ইমেইল যোগ করুন'
                              }
                            >
                              <KeyRound
                                className={`w-4 h-4 ${
                                  member.email || member.phone
                                    ? 'text-emerald-600'
                                    : 'text-muted-foreground'
                                }`}
                              />
                            </Button>
                          )
                        )}
                        <Link
                          href={`/admin/staff/${member.id}`}
                          title={'বিস্তারিত দেখুন'}
                          aria-label={'বিস্তারিত দেখুন'}
                          className="inline-flex items-center justify-center rounded-2xl transition-all duration-150 whitespace-nowrap shrink-0 h-9 px-3.5 text-sm gap-1.5 font-medium bg-surface text-foreground border border-border hover:bg-surface-muted/60 shadow-xs"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </Link>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(member)}
                          title={'সম্পাদনা করুন'}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={deleting}
                          onClick={() => setDeletingMember(member)}
                          className="text-destructive hover:text-destructive"
                          title={'মুছে ফেলুন'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Backend Pagination Footer */}
        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-border bg-surface-muted/30">
            <p className="min-w-0 text-sm text-muted-foreground">
              {`মোট ${formatNumber(meta.total, 'bn')} জনের মধ্যে পৃষ্ঠা ${formatNumber(meta.page, 'bn')} / ${formatNumber(meta.totalPages, 'bn')}`}
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!meta.hasPreviousPage || isFetching}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="পূর্ববর্তী পৃষ্ঠা"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{'পূর্ববর্তী'}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!meta.hasNextPage || isFetching}
                onClick={() => setPage((p) => p + 1)}
                aria-label="পরবর্তী পৃষ্ঠা"
              >
                <span className="hidden sm:inline">{'পরবর্তী'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Create / Edit Staff Modal */}
      <StaffFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingMember(null);
        }}
        onSaved={async (wasEdit) => {
          if (!wasEdit) {
            resetFilters();
          }
          await Promise.all([refetchPage(), refetchStats()]);
        }}
        member={editingMember}
        defaultType={defaultCreateType}
        lockStaffType={lockCreateType}
        defaultStatus={defaultCreateStatus}
        isFormerContext={filter === 'former-teachers'}
      />

      {/* Centered Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingMember)}
        onClose={() => {
          if (!deleting && !deactivating) {
            setDeleteBlockedReason(null);
            setDeletingMember(null);
          }
        }}
        title={'স্টাফ সদস্য মুছে ফেলুন'}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl border border-destructive/25 bg-destructive/5">
            <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-base font-semibold text-foreground">
                {`আপনি কি নিশ্চিতভাবে "${deletingMember?.nameBn || deletingMember?.name || ''}"-কে মুছে ফেলতে চান?`}
              </p>
              <p className="text-sm text-muted-foreground">
                {'এই স্টাফের প্রোফাইল এবং আপলোডকৃত প্রোফাইল ছবি স্টোরেজ থেকে স্থায়ীভাবে মুছে যাবে। (ঐতিহাসিক বিষয় বণ্টন বা রুটিন থাকলে স্থায়ী ডিলিটের পরিবর্তে নিষ্ক্রিয়/প্রাক্তন করা যাবে।)'}
              </p>
            </div>
          </div>

          {deleteBlockedReason && (
            <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-sm text-amber-800 dark:text-amber-300 space-y-2">
              <p>{deleteBlockedReason}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={deactivating}
                onClick={handleDeactivateMember}
                className="border-amber-600/40 text-amber-800 dark:text-amber-200 hover:bg-amber-500/20"
              >
                {deactivating
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'নিষ্ক্রিয় / প্রাক্তন হিসেবে সংরক্ষণ করুন'}
              </Button>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={deleting || deactivating}
              onClick={() => {
                setDeleteBlockedReason(null);
                setDeletingMember(null);
              }}
            >
              {'বাতিল'}
            </Button>
            {!deleteBlockedReason && (
              <Button
                type="button"
                variant="destructive"
                disabled={deleting || deactivating}
                onClick={confirmDelete}
              >
                {deleting ? 'মুছে ফেলা হচ্ছে...' : 'মুছে ফেলুন'}
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
