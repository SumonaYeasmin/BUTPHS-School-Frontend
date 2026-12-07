'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  Phone,
  Search,
} from 'lucide-react';
import { useGetAuthProfileQuery } from '@/src/features/auth/api/auth.api';
import {
  useGetClassTeachersQuery,
  useGetCurrentAcademicYearQuery,
  useGetMyTeacherAssignmentsQuery,
  useGetSchoolClassesQuery,
} from '@/src/services/academic';
import { useAppSelector } from '@/src/store/hooks';
import {
  useGetEnrollmentsQuery,
  useGetStudentByIdQuery,
} from '@/src/features/students/api/students.api';
import {
  EmptyState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import {
  Button,
  Card,
  FormField,
  Input,
  Modal,
  Select,
} from '@/src/components/ui/primitives';
import { formatDateShort, formatNumber } from '@/src/lib/formatters';
import { ENUM_LABELS, getEnumMeta } from '@/src/lib/constants/enums';
import { EnrollmentStatus, Gender } from '@/src/types/enums';
import { BLOOD_LABEL, studentInitials } from '@/src/features/students/components/admin/studentShared';

function computeAgeLabelBn(dob: string | null | undefined): string {
  if (!dob) return '';
  const [by, bm, bd] = dob.slice(0, 10).split('-').map(Number);
  if (!by || !bm || !bd) return '';
  const now = new Date();
  let years = now.getFullYear() - by;
  let months = now.getMonth() + 1 - bm;
  if (now.getDate() < bd) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return '';
  return `${formatNumber(years, 'bn')} বছর ${formatNumber(months, 'bn')} মাস`;
}

type EnrichedEnrollmentStudent = {
  id: string;
  studentId: string;
  nameEn: string;
  nameBn?: string | null;
  gender?: string;
  status: string;
  parents?: Array<{
    isPrimary?: boolean;
    relationship?: string;
    parent?: {
      name?: string;
      nameBn?: string | null;
      phone?: string | null;
    };
  }>;
};

type TeacherStudentRow = {
  enrollmentId: string;
  studentUuid: string;
  classId: string;
  sectionId: string;
  roll: number;
  numericValue: number;
  className: string;
  sectionName: string;
  groupName: string | null;
  optionalSubjectName: string | null;
  studentId: string;
  nameEn: string;
  nameBn: string | null;
  status: string;
  guardianName: string | null;
  guardianPhone: string | null;
};

export function TeacherStudentsPage() {
  const auth = useAppSelector((s) => s.auth);
  const { data: meData } = useGetAuthProfileQuery();
  const { data: currentYear } = useGetCurrentAcademicYearQuery();
  const {
    data: myAssignments = [],
    isLoading: loadingAssignments,
    isError: errorAssignments,
  } = useGetMyTeacherAssignmentsQuery();
  const { data: allClasses = [], isLoading: loadingClasses } =
    useGetSchoolClassesQuery();
  const { data: classTeachers = [] } = useGetClassTeachersQuery(
    currentYear?.id ? { academicYearId: currentYear.id } : undefined
  );
  const {
    data: enrollments = [],
    isLoading: loadingEnrollments,
    isError: errorEnrollments,
  } = useGetEnrollmentsQuery(
    currentYear?.id ? { academicYearId: currentYear.id } : undefined
  );

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [selectedRow, setSelectedRow] = useState<TeacherStudentRow | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const copyText = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
      setCopiedText(text);
      setTimeout(() => setCopiedText((prev) => (prev === text ? null : prev)), 1500);
    }
  };

  const { data: studentDetail, isFetching: loadingDetail } =
    useGetStudentByIdQuery(selectedRow?.studentUuid ?? '', {
      skip: !selectedRow?.studentUuid,
    });

  const activeAssignments = useMemo(
    () =>
      myAssignments.filter(
        (a) =>
          a.isActive &&
          (!currentYear?.id || a.academicYearId === currentYear.id)
      ),
    [myAssignments, currentYear?.id]
  );

  const teacherStaffId =
    meData?.staff?.id || auth.user?.staffId || activeAssignments[0]?.staffId || '';

  const mySections = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        classId: string;
        className: string;
        numericValue: number;
      }
    >();
    for (const a of activeAssignments) {
      if (!map.has(a.sectionId)) {
        const cls = allClasses.find((c) => c.id === a.classId);
        map.set(a.sectionId, {
          id: a.sectionId,
          name: a.section?.name || '—',
          classId: a.classId,
          className:
            cls?.nameBn || a.schoolClass?.nameBn || a.schoolClass?.name || 'শ্রেণি',
          numericValue: cls?.numericValue ?? a.schoolClass?.numericValue ?? 99,
        });
      }
    }
    if (teacherStaffId) {
      for (const ct of classTeachers) {
        if (
          ct.staffId !== teacherStaffId ||
          (currentYear?.id && ct.academicYearId !== currentYear.id) ||
          map.has(ct.sectionId)
        ) {
          continue;
        }
        const cId = ct.section?.classId ?? '';
        const cls = allClasses.find((c) => c.id === cId);
        map.set(ct.sectionId, {
          id: ct.sectionId,
          name: ct.section?.name || '—',
          classId: cId,
          className:
            cls?.nameBn ||
            ct.section?.schoolClass?.nameBn ||
            ct.section?.schoolClass?.name ||
            'শ্রেণি',
          numericValue:
            cls?.numericValue ?? ct.section?.schoolClass?.numericValue ?? 99,
        });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => a.numericValue - b.numericValue || a.name.localeCompare(b.name)
    );
  }, [activeAssignments, classTeachers, teacherStaffId, currentYear?.id, allClasses]);

  const classOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; numericValue: number }>();
    for (const s of mySections) {
      if (!map.has(s.classId)) {
        map.set(s.classId, {
          id: s.classId,
          name: s.className,
          numericValue: s.numericValue,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.numericValue - b.numericValue);
  }, [mySections]);

  const sectionOptions = useMemo(() => {
    const names = new Set<string>();
    for (const s of mySections) {
      if (classFilter === 'ALL' || s.classId === classFilter) {
        names.add(s.name);
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [mySections, classFilter]);

  const mySectionIds = useMemo(
    () => new Set(mySections.map((s) => s.id)),
    [mySections]
  );

  const myRows = useMemo<TeacherStudentRow[]>(() => {
    return enrollments
      .filter(
        (e) =>
          e.status === EnrollmentStatus.ACTIVE &&
          (!currentYear?.id || e.academicYearId === currentYear.id) &&
          mySectionIds.has(e.sectionId)
      )
      .map((e) => {
        const ext = e as typeof e & {
          student?: EnrichedEnrollmentStudent;
          schoolClass?: { name?: string; nameBn?: string | null; numericValue?: number };
          section?: { name?: string };
          group?: { name?: string; nameBn?: string | null } | null;
          optionalClassSubject?: {
            subject?: { name?: string; nameBn?: string | null } | null;
          } | null;
        };
        const stu = ext.student;
        const secMeta = mySections.find((s) => s.id === e.sectionId);
        const primaryLink =
          stu?.parents?.find((p) => p.isPrimary) ?? stu?.parents?.[0];
        return {
          enrollmentId: e.id,
          studentUuid: stu?.id ?? e.studentId,
          classId: e.classId,
          sectionId: e.sectionId,
          roll: e.roll,
          numericValue:
            ext.schoolClass?.numericValue ?? secMeta?.numericValue ?? 99,
          className:
            ext.schoolClass?.nameBn ||
            ext.schoolClass?.name ||
            secMeta?.className ||
            'শ্রেণি',
          sectionName: ext.section?.name || secMeta?.name || '—',
          groupName: ext.group ? ext.group.nameBn || ext.group.name || null : null,
          optionalSubjectName: ext.optionalClassSubject?.subject
            ? ext.optionalClassSubject.subject.nameBn ||
              ext.optionalClassSubject.subject.name ||
              null
            : null,
          studentId: stu?.studentId ?? '—',
          nameEn: stu?.nameEn ?? '—',
          nameBn: stu?.nameBn ?? null,
          status: stu?.status ?? 'ACTIVE',
          guardianName:
            primaryLink?.parent?.nameBn || primaryLink?.parent?.name || null,
          guardianPhone: primaryLink?.parent?.phone || null,
        };
      })
      .sort(
        (a, b) =>
          a.numericValue - b.numericValue ||
          a.sectionName.localeCompare(b.sectionName) ||
          a.roll - b.roll
      );
  }, [enrollments, mySectionIds, mySections, currentYear?.id]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myRows.filter((r) => {
      if (classFilter !== 'ALL' && r.classId !== classFilter) return false;
      if (sectionFilter !== 'ALL' && r.sectionName !== sectionFilter) return false;
      if (q) {
        const hay = `${r.nameEn} ${r.nameBn ?? ''} ${r.studentId} ${r.roll}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [myRows, classFilter, sectionFilter, search]);

  if (loadingAssignments || loadingClasses || loadingEnrollments) {
    return <LoadingSkeleton rows={6} />;
  }

  if (errorAssignments || errorEnrollments) {
    return (
      <EmptyState
        title={'শিক্ষার্থীদের তালিকা লোড করা যায়নি'}
        description={'ডাটা লোড করার সময় সমস্যা হয়েছে। অনুগ্রহ করে পেজটি রিফ্রেশ করুন।'}
      />
    );
  }

  const detailStu = studentDetail as
    | (typeof studentDetail & {
        religion?: string | null;
        bloodGroup?: string | null;
        dateOfBirth?: string | null;
        gender?: string | null;
        birthCertificateNo?: string | null;
        boardRegistrationNo?: string | null;
        admissionDate?: string | null;
        previousSchoolName?: string | null;
        previousGpa?: number | null;
        presentAddress?: string | null;
        permanentAddress?: string | null;
        parents?: Array<{
          id: string;
          relationship: string;
          isPrimary?: boolean;
          isSmsReceiver?: boolean;
          parent?: {
            id?: string;
            name?: string;
            nameBn?: string | null;
            phone?: string | null;
            occupation?: string | null;
          } | null;
        }>;
      })
    | undefined;

  const detailBloodLabel = detailStu?.bloodGroup
    ? BLOOD_LABEL[detailStu.bloodGroup] ?? detailStu.bloodGroup
    : null;
  const detailAgeText = computeAgeLabelBn(detailStu?.dateOfBirth);
  const detailReligionLabel = detailStu?.religion
    ? getEnumMeta('Religion', detailStu.religion).bn
    : '—';
  const detailGuardians = detailStu?.parents ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={'আমার নির্ধারিত শিক্ষার্থী'}
        description={'শুধুমাত্র আপনার পাঠদানকৃত শাখাসমূহের সক্রিয় শিক্ষার্থীদের তালিকা'}
      />

      {/* Filter & Dynamic Count Bar */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full sm:w-56">
              <FormField label={'শিক্ষার্থী খুঁজুন (নাম বা রোল)'}>
                <div className="relative">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="teacher-students-search"
                    name="search"
                    className="pl-9"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={'নাম বা রোল...'}
                  />
                </div>
              </FormField>
            </div>

            <div className="w-full sm:w-44">
              <FormField label={'শ্রেণি'}>
                <Select
                  id="teacher-students-class"
                  name="classId"
                  aria-label="শ্রেণি"
                  value={classFilter}
                  onChange={(e) => {
                    setClassFilter(e.target.value);
                    setSectionFilter('ALL');
                  }}
                >
                  <option value="ALL">{'সকল শ্রেণি'}</option>
                  {classOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="w-full sm:w-36">
              <FormField label={'শাখা'}>
                <Select
                  id="teacher-students-section"
                  name="sectionName"
                  aria-label="শাখা"
                  value={sectionFilter}
                  onChange={(e) => setSectionFilter(e.target.value)}
                >
                  <option value="ALL">{'সকল শাখা'}</option>
                  {sectionOptions.map((secName) => (
                    <option key={secName} value={secName}>
                      {`শাখা ${secName}`}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
          </div>

          <div className="shrink-0 text-left lg:ml-auto lg:pl-4">
            <p className="text-sm font-bold text-primary">
              {'মোট শিক্ষার্থী'}
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-primary leading-tight mt-0.5">
              {formatNumber(filteredRows.length, 'bn')}{' '}
              <span className="text-base font-semibold text-primary/80">{'জন'}</span>
            </p>
          </div>
        </div>
      </Card>

      {/* Students Table */}
      <Card className="overflow-hidden">
        {myRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={'কোনো শিক্ষার্থী পাওয়া যায়নি'}
              description={'আপনার নির্ধারিত শাখাসমূহে এখনো কোনো সক্রিয় শিক্ষার্থী ভর্তি নেই।'}
            />
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={'ফিল্টারের সাথে কোনো শিক্ষার্থী মেলেনি'}
              description={'অনুগ্রহ করে শ্রেণি, শাখা বা অনুসন্ধান শব্দ পরিবর্তন করে চেষ্টা করুন।'}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-base">
              <thead className="bg-surface-muted/70 text-sm text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-center w-20">{'রোল'}</th>
                  <th className="px-4 py-3 text-left">{'শিক্ষার্থীর নাম'}</th>
                  <th className="px-4 py-3 text-left">{'শ্রেণি ও শাখা'}</th>
                  <th className="px-4 py-3 text-left">{'অভিভাবক ও ফোন'}</th>
                  <th className="px-4 py-3 text-center">{'অবস্থা'}</th>
                  <th className="px-4 py-3 text-right">{'কার্যক্রম'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {filteredRows.map((row) => {
                  const displayName = row.nameBn || row.nameEn;
                  return (
                    <tr
                      key={row.enrollmentId}
                      className="hover:bg-surface-muted/40 transition-colors"
                    >
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center justify-center min-w-[2.5rem] px-2.5 py-1 rounded-md bg-surface-muted font-extrabold text-base text-foreground">
                          {formatNumber(row.roll, 'bn')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                            {studentInitials(row.nameEn)}
                          </div>
                          <div>
                            <p className="font-semibold text-foreground">{displayName}</p>
                            {row.groupName && (
                              <span className="inline-block mt-0.5 text-xs font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                                {row.groupName}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground">
                        {`${row.className} (${row.sectionName})`}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <p className="font-medium text-foreground">
                          {row.guardianName || '—'}
                        </p>
                        {row.guardianPhone ? (
                          <a
                            href={`tel:${row.guardianPhone}`}
                            className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-0.5"
                          >
                            <Phone className="w-3 h-3" />
                            {row.guardianPhone}
                          </a>
                        ) : (
                          <p className="text-sm text-muted-foreground">—</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge enumName="StudentStatus" value={row.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedRow(row)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {'বিস্তারিত'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Read-only Student Profile Modal */}
      <Modal
        open={!!selectedRow}
        onClose={() => setSelectedRow(null)}
        title={'শিক্ষার্থীর বিস্তারিত তথ্য'}
        maxWidth="max-w-5xl"
      >
        {selectedRow && (
          <div className="space-y-5">
            {/* Profile Header Card */}
            <div className="flex flex-wrap items-center gap-4 p-4 sm:p-5 rounded-xl bg-surface-muted/40 border border-border">
              <div className="w-14 h-14 rounded-xl bg-primary/10 text-primary font-extrabold text-lg flex items-center justify-center shrink-0">
                {studentInitials(selectedRow.nameEn)}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-xl font-bold text-foreground truncate">
                    {selectedRow.nameBn || selectedRow.nameEn}
                  </h3>
                  <StatusBadge enumName="StudentStatus" value={selectedRow.status} />
                </div>
                {selectedRow.nameEn && (
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                    {selectedRow.nameEn}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-foreground/90 pt-0.5 tabular-nums">
                  <span className="inline-flex items-center gap-1 font-mono font-semibold">
                    {selectedRow.studentId}
                    {selectedRow.studentId !== '—' && (
                      <button
                        type="button"
                        onClick={() => copyText(selectedRow.studentId)}
                        className="text-muted-foreground hover:text-foreground cursor-pointer"
                        aria-label={'আইডি কপি করুন'}
                      >
                        {copiedText === selectedRow.studentId ? (
                          <Check className="w-3.5 h-3.5 text-success" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </span>
                  <span className="text-muted-foreground">·</span>
                  <span>{`${selectedRow.className} (${selectedRow.sectionName})`}</span>
                  <span className="text-muted-foreground">·</span>
                  <span>{`রোল ${formatNumber(selectedRow.roll, 'bn')}`}</span>
                  {detailBloodLabel && (
                    <>
                      <span className="text-muted-foreground">·</span>
                      <span>{`রক্তের গ্রুপ: ${detailBloodLabel}`}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {loadingDetail ? (
              <LoadingSkeleton rows={5} />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
                {/* Left 2 Columns: Personal & Registration Info */}
                <Card className="lg:col-span-2 p-5 sm:p-6 space-y-5">
                  <h4 className="text-base font-bold text-foreground">
                    {'ব্যক্তিগত ও নিবন্ধন তথ্য'}
                  </h4>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {'জন্ম তারিখ ও বয়স'}
                      </dt>
                      <dd className="mt-1 text-base font-semibold text-foreground tabular-nums">
                        {detailStu?.dateOfBirth
                          ? `${formatDateShort(detailStu.dateOfBirth, 'bn')}${
                              detailAgeText ? ` (${detailAgeText})` : ''
                            }`
                          : '—'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {'লিঙ্গ ও ধর্ম'}
                      </dt>
                      <dd className="mt-1 text-base font-semibold text-foreground">
                        {detailStu?.gender === Gender.MALE
                          ? 'ছাত্র'
                          : detailStu?.gender === Gender.FEMALE
                            ? 'ছাত্রী'
                            : '—'}{' '}
                        · {detailReligionLabel}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {'জন্ম নিবন্ধন নম্বর (BRN)'}
                      </dt>
                      <dd className="mt-1 flex items-center gap-1.5 font-mono text-base font-medium text-foreground">
                        <span>{detailStu?.birthCertificateNo || '—'}</span>
                        {detailStu?.birthCertificateNo && (
                          <button
                            type="button"
                            onClick={() => copyText(detailStu.birthCertificateNo!)}
                            className="text-muted-foreground hover:text-foreground cursor-pointer"
                            aria-label={'কপি করুন'}
                          >
                            {copiedText === detailStu.birthCertificateNo ? (
                              <Check className="w-3.5 h-3.5 text-success" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {'বোর্ড রেজিস্ট্রেশন নম্বর'}
                      </dt>
                      <dd className="mt-1 flex items-center gap-1.5 font-mono text-base font-medium text-foreground">
                        <span>{detailStu?.boardRegistrationNo || '—'}</span>
                        {detailStu?.boardRegistrationNo && (
                          <button
                            type="button"
                            onClick={() => copyText(detailStu.boardRegistrationNo!)}
                            className="text-muted-foreground hover:text-foreground cursor-pointer"
                            aria-label={'কপি করুন'}
                          >
                            {copiedText === detailStu.boardRegistrationNo ? (
                              <Check className="w-3.5 h-3.5 text-success" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {'ভর্তির তারিখ'}
                      </dt>
                      <dd className="mt-1 text-base font-semibold text-foreground tabular-nums">
                        {detailStu?.admissionDate
                          ? formatDateShort(detailStu.admissionDate, 'bn')
                          : '—'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {'পূর্বের শিক্ষাপ্রতিষ্ঠান ও জিপিএ'}
                      </dt>
                      <dd className="mt-1 text-base font-semibold text-foreground">
                        {detailStu?.previousSchoolName || '—'}
                        {detailStu?.previousGpa
                          ? ` · GPA ${formatNumber(detailStu.previousGpa, 'bn')}`
                          : ''}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {'বিভাগ'}
                      </dt>
                      <dd className="mt-1 text-base font-semibold text-foreground">
                        {selectedRow.groupName || 'সাধারণ'}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-sm text-muted-foreground">
                        {'৪র্থ / ঐচ্ছিক বিষয়'}
                      </dt>
                      <dd className="mt-1 text-base font-semibold text-foreground">
                        {selectedRow.optionalSubjectName || '—'}
                      </dd>
                    </div>

                    <div className="sm:col-span-2">
                      <dt className="text-sm text-muted-foreground">
                        {'বর্তমান ঠিকানা'}
                      </dt>
                      <dd className="mt-1 text-base font-semibold text-foreground">
                        {detailStu?.presentAddress || '—'}
                      </dd>
                    </div>

                    <div className="sm:col-span-2">
                      <dt className="text-sm text-muted-foreground">
                        {'স্থায়ী ঠিকানা'}
                      </dt>
                      <dd className="mt-1 text-base font-semibold text-foreground">
                        {detailStu?.permanentAddress || detailStu?.presentAddress || '—'}
                      </dd>
                    </div>
                  </dl>
                </Card>

                {/* Right Column: Guardians & Contact */}
                <Card className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-foreground">
                      {'অভিভাবক ও যোগাযোগ'}
                    </h4>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {formatNumber(detailGuardians.length || (selectedRow.guardianName ? 1 : 0), 'bn')} {'জন'}
                    </span>
                  </div>

                  {detailGuardians.length === 0 ? (
                    selectedRow.guardianName || selectedRow.guardianPhone ? (
                      <div className="space-y-1.5">
                        <p className="font-semibold text-base text-foreground">
                          {selectedRow.guardianName || '—'}
                        </p>
                        {selectedRow.guardianPhone && (
                          <a
                            href={`tel:${selectedRow.guardianPhone}`}
                            className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-primary hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{selectedRow.guardianPhone}</span>
                          </a>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {'কোনো অভিভাবক সংযুক্ত করা হয়নি।'}
                      </p>
                    )
                  ) : (
                    <div className="divide-y divide-border">
                      {detailGuardians.map((link) => {
                        const parent = link.parent;
                        if (!parent) return null;
                        const cleanPhone =
                          parent.phone && !parent.phone.startsWith('unused-')
                            ? parent.phone
                            : null;
                        const relMeta = getEnumMeta('RelationshipType', link.relationship);
                        return (
                          <div key={link.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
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
                              <span className="text-sm text-muted-foreground shrink-0">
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

                            {(link.isPrimary || link.isSmsReceiver || parent.occupation) && (
                              <p className="text-sm text-muted-foreground">
                                {[
                                  link.isPrimary ? 'প্রধান অভিভাবক' : null,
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
            )}

            <div className="flex justify-end pt-3 border-t border-border">
              <Button variant="outline" size="sm" onClick={() => setSelectedRow(null)}>
                {'বন্ধ করুন'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
