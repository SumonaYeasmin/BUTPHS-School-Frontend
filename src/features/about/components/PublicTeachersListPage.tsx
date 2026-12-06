'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from '@/src/lib/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  Printer,
  Search,
  User,
  X,
} from 'lucide-react';
import { useGetPublicWebsiteTeachersQuery } from '@/src/store/api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { ErrorState,
  EmptyState,
  getCampusPhoto,
  getCommitteePortrait,
  getLeadershipPortrait,
  getStaffPortrait,
  InstitutionalArtwork,
  LoadingSkeleton,
  PageHeader,
  SchoolEmblem,
} from '@/src/components/shared/Feedback';
import { Button, Card, Input, SegmentedTabs, Select } from '@/src/components/ui/primitives';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { formatDateLong, formatNumber } from '@/src/lib/formatters';
import { InstitutionContentType, StaffStatus, StaffType } from '@/src/types/enums';
import { triggerPrint } from '@/src/lib/utils/cn';

const DEMO_SEED_TEACHER_IDS = new Set([
  'T-101',
  'T-102',
  'T-103',
  'T-104',
  'T-105',
  'T-106',
  'T-107',
  'T-108',
  'T-109',
  'T-110',
  'ACC-101',
]);

export function isDemoSeedTeacher(member: {
  employeeId?: string | null;
  staffType?: string | null;
}): boolean {
  return Boolean(
    member.employeeId && DEMO_SEED_TEACHER_IDS.has(member.employeeId.trim().toUpperCase())
  );
}

