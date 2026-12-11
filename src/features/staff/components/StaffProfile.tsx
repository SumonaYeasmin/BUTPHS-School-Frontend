'use client';

import React from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CreditCard,
  Droplets,
  GraduationCap,
  Hash,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { ErrorState, LoadingSkeleton } from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { formatDateShort, formatNumber } from '@/src/lib/formatters';
import type { Staff } from '@/src/types/entities';
import {
  BloodGroup,
  Gender,
  Religion,
  StaffStatus,
  StaffType,
} from '@/src/types/enums';
import {
  resolveStaffPhotoUrl,
  useGetStaffProfileQuery,
  type StaffProfileData,
} from '../api/staff.api';
import { formatStaffAddress } from '../schemas';

type StaffProfileDetails = Staff & Partial<Pick<
  StaffProfileData, 'sectionClassTeachers' | 'teacherAssignments'
>> & {
  user?: { id: string; isActive: boolean; mustSetPassword?: boolean } | null;
  staffStructure?: { id: string; designation: string } | null;
};

function genderLabel(g?: Gender | null) {
  if (!g) return null;
  if (g === Gender.MALE) return 'পুরুষ';
  if (g === Gender.FEMALE) return 'নারী';
  return 'অন্যান্য';
}

function religionLabel(r?: Religion | null) {
  if (!r) return null;
  const map: Record<Religion, string> = {
    [Religion.ISLAM]: 'ইসলাম',
    [Religion.HINDUISM]: 'হিন্দু',
    [Religion.CHRISTIANITY]: 'খ্রিস্টান',
    [Religion.BUDDHISM]: 'বৌদ্ধ',
    [Religion.OTHER]: 'অন্যান্য',
  };
  return map[r] ?? r;
}

function bloodLabel(b?: BloodGroup | null) {
  return b ? b.replace('_POSITIVE', '+').replace('_NEGATIVE', '−') : null;
}

function DetailItem({
  icon: Icon,
  label,
  value,
  mono = false,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  const isEmpty = value === null || value === undefined || value === '';
  return (
    <div className="min-w-0 rounded-lg bg-surface border border-border/75 px-3 py-2 space-y-0.5">
      <dt className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
        {Icon && (
          <Icon className="w-4 h-4 shrink-0 text-primary/80" aria-hidden="true" />
        )}
        <span>{label}</span>
      </dt>
      <dd
        className={`text-base font-semibold leading-snug break-words ${
          isEmpty ? 'text-muted-foreground/70' : 'text-foreground'
        } ${mono ? 'font-mono tabular-nums' : ''}`}
      >
        {isEmpty ? '—' : value}
      </dd>
    </div>
  );
}

export function StaffProfile({ staffId }: { staffId: string }) {
  const {
    data: member,
    isLoading,
    error,
    refetch,
  } = useGetStaffProfileQuery(staffId);

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error || !member) {
    return (
      <ErrorState
        message={'স্টাফ প্রোফাইল লোড করা যায়নি।'}
        onRetry={refetch}
      />
    );
  }

  return <StaffProfileView staff={member} />;
}

