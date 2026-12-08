'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Save, Users, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useGetAuthProfileQuery } from '@/src/features/auth/api/auth.api';
import {
  useGetClassTeachersQuery,
  useGetCurrentAcademicYearQuery,
  useGetMyTeacherAssignmentsQuery,
  useGetSchoolClassesQuery,
} from '@/src/services/academic';
import {
  useGetAttendanceConfigsQuery,
  useGetDailyAttendanceQuery,
  useSaveAttendanceBatchMutation,
} from '@/src/features/attendance/api/attendance.api';
import { useAppSelector } from '@/src/store/hooks';
import {
  EmptyState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
} from '@/src/components/shared/Feedback';
import { Button, Card, FormField, Input, Select } from '@/src/components/ui/primitives';
import { formatNumber } from '@/src/lib/formatters';
import { ENUM_LABELS } from '@/src/lib/constants/enums';
import { localToday } from '@/src/lib/schoolDay';
import { AttendanceMethod, AttendanceStatus } from '@/src/types/enums';

export function TeacherAttendancePage() {
  const auth = useAppSelector((s) => s.auth);
  const { data: meData, isLoading: loadingMe } = useGetAuthProfileQuery();
  const { data: currentYear, isLoading: loadingYear } = useGetCurrentAcademicYearQuery();
  const academicYearId = currentYear?.id ?? '';

  const {
    data: myAssignments = [],
    isLoading: loadingAssignments,
    isError: errorAssignments,
  } = useGetMyTeacherAssignmentsQuery();
  const { data: allClasses = [], isLoading: loadingClasses } = useGetSchoolClassesQuery();
  const { data: classTeachers = [] } = useGetClassTeachersQuery(
    academicYearId ? { academicYearId } : undefined
  );
  const [saveBatch, { isLoading: saving }] = useSaveAttendanceBatchMutation();

  const staffId = meData?.staff?.id || auth.user?.staffId || myAssignments[0]?.staffId || '';

  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [date, setDate] = useState<string>(localToday);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});

  const classMap = useMemo(() => {
    const map = new Map<string, (typeof allClasses)[number]>();
    for (const c of allClasses) map.set(c.id, c);
    return map;
  }, [allClasses]);

  const mySections = useMemo(() => {
    const map = new Map<
      string,
      { sectionId: string; sectionName: string; classId: string; className: string; numericValue: number }
    >();

    for (const a of myAssignments) {
      if (!a.isActive || !a.sectionId) continue;
      if (academicYearId && a.academicYearId !== academicYearId) continue;
      if (!map.has(a.sectionId)) {
        const clsMeta = classMap.get(a.classId);
        map.set(a.sectionId, {
          sectionId: a.sectionId,
          sectionName: a.section?.name ?? '—',
          classId: a.classId,
          className: clsMeta?.nameBn || a.schoolClass?.nameBn || a.schoolClass?.name || 'শ্রেণি',
          numericValue: clsMeta?.numericValue ?? a.schoolClass?.numericValue ?? 99,
        });
      }
    }

    for (const ct of classTeachers) {
      if (ct.staffId !== staffId) continue;
      if (academicYearId && ct.academicYearId !== academicYearId) continue;
      const secId = ct.section?.id ?? ct.sectionId;
      if (!secId || map.has(secId)) continue;
      const clsId = ct.section?.classId ?? '';
      const clsMeta = classMap.get(clsId);
      map.set(secId, {
        sectionId: secId,
        sectionName: ct.section?.name ?? '—',
        classId: clsId,
        className:
          clsMeta?.nameBn ||
          ct.section?.schoolClass?.nameBn ||
          ct.section?.schoolClass?.name ||
          'শ্রেণি',
        numericValue: clsMeta?.numericValue ?? ct.section?.schoolClass?.numericValue ?? 99,
      });
    }

    return Array.from(map.values()).sort((a, b) => {
      if (a.numericValue !== b.numericValue) return a.numericValue - b.numericValue;
      return a.sectionName.localeCompare(b.sectionName);
    });
  }, [myAssignments, classTeachers, staffId, academicYearId, classMap]);

  const activeSection = useMemo(() => {
    if (mySections.length === 0) return null;
    if (selectedSectionId) {
      const found = mySections.find((s) => s.sectionId === selectedSectionId);
      if (found) return found;
    }
    return mySections[0] ?? null;
  }, [mySections, selectedSectionId]);

  const activeSectionId = activeSection?.sectionId ?? '';
  const activeClassId = activeSection?.classId ?? '';

  const { data: configsData } = useGetAttendanceConfigsQuery(
    { academicYearId },
    { skip: !academicYearId }
  );

  const {
    data: dailyData,
    isLoading: loadingDaily,
    isFetching: fetchingDaily,
    isError: errorDaily,
    refetch: refetchDaily,
  } = useGetDailyAttendanceQuery(
    {
      academicYearId,
      date,
      classId: activeClassId || undefined,
      sectionId: activeSectionId || undefined,
      limit: 500,
    },
    {
      skip: !academicYearId || !activeSectionId || !date,
      refetchOnMountOrArgChange: true,
    }
  );

  const isRfidPrimary = useMemo(() => {
    const cfg = configsData?.items?.find((c) => c.classId === activeClassId);
    return cfg?.method === AttendanceMethod.RFID;
  }, [configsData, activeClassId]);

  const students = useMemo(
    () => [...(dailyData?.items ?? [])].sort((a, b) => a.roll - b.roll),
    [dailyData]
  );

  const getStatus = (item: (typeof students)[number]): AttendanceStatus => {
    if (draftStatuses[item.studentEnrollmentId]) {
      return draftStatuses[item.studentEnrollmentId];
    }
    return item.attendance?.status ?? AttendanceStatus.PRESENT;
  };

  const liveCounts = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    for (const s of students) {
      const st = getStatus(s);
      if (st === AttendanceStatus.PRESENT) present += 1;
      else if (st === AttendanceStatus.LATE) late += 1;
      else if (st === AttendanceStatus.ABSENT) absent += 1;
    }
    return { total: students.length, present, late, absent };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, draftStatuses]);

  // Mirrors the server rules on POST /attendance/batch: no future dates, and
  // teachers cannot save on a closed day (weekly holiday / calendar holiday).
  const today = localToday();
  const isFutureDate = Boolean(date) && date > today;
  const isClosedDay = Boolean(dailyData?.isClosedDay);
  const saveBlocked = isFutureDate || isClosedDay;

  const handleSave = async () => {
    if (!academicYearId || students.length === 0 || saveBlocked) return;

    const entriesToSave = students
      .filter(
        (s) =>
          s.studentEnrollmentId in draftStatuses || !s.attendance
      )
      .map((s) => ({
        studentEnrollmentId: s.studentEnrollmentId,
        status: getStatus(s),
        method: AttendanceMethod.MANUAL,
      }));

    if (entriesToSave.length === 0) {
      toast.info('সংরক্ষণের জন্য কোনো নতুন বা পরিবর্তিত হাজিরা নেই।');
      return;
    }

    try {
      const res = await saveBatch({
        date,
        academicYearId,
        entries: entriesToSave,
      }).unwrap();
      await refetchDaily();
      setDraftStatuses({});
      toast.success(
        `${formatNumber(res.saved, 'bn')} জন শিক্ষার্থীর হাজিরা সংরক্ষিত হয়েছে। অনুপস্থিত SMS কিউ: ${formatNumber(res.smsQueued, 'bn')}`
      );
    } catch (err: unknown) {
      const e = err as {
        data?: { message?: string | string[] };
        message?: string;
      };
      const msg = e?.data?.message ?? e?.message;
      toast.error(
        Array.isArray(msg) ? msg.join(', ') : msg || 'হাজিরা সংরক্ষণ করা যায়নি'
      );
    }
  };

  if (loadingMe || loadingYear || loadingAssignments || loadingClasses) {
    return <LoadingSkeleton />;
  }

  if (errorAssignments) {
    return (
      <EmptyState
        title={'হাজিরার তথ্য লোড করা যায়নি'}
        description={'সার্ভার থেকে আপনার নির্ধারিত শাখার তথ্য আনতে সমস্যা হয়েছে। অনুগ্রহ করে রিফ্রেশ করুন।'}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={'দৈনিক হাজিরা গ্রহণ'}
        description={'নির্ধারিত শাখার হাজিরা নথিভুক্ত করুন; অনুপস্থিতিতে অভিভাবকের কাছে স্বয়ংক্রিয় SMS কিউ হবে'}
      />

      {mySections.length === 0 ? (
        <EmptyState
          title={'কোনো শাখা নির্ধারিত নেই'}
          description={'আপনাকে এখনো কোনো শ্রেণি বা শাখায় দায়িত্ব দেওয়া হয়নি।'}
        />
      ) : (
        <>
          {/* 4 Summary Cards First */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label={'মোট শিক্ষার্থী'}
              value={formatNumber(liveCounts.total, 'bn')}
              icon={<Users className="w-5 h-5" />}
            />
            <StatCard
              label={'উপস্থিত'}
              value={formatNumber(liveCounts.present, 'bn')}
              icon={<CheckCircle2 className="w-5 h-5" />}
              accent="success"
            />
            <StatCard
              label={'বিলম্ব'}
              value={formatNumber(liveCounts.late, 'bn')}
              icon={<Clock className="w-5 h-5" />}
              accent="warning"
            />
            <StatCard
              label={'অনুপস্থিত'}
              value={formatNumber(liveCounts.absent, 'bn')}
              icon={<XCircle className="w-5 h-5" />}
              accent="destructive"
            />
          </div>

          {isFutureDate && (
            <div className="p-3.5 rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 text-sm flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <p>{'আগামী তারিখের হাজিরা নেওয়া যায় না। আজকের বা আগের কোনো তারিখ নির্বাচন করুন।'}</p>
            </div>
          )}

          {!isFutureDate && dailyData?.isClosedDay && (
            <div className="p-3.5 rounded-[var(--radius)] border border-warning/40 bg-warning/10 text-sm flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <p>
                {`নির্বাচিত তারিখটি বিদ্যালয়ের ছুটির দিন / বন্ধ দিবস (${dailyData.closedReason || 'বন্ধ'})। এই দিনের হাজিরা সংরক্ষণ করা যাবে না।`}
              </p>
            </div>
          )}

          {isRfidPrimary && (
            <div className="p-3.5 rounded-[var(--radius)] border border-info/40 bg-info/10 text-sm flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-info shrink-0 mt-0.5" />
              <p>
                {'এই শ্রেণির জন্য প্রাথমিক হাজিরা পদ্ধতি RFID নির্ধারিত আছে। আপনি প্রয়োজনে ম্যানুয়াল ফলোব্যাক হিসেবে অনুপস্থিতি বা ছুটি হালনাগাদ করতে পারেন।'}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sticky Control Sidebar */}
            <Card className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-6 p-5 space-y-4">
              <FormField label={'শ্রেণি ও শাখা নির্বাচন করুন'}>
                <Select
                  id="teacher-attendance-section"
                  name="sectionId"
                  aria-label="শ্রেণি ও শাখা নির্বাচন করুন"
                  value={activeSectionId}
                  onChange={(e) => {
                    setSelectedSectionId(e.target.value);
                    setDraftStatuses({});
                  }}
                >
                  {mySections.map((sec) => (
                    <option key={sec.sectionId} value={sec.sectionId}>
                      {sec.className} ({sec.sectionName})
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={'তারিখ'}>
                <Input
                  id="teacher-attendance-date"
                  name="date"
                  type="date"
                  max={today}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setDraftStatuses({});
                  }}
                />
              </FormField>

              <div className="pt-2">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full"
                  disabled={saving || students.length === 0 || saveBlocked}
                  onClick={handleSave}
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'সংরক্ষণ হচ্ছে...' : 'হাজিরা সংরক্ষণ'}
                </Button>
              </div>
            </Card>

            {/* Right Main Attendance Table */}
            <div className="lg:col-span-8 xl:col-span-9">
              {loadingDaily || fetchingDaily ? (
                <LoadingSkeleton />
              ) : errorDaily ? (
                <EmptyState
                  title={'হাজিরা তালিকা লোড করা যায়নি'}
                  description={'সার্ভার থেকে এই শাখার দৈনিক হাজিরা আনতে সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।'}
                />
              ) : students.length === 0 ? (
                <EmptyState
                  title={'এই শাখায় কোনো সক্রিয় শিক্ষার্থী নেই'}
                  description={'নির্বাচিত শাখায় চলমান শিক্ষাবর্ষের কোনো ভর্তি করা শিক্ষার্থী পাওয়া যায়নি।'}
                />
              ) : (
                <Card className="overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-base">
                      <thead className="bg-muted/40 text-sm text-muted-foreground border-b border-border">
                        <tr>
                          <th className="px-4 py-3 text-left whitespace-nowrap">{'রোল'}</th>
                          <th className="px-4 py-3 text-left">{'শিক্ষার্থী'}</th>
                          <th className="px-4 py-3 text-left whitespace-nowrap">{'শাখা'}</th>
                          <th className="px-4 py-3 text-left">{'হাজিরার অবস্থা'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border tabular-nums">
                        {students.map((stu) => {
                          const status = getStatus(stu);
                          const secName = stu.sectionName || activeSection?.sectionName || '—';
                          return (
                            <tr key={stu.studentEnrollmentId} className="hover:bg-muted/20">
                              <td className="px-4 py-3 font-bold whitespace-nowrap">
                                {formatNumber(stu.roll, 'bn')}
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-medium">{stu.nameBn || stu.nameEn}</p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="font-medium text-sm text-foreground">
                                  {secName !== '—' ? `${secName} শাখা` : '—'}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-1.5">
                                  {[
                                    AttendanceStatus.PRESENT,
                                    AttendanceStatus.ABSENT,
                                    AttendanceStatus.LATE,
                                    AttendanceStatus.LEAVE,
                                  ].map((st) => (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() =>
                                        setDraftStatuses((prev) => ({
                                          ...prev,
                                          [stu.studentEnrollmentId]: st,
                                        }))
                                      }
                                      className={`px-2.5 py-1 rounded text-sm font-medium border cursor-pointer transition-colors ${
                                        status === st
                                          ? 'bg-primary text-primary-foreground border-primary'
                                          : 'bg-background border-border hover:bg-muted/50'
                                      }`}
                                    >
                                      {ENUM_LABELS.AttendanceStatus[st]?.bn ?? st}
                                    </button>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