export function StaffPortrait({
  photo,
  name,
  className = 'w-full h-full object-cover object-top',
  compact = false,
}: {
  photo?: string | null;
  name: string;
  className?: string;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const src = photo ? resolveMediaUrl(photo) : '';

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-surface-muted text-muted-foreground p-2 text-center select-none"
        aria-label="ছবি দেওয়া হয়নি"
      >
        <User className={compact ? 'w-5 h-5 opacity-60' : 'w-8 h-8 opacity-55'} aria-hidden="true" />
        {!compact && <span className="text-xs font-medium">{'ছবি দেওয়া হয়নি'}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function PublicTeachersListPage({
  mode = 'teachers',
}: {
  mode?: 'teachers' | 'staff';
} = {}) {
  const isStaffMode = mode === 'staff';
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteTeachersQuery();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') ?? '';
  const deptFilter = searchParams.get('dept') ?? 'ALL';
  const rawTypeFilter = searchParams.get('type') ?? '';

  const setFilterParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (!val || val === 'ALL') next.delete(key);
    else next.set(key, val);
    setSearchParams(next, { replace: true });
  };
  const setSearch = (v: string) => setFilterParam('q', v);
  const setDeptFilter = (v: string) => setFilterParam('dept', v);
  const setTypeFilter = (v: string) => {
    const next = new URLSearchParams(searchParams);
    if (!v || v === 'ALL') next.delete('type');
    else next.set('type', v);
    next.delete('dept');
    setSearchParams(next, { replace: true });
  };

  const modeMembers = useMemo(() => {
    if (!db) return [];
    return (db.teachers ?? [])
      .filter((s) => !isDemoSeedTeacher(s))
      .filter((s) =>
        isStaffMode
          ? s.staffType === StaffType.OFFICER || s.staffType === StaffType.EMPLOYEE
          : s.staffType === StaffType.TEACHER
      );
  }, [db, isStaffMode]);

  const officerCount = useMemo(
    () => modeMembers.filter((s) => s.staffType === StaffType.OFFICER).length,
    [modeMembers]
  );
  const employeeCount = useMemo(
    () => modeMembers.filter((s) => s.staffType === StaffType.EMPLOYEE).length,
    [modeMembers]
  );

  const typeFilter = isStaffMode
    ? rawTypeFilter === StaffType.OFFICER || rawTypeFilter === StaffType.EMPLOYEE
      ? rawTypeFilter
      : 'ALL'
    : StaffType.TEACHER;

  const tabMembers = useMemo(() => {
    if (!isStaffMode || typeFilter === 'ALL') return modeMembers;
    return modeMembers.filter((s) => s.staffType === typeFilter);
  }, [modeMembers, isStaffMode, typeFilter]);

  const departmentList = useMemo(() => {
    if (!db) return [];
    const activeDeptIds = new Set(
      tabMembers.map((m) => m.departmentId).filter((id): id is string => Boolean(id))
    );
    return db.departments.filter((d) => activeDeptIds.has(d.id));
  }, [db, tabMembers]);

  const filtered = useMemo(() => {
    return tabMembers
      .filter((s) => (deptFilter === 'ALL' ? true : s.departmentId === deptFilter))
      .filter((s) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.designation.toLowerCase().includes(q) ||
          (s.qualification ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  }, [tabMembers, search, deptFilter]);

  const showDeptFilter = departmentList.length > 0;

  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'হোম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <span className="text-foreground font-bold">
          {isStaffMode ? 'কর্মকর্তা ও কর্মচারী' : 'শিক্ষকমণ্ডলী ও প্রোফাইল'}
        </span>
      </nav>

      <PageHeader
        title={isStaffMode ? 'কর্মকর্তা ও কর্মচারীবৃন্দ' : 'শিক্ষকমণ্ডলী ও প্রোফাইল'}
        description={
          isStaffMode
            ? 'বিদ্যালয়ের প্রশাসনিক কর্মকর্তা, হিসাব, গ্রন্থাগার, ল্যাব ও সহায়ক কর্মীবৃন্দের তালিকা।'
            : 'অত্র বিদ্যালয়ের দক্ষ ও নিবেদিতপ্রাণ শিক্ষকমণ্ডলীর পরিচিতি ও একাডেমিক প্রোফাইল।'
        }
      />

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {isStaffMode && (
          <div>
            <SegmentedTabs
              value={typeFilter}
              onChange={(val) => setTypeFilter(val)}
              activeTone="primary"
              items={[
                {
                  value: 'ALL',
                  label: `সকল (${formatNumber(modeMembers.length, 'bn')})`,
                },
                {
                  value: StaffType.OFFICER,
                  label: `কর্মকর্তা (${formatNumber(officerCount, 'bn')})`,
                },
                {
                  value: StaffType.EMPLOYEE,
                  label: `কর্মচারী (${formatNumber(employeeCount, 'bn')})`,
                },
              ]}
            />
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative w-full sm:w-72 md:w-80">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={'নাম বা পদবি খুঁজুন...'}
              className="pl-9"
            />
          </div>
          {showDeptFilter && (
            <div className="w-full sm:w-60">
              <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                <option value="ALL">{'সকল বিভাগ'}</option>
                {departmentList.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </div>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={
            isStaffMode
              ? typeFilter === StaffType.OFFICER
                ? 'কোনো কর্মকর্তার তথ্য পাওয়া যায়নি'
                : typeFilter === StaffType.EMPLOYEE
                  ? 'কোনো কর্মচারীর তথ্য পাওয়া যায়নি'
                  : 'কোনো কর্মকর্তা বা কর্মচারীর তথ্য পাওয়া যায়নি'
              : 'কোনো শিক্ষকের তথ্য পাওয়া যায়নি'
          }
        />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {filtered.map((member) => {
            const dept = db.departments.find((d) => d.id === member.departmentId);
            const detailHref = isStaffMode ? `/about/staff/${member.id}` : `/about/teachers/${member.id}`;
            return (
              <Link
                key={member.id}
                href={detailHref}
                className="group bg-surface border border-border rounded-xl overflow-hidden flex flex-col justify-between hover:border-primary/45 transition-colors"
              >
                <div>
                  <div className="relative h-36 w-full overflow-hidden bg-surface-muted sm:h-auto sm:aspect-[4/4.2]">
                    <StaffPortrait
                      photo={member.photo}
                      name={member.name}
                      className="w-full h-full object-contain transition-transform duration-500 ease-out sm:object-cover sm:object-top sm:group-hover:scale-[1.03]"
                    />
                    {member.photo && dept && (
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 via-black/15 to-transparent pointer-events-none" />
                    )}
                    {dept && (
                      <span
                        className={`absolute bottom-2.5 left-3.5 text-sm font-semibold ${
                          member.photo ? 'text-white/95' : 'text-foreground'
                        }`}
                      >
                        {dept.name}
                      </span>
                    )}
                  </div>

                  <div className="p-2.5 sm:p-4 space-y-1.5">
                    {isStaffMode && (
                      <div className="pb-1">
                        <StatusBadge enumName="StaffType" value={member.staffType} />
                      </div>
                    )}
                    <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
                      {member.name}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-snug">
                      {member.designation}
                    </p>
                    {member.qualification && (
                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground pt-1">
                        <GraduationCap className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">{member.qualification}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-t border-border/70 flex items-center justify-between gap-1 px-2.5 pb-2.5 pt-2.5 text-xs font-semibold text-primary sm:px-4 sm:pb-3.5 sm:text-sm">
                  <span>{'বিস্তারিত প্রোফাইল'}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