export function StaffProfileView({
  staff,
  actions,
  showTeachingDuties = true,
}: {
  staff: StaffProfileDetails;
  actions?: React.ReactNode;
  showTeachingDuties?: boolean;
}) {
  const numLocale = 'bn';
  const photoUrl = resolveStaffPhotoUrl(staff.photo);
  const displayName = staff.nameBn || staff.name;

  const portalStatusLabel = staff.user
    ? !staff.user.isActive
      ? 'বন্ধ রয়েছে'
      : staff.user.mustSetPassword
        ? 'পাসওয়ার্ড সেট বাকি'
        : 'সক্রিয়'
    : staff.userId
      ? 'সক্রিয় / যুক্ত'
      : 'তৈরি করা হয়নি';

  const classDuties = staff.sectionClassTeachers ?? [];
  const subjects = staff.teacherAssignments ?? [];
  const showTeachingSection =
    showTeachingDuties &&
    (staff.staffType === StaffType.TEACHER ||
      classDuties.length > 0 ||
      subjects.length > 0);

  return (
    <div className="space-y-4">
      {/* Compact Hero Identity Card */}
      <section className="rounded-2xl border border-border bg-gradient-to-br from-surface-muted/60 via-surface to-surface p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-24 sm:w-28 aspect-[7/9] rounded-none border-2 border-white bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-md ring-1 ring-border">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <User
                className="w-8 h-8 text-muted-foreground"
                aria-hidden="true"
              />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight break-words">
                {displayName}
              </h2>
              <p className="text-base font-medium text-primary">
                {staff.designation}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge enumName="StaffType" value={staff.staffType} />
              <StatusBadge enumName="StaffStatus" value={staff.status} />
              <StatusBadge
                enumName="EmploymentType"
                value={staff.employmentType}
              />
              {staff.employeeId && (
                <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold px-2.5 py-0.5 rounded-full bg-surface border border-border text-foreground">
                  <Hash
                    className="w-3.5 h-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {staff.employeeId}
                </span>
              )}
              {staff.isMpo && (
                <span className="inline-flex items-center text-sm font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
                  {'এমপিওভুক্ত'}
                </span>
              )}
            </div>

            {(staff.phone || staff.email) && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm sm:text-base text-muted-foreground">
                {staff.phone && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Phone
                      className="w-4 h-4 text-primary/80"
                      aria-hidden="true"
                    />
                    <span>{staff.phone}</span>
                  </span>
                )}
                {staff.email && (
                  <span className="inline-flex items-center gap-1.5 break-all">
                    <Mail
                      className="w-4 h-4 text-primary/80"
                      aria-hidden="true"
                    />
                    <span>{staff.email}</span>
                  </span>
                )}
              </div>
            )}
          </div>
          {actions && <div className="shrink-0 sm:self-start">{actions}</div>}
        </div>
      </section>

      {/* Side-by-Side Institutional & Personal Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Institutional + Teaching Duties */}
        <div className="lg:col-span-5 space-y-4">
          <section className="rounded-2xl border border-border bg-surface-muted/30 p-4 space-y-3">
            <div className="flex items-center gap-2 text-base font-bold text-foreground">
              <Briefcase className="w-4 h-4 text-primary" aria-hidden="true" />
              <h3>{'প্রাতিষ্ঠানিক ও চাকরি সংক্রান্ত তথ্য'}</h3>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <DetailItem
                icon={GraduationCap}
                label={'শিক্ষাগত যোগ্যতা'}
                value={staff.qualification}
              />
              <DetailItem
                icon={Building2}
                label={'বিভাগ / শাখা'}
                value={staff.department?.name}
              />
              <DetailItem
                icon={Briefcase}
                label="অনুমোদিত পদ"
                value={staff.staffStructure?.designation}
              />
              <DetailItem
                icon={Hash}
                label="ওয়েবসাইট প্রদর্শন ক্রম"
                value={formatNumber(staff.displayOrder, numLocale)}
              />
              <DetailItem
                icon={Calendar}
                label={'যোগদানের তারিখ'}
                value={
                  staff.joiningDate
                    ? formatDateShort(staff.joiningDate, numLocale)
                    : null
                }
              />
              <DetailItem
                icon={Hash}
                label={'স্টাফ আইডি'}
                value={staff.employeeId}
              />
              <DetailItem
                icon={ShieldCheck}
                label={'পোর্টাল অ্যাকাউন্ট'}
                value={portalStatusLabel}
              />
              <DetailItem
                icon={ShieldCheck}
                label={'এমপিও (MPO)'}
                value={staff.isMpo ? 'এমপিওভুক্ত' : 'নন-এমপিও'}
              />
              {staff.isMpo && (
                <DetailItem
                  icon={Hash}
                  label={'এমপিও ইনডেক্স নম্বর'}
                  value={staff.mpoIndexNo}
                />
              )}
              {(staff.status !== StaffStatus.ACTIVE || staff.leavingDate) && (
                <DetailItem
                  icon={Calendar}
                  label={'বিদায় / অবসরের তারিখ'}
                  value={
                    staff.leavingDate
                      ? formatDateShort(staff.leavingDate, numLocale)
                      : null
                  }
                />
              )}
            </dl>
          </section>

          {showTeachingSection && (
            <section className="rounded-2xl border border-border bg-surface-muted/30 p-4 space-y-3">
              <div className="flex items-center gap-2 text-base font-bold text-foreground">
                <BookOpen className="w-4 h-4 text-primary" aria-hidden="true" />
                <h3>{'এই শিক্ষাবর্ষের শ্রেণি ও বিষয় দায়িত্ব'}</h3>
              </div>

              {classDuties.length === 0 && subjects.length === 0 ? (
                <div className="rounded-lg bg-surface border border-border/75 px-3 py-2.5 text-sm sm:text-base text-muted-foreground">
                  {'চলতি শিক্ষাবর্ষে এখনো কোনো শ্রেণি শিক্ষক বা বিষয় দায়িত্ব বণ্টন করা হয়নি।'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {classDuties.map((duty) => (
                    <div
                      key={duty.id}
                      className="rounded-lg bg-surface border border-border/75 px-3 py-2 space-y-0.5"
                    >
                      <p className="text-sm font-medium text-primary">
                        {'শ্রেণি শিক্ষক'}
                      </p>
                      <p className="text-base font-semibold text-foreground">
                        {`${duty.section.schoolClass.name} · শাখা ${duty.section.name}`}
                      </p>
                    </div>
                  ))}
                  {subjects.map((duty) => (
                    <div
                      key={duty.id}
                      className="rounded-lg bg-surface border border-border/75 px-3 py-2 space-y-0.5"
                    >
                      <p className="text-sm font-medium text-muted-foreground">
                        {'নির্ধারিত বিষয়'}
                      </p>
                      <p className="text-base font-semibold text-foreground">
                        {duty.classSubject.subject.name}
                        {duty.section?.name
                          ? ` · শাখা ${duty.section.name}`
                          : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right Column: Personal & Contact */}
        <section className="lg:col-span-7 rounded-2xl border border-border bg-surface-muted/30 p-4 space-y-3">
          <div className="flex items-center gap-2 text-base font-bold text-foreground">
            <User className="w-4 h-4 text-primary" aria-hidden="true" />
            <h3>{'ব্যক্তিগত ও যোগাযোগের তথ্য'}</h3>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <DetailItem
              icon={Phone}
              label={'মোবাইল নম্বর'}
              value={staff.phone}
              mono
            />
            <DetailItem icon={Mail} label={'ইমেইল'} value={staff.email} />
            <DetailItem
              icon={Phone}
              label={'জরুরি যোগাযোগ'}
              value={staff.emergencyContact}
              mono
            />
            <DetailItem
              icon={CreditCard}
              label={'জাতীয় পরিচয়পত্র (NID)'}
              value={staff.nid}
              mono
            />
            <DetailItem
              icon={Calendar}
              label={'জন্ম তারিখ'}
              value={
                staff.dateOfBirth
                  ? formatDateShort(staff.dateOfBirth, numLocale)
                  : null
              }
            />
            <DetailItem
              icon={Droplets}
              label={'রক্তের গ্রুপ'}
              value={bloodLabel(staff.bloodGroup)}
            />
            <DetailItem label={'লিঙ্গ'} value={genderLabel(staff.gender)} />
            <DetailItem label={'ধর্ম'} value={religionLabel(staff.religion)} />
            <DetailItem label={'পিতার নাম'} value={staff.fatherName} />
            <DetailItem label={'মাতার নাম'} value={staff.motherName} />
          </dl>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <DetailItem
              icon={MapPin}
              label={'বর্তমান ঠিকানা'}
              value={formatStaffAddress(staff.presentAddress)}
            />
            <DetailItem
              icon={MapPin}
              label={'স্থায়ী ঠিকানা'}
              value={formatStaffAddress(staff.permanentAddress)}
            />
          </dl>
        </section>
      </div>
    </div>
  );
}
