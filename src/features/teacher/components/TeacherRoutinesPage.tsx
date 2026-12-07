'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, Clock, DoorOpen, Layers, Printer } from 'lucide-react';
import { useLiveSchoolProfile } from '@/src/features/institution/hooks/useSchoolProfile';
import { useGetAuthProfileQuery } from '@/src/features/auth/api/auth.api';
import {
  useGetAcademicGroupsQuery,
  useGetCurrentAcademicYearQuery,
  useGetMyTeacherAssignmentsQuery,
  useGetSchoolClassesQuery,
  useGetTeacherWeeklyRoutineQuery,
  type TeacherWeeklyRoutineClass,
} from '@/src/services/academic';
import { useAppSelector } from '@/src/store/hooks';
import {
  EmptyState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { Button, Card, FormField, Modal, Select } from '@/src/components/ui/primitives';
import { FormalExamDocumentShell } from '@/src/components/print/ExamPrintDocuments';
import { getTodayWeekDay, PERIOD_META, SCHOOL_DAYS } from '@/src/lib/classRoutine';
import { formatNumber } from '@/src/lib/formatters';
import { cn, triggerPrint } from '@/src/lib/utils/cn';
import { ENUM_LABELS } from '@/src/lib/constants/enums';
import { WeekDay } from '@/src/types/enums';

const TEACHER_WEEK_DAYS: readonly WeekDay[] = [
  WeekDay.SATURDAY,
  ...SCHOOL_DAYS,
];

type PeriodColumnMeta = {
  period: number;
  labelBn: string;
  timeBn: string | null;
};

function groupClassesByPeriod(classes: TeacherWeeklyRoutineClass[]) {
  const byPeriod = new Map<number, TeacherWeeklyRoutineClass[]>();
  for (const item of classes) {
    const list = byPeriod.get(item.periodNumber) ?? [];
    list.push(item);
    byPeriod.set(item.periodNumber, list);
  }
  return byPeriod;
}

export function TeacherRoutinesPage() {
  const auth = useAppSelector((s) => s.auth);
  const schoolProfile = useLiveSchoolProfile();
  const { data: meData, isLoading: loadingMe } = useGetAuthProfileQuery();
  const { data: currentYear } = useGetCurrentAcademicYearQuery();
  const {
    data: myAssignments = [],
    isLoading: loadingAssignments,
    isError: errorAssignments,
  } = useGetMyTeacherAssignmentsQuery();
  const { data: allClasses = [] } = useGetSchoolClassesQuery();
  const { data: academicGroups = [] } = useGetAcademicGroupsQuery();

  const staffId = meData?.staff?.id || auth.user?.staffId || myAssignments[0]?.staffId || '';

  const {
    data: routineData,
    isLoading: loadingRoutine,
    isFetching: fetchingRoutine,
    isError: errorRoutine,
  } = useGetTeacherWeeklyRoutineQuery(
    { staffId, academicYearId: currentYear?.id },
    { skip: !staffId }
  );

  const [dayFilter, setDayFilter] = useState<'ALL' | WeekDay>('ALL');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const todayDay = getTodayWeekDay();

  const scheduleByDay = useMemo(() => {
    const rawSchedule = routineData?.weeklySchedule ?? [];
    const extraDays = rawSchedule
      .filter(
        (d) =>
          !TEACHER_WEEK_DAYS.includes(d.day as WeekDay) &&
          d.classes &&
          d.classes.length > 0
      )
      .map((d) => d.day);
    const ordered = [...TEACHER_WEEK_DAYS, ...extraDays];

    return ordered.map((day) => {
      const found = rawSchedule.find((d) => d.day === day);
      return {
        day,
        classes: [...(found?.classes ?? [])].sort(
          (a, b) => a.periodNumber - b.periodNumber
        ),
      };
    });
  }, [routineData?.weeklySchedule]);

  const { beforeBreakPeriods, afterBreakPeriods, breakTimeLabel } = useMemo(() => {
    const sampleByPeriod = new Map<number, TeacherWeeklyRoutineClass>();
    for (const dayEntry of scheduleByDay) {
      for (const cls of dayEntry.classes) {
        if (!sampleByPeriod.has(cls.periodNumber)) {
          sampleByPeriod.set(cls.periodNumber, cls);
        }
      }
    }

    const basePeriods: PeriodColumnMeta[] = PERIOD_META.map((p) => {
      const sample = sampleByPeriod.get(p.period);
      return {
        period: p.period,
        labelBn: sample?.periodName || p.labelBn,
        timeBn: sample?.time?.displayTime || p.timeBn,
      };
    });

    const extraMap = new Map<number, PeriodColumnMeta>();
    const maxBasePeriod = PERIOD_META[PERIOD_META.length - 1]?.period ?? 5;
    for (const [period, cls] of sampleByPeriod.entries()) {
      if (period > maxBasePeriod) {
        extraMap.set(period, {
          period,
          labelBn: cls.periodName || `${formatNumber(period, 'bn')}ম পিরিয়ড`,
          timeBn: cls.time?.displayTime || null,
        });
      }
    }

    const p3 = sampleByPeriod.get(3);
    const p4 = sampleByPeriod.get(4);
    let computedBreak: string | null = null;
    if (p3?.time?.endTime && p4?.time?.startTime) {
      computedBreak = `${p3.time.endTime}–${p4.time.startTime}`;
    } else if (sampleByPeriod.size === 0) {
      computedBreak = '০১:০০–০২:০০';
    }

    const extraPeriods = Array.from(extraMap.values()).sort((a, b) => a.period - b.period);
    return {
      beforeBreakPeriods: basePeriods.slice(0, 3),
      afterBreakPeriods: [...basePeriods.slice(3), ...extraPeriods],
      breakTimeLabel: computedBreak,
    };
  }, [scheduleByDay]);

  const visibleDays = useMemo(
    () =>
      dayFilter === 'ALL'
        ? scheduleByDay
        : scheduleByDay.filter((d) => d.day === dayFilter),
    [scheduleByDay, dayFilter]
  );

  const stats = useMemo(() => {
    const totalWeekly = scheduleByDay.reduce((s, d) => s + d.classes.length, 0);
    const todayCount =
      scheduleByDay.find((d) => d.day === todayDay)?.classes.length ?? 0;
    const activeDays = scheduleByDay.filter((d) => d.classes.length > 0).length;
    return { totalWeekly, todayCount, activeDays };
  }, [scheduleByDay, todayDay]);

  const resolveClassLabel = (item: TeacherWeeklyRoutineClass) => {
    const clsMeta = allClasses.find((c) => c.id === item.class.id);
    return clsMeta?.nameBn || item.class.nameBn || item.class.name;
  };

  const resolveGroupLabel = (item: TeacherWeeklyRoutineClass) => {
    if (!item.group) return null;
    const grpMeta = academicGroups.find((g) => g.id === item.group?.id);
    return grpMeta?.nameBn || item.group.nameBn || item.group.name;
  };

  const renderScreenPeriodCell = (
    byPeriod: Map<number, TeacherWeeklyRoutineClass[]>,
    periodNumber: number
  ) => {
    const slotItems = byPeriod.get(periodNumber) ?? [];
    return (
      <td
        key={periodNumber}
        className="p-2 border-r border-border last:border-r-0"
      >
        {slotItems.length === 0 ? (
          <div className="h-[80px] rounded-lg border border-dashed border-border/70 bg-surface-muted/20 flex items-center justify-center text-xs text-muted-foreground/70">
            {'—'}
          </div>
        ) : (
          <div className="space-y-2">
            {slotItems.map((item) => {
              const className = resolveClassLabel(item);
              const groupLabel = resolveGroupLabel(item);
              return (
                <div
                  key={item.routineId}
                  className="min-h-[84px] lg:min-h-[96px] rounded-lg border border-primary/25 bg-primary/[0.06] p-2.5 lg:p-3 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-1.5">
                      <p className="text-sm lg:text-base font-bold text-foreground leading-snug">
                        {item.subject?.nameBn || item.subject?.name || 'বিষয়'}
                      </p>
                      {groupLabel && (
                        <span className="px-1.5 py-0.5 rounded text-[11px] lg:text-xs font-semibold bg-primary/10 text-primary border border-primary/20 shrink-0">
                          {groupLabel}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs lg:text-sm font-medium text-primary">
                      <span>{className}</span>
                      <span className="shrink-0">{`${item.section.name} শাখা`}</span>
                    </div>
                  </div>

                  {item.room && (
                    <div className="flex items-center gap-1.5 text-xs lg:text-sm font-semibold text-muted-foreground pt-1.5 border-t border-primary/15">
                      <DoorOpen className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
                      <span>{item.room}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </td>
    );
  };

  const renderPrintPeriodCell = (
    byPeriod: Map<number, TeacherWeeklyRoutineClass[]>,
    periodNumber: number
  ) => {
    const slotItems = byPeriod.get(periodNumber) ?? [];
    return (
      <td
        key={periodNumber}
        className="border border-[#52525B] px-2 py-2 text-center align-middle"
      >
        {slotItems.length === 0 ? (
          <span className="text-[#A1A1AA]">—</span>
        ) : (
          <div className="space-y-1">
            {slotItems.map((item) => {
              const className = resolveClassLabel(item);
              const groupLabel = resolveGroupLabel(item);
              return (
                <div key={item.routineId}>
                  <div className="font-bold text-[#111111]">
                    {item.subject?.nameBn || item.subject?.name || 'বিষয়'}
                    {groupLabel ? ` (${groupLabel})` : ''}
                  </div>
                  <div className="text-[10px] text-[#3F3F46]">
                    {`${className} (${item.section.name} শাখা)`}
                    {item.room ? ` · ${item.room}` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </td>
    );
  };

  if (loadingMe || loadingAssignments || loadingRoutine || fetchingRoutine) {
    return <LoadingSkeleton rows={6} />;
  }

  if (errorAssignments || errorRoutine) {
    return (
      <EmptyState
        title={'ক্লাস রুটিন লোড করা যায়নি'}
        description={'সার্ভার থেকে রুটিনের তথ্য আনতে সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।'}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={'আমার সাপ্তাহিক ক্লাস রুটিন'}
        description={
          routineData?.academicYear?.name
            ? `শিক্ষাবর্ষ ${routineData.academicYear.name} — দিন ও পিরিয়ড অনুযায়ী আপনার নির্ধারিত ক্লাসসমূহ`
            : 'দিন ও পিরিয়ড অনুযায়ী আপনার নির্ধারিত ক্লাসসমূহ'
        }
        actions={
          <Button
            variant="primary"
            size="sm"
            disabled={stats.totalWeekly === 0}
            onClick={() => setShowPrintModal(true)}
          >
            <Printer className="w-4 h-4" />
            {'প্রিন্ট / PDF (A4)'}
          </Button>
        }
      />

      {/* 3-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-sm lg:text-base font-semibold text-muted-foreground">
              {'সাপ্তাহিক মোট ক্লাস'}
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight tabular-nums text-foreground">
              {formatNumber(stats.totalWeekly, 'bn')}{' '}
              <span className="text-sm lg:text-base font-semibold text-muted-foreground">{'টি'}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-sm lg:text-base font-semibold text-muted-foreground">
              {`আজকের ক্লাস (${ENUM_LABELS.WeekDay?.[todayDay]?.bn ?? todayDay})`}
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight tabular-nums text-foreground">
              {formatNumber(stats.todayCount, 'bn')}{' '}
              <span className="text-sm lg:text-base font-semibold text-muted-foreground">{'টি'}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-sm lg:text-base font-semibold text-muted-foreground">
              {'কার্যকর কর্মদিবস'}
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight tabular-nums text-foreground">
              {formatNumber(stats.activeDays, 'bn')}{' '}
              <span className="text-sm lg:text-base font-semibold text-muted-foreground">{'দিন'}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-warning/10 text-warning flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
        </Card>
      </div>

      {/* Day Filter Bar */}
      <Card className="p-4">
        <div className="w-full sm:max-w-xs">
          <FormField label={'বার নির্বাচন করুন'}>
            <Select
              id="teacher-routine-day-filter"
              name="day"
              aria-label="বার নির্বাচন করুন"
              value={dayFilter}
              onChange={(e) => setDayFilter(e.target.value as 'ALL' | WeekDay)}
            >
              <option value="ALL">{'সকল দিন'}</option>
              {scheduleByDay.map((d) => (
                <option key={d.day} value={d.day}>
                  {ENUM_LABELS.WeekDay?.[d.day]?.bn ?? d.day}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </Card>

      {/* Weekly Timetable Matrix (Day x Period) */}
      {!staffId || stats.totalWeekly === 0 ? (
        <Card className="p-8">
          <EmptyState
            title={'আপনার জন্য কোনো ক্লাস রুটিন পাওয়া যায়নি'}
            description={
              'প্রশাসন থেকে ক্লাস রুটিনে আপনার পিরিয়ড যুক্ত করা হলে এখানে দিন ও সময় অনুযায়ী দেখতে পাবেন।'
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] lg:min-w-[1120px] border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-muted/70 text-sm lg:text-base font-semibold text-muted-foreground">
                  <th className="px-4 py-3 text-left w-36 lg:w-40 border-r border-border">
                    {'বার'}
                  </th>
                  {beforeBreakPeriods.map((col) => (
                    <th
                      key={col.period}
                      className="px-3 py-3 text-left min-w-[165px] lg:min-w-[185px] border-r border-border/50"
                    >
                      <div className="font-bold text-foreground">{col.labelBn}</div>
                      {col.timeBn && (
                        <div className="text-xs lg:text-sm font-normal text-muted-foreground mt-0.5 tabular-nums">
                          {col.timeBn}
                        </div>
                      )}
                    </th>
                  ))}
                  <th className="p-2.5 border-x border-border text-center bg-surface-muted/80 w-24 lg:w-28">
                    <div className="text-sm lg:text-base font-semibold text-primary">{'টিফিন'}</div>
                    {breakTimeLabel && (
                      <div className="text-xs lg:text-sm font-normal text-muted-foreground tabular-nums mt-0.5">
                        {breakTimeLabel}
                      </div>
                    )}
                  </th>
                  {afterBreakPeriods.map((col) => (
                    <th
                      key={col.period}
                      className="px-3 py-3 text-left min-w-[165px] lg:min-w-[185px] border-r border-border/50 last:border-r-0"
                    >
                      <div className="font-bold text-foreground">{col.labelBn}</div>
                      {col.timeBn && (
                        <div className="text-xs lg:text-sm font-normal text-muted-foreground mt-0.5 tabular-nums">
                          {col.timeBn}
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleDays.map(({ day, classes }, dayIndex) => {
                  const dayLabel = ENUM_LABELS.WeekDay?.[day]?.bn ?? day;
                  const isToday = day === todayDay;
                  const byPeriod = groupClassesByPeriod(classes);

                  return (
                    <tr
                      key={day}
                      className={cn(
                        'align-top',
                        isToday ? 'bg-primary/[0.02]' : 'hover:bg-surface-muted/20'
                      )}
                    >
                      <td className="px-4 py-3.5 border-r border-border bg-surface-muted/30">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground text-sm lg:text-base">
                            {dayLabel}
                          </span>
                          {isToday && (
                            <span className="text-[11px] lg:text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/25">
                              {'আজ'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs lg:text-sm text-muted-foreground mt-1 tabular-nums">
                          {`${formatNumber(classes.length, 'bn')}টি ক্লাস`}
                        </p>
                      </td>

                      {beforeBreakPeriods.map((col) =>
                        renderScreenPeriodCell(byPeriod, col.period)
                      )}

                      {dayIndex === 0 && (
                        <td
                          rowSpan={visibleDays.length}
                          className="p-2.5 border-x border-border bg-surface-muted/40 text-center align-middle"
                        >
                          <div className="flex flex-col items-center justify-center gap-1 text-sm lg:text-base font-semibold text-muted-foreground">
                            <Clock className="w-4 h-4 lg:w-5 lg:h-5 text-primary" />
                            <span>{'টিফিন'}</span>
                            <span className="tabular-nums text-xs lg:text-sm">
                              {breakTimeLabel || 'বিরতি'}
                            </span>
                          </div>
                        </td>
                      )}

                      {afterBreakPeriods.map((col) =>
                        renderScreenPeriodCell(byPeriod, col.period)
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Landscape A4 Print / PDF Modal */}
      <Modal
        open={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        title={'সাপ্তাহিক ক্লাস রুটিন (A4 প্রিন্ট / PDF)'}
        maxWidth="max-w-6xl"
      >
        <div className="space-y-4">
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowPrintModal(false)}>
              {'বন্ধ করুন'}
            </Button>
            <Button variant="primary" size="sm" onClick={() => triggerPrint()}>
              <Printer className="w-4 h-4" />
              {'প্রিন্ট / PDF সংরক্ষণ'}
            </Button>
          </div>
          <div className="overflow-x-auto pb-2">
            <FormalExamDocumentShell
              school={schoolProfile}
              titleBn={'শিক্ষকের সাপ্তাহিক ক্লাস রুটিন'}
              titleEn={'Teacher Weekly Class Routine'}
              subtitleBn={
                routineData?.teacher?.name
                  ? `${routineData.teacher.name} · শিক্ষাবর্ষ ${routineData.academicYear?.name ?? ''}`
                  : undefined
              }
              orientation="landscape"
            >
              <table className="w-full text-[11px] border border-[#18181B] border-collapse">
                <thead>
                  <tr className="bg-[#F4F4F5] text-[#111111]">
                    <th className="border border-[#18181B] px-2 py-2 text-left w-28">
                      {'বার'}
                    </th>
                    {beforeBreakPeriods.map((col) => (
                      <th
                        key={col.period}
                        className="border border-[#18181B] px-2 py-1.5 text-center"
                      >
                        <div className="font-bold">{col.labelBn}</div>
                        {col.timeBn && (
                          <div className="text-[10px] font-normal text-[#52525B]">
                            {col.timeBn}
                          </div>
                        )}
                      </th>
                    ))}
                    <th className="border border-[#18181B] px-2 py-1.5 text-center w-20 bg-[#FAFAFA]">
                      <div className="font-bold">{'টিফিন'}</div>
                      {breakTimeLabel && (
                        <div className="text-[10px] font-normal text-[#52525B]">
                          {breakTimeLabel}
                        </div>
                      )}
                    </th>
                    {afterBreakPeriods.map((col) => (
                      <th
                        key={col.period}
                        className="border border-[#18181B] px-2 py-1.5 text-center"
                      >
                        <div className="font-bold">{col.labelBn}</div>
                        {col.timeBn && (
                          <div className="text-[10px] font-normal text-[#52525B]">
                            {col.timeBn}
                          </div>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleDays.map(({ day, classes }, dayIndex) => {
                    const dayLabel = ENUM_LABELS.WeekDay?.[day]?.bn ?? day;
                    const byPeriod = groupClassesByPeriod(classes);
                    return (
                      <tr key={day}>
                        <td className="border border-[#52525B] px-2 py-2 font-bold bg-[#FAFAFA]">
                          {dayLabel}
                        </td>
                        {beforeBreakPeriods.map((col) =>
                          renderPrintPeriodCell(byPeriod, col.period)
                        )}
                        {dayIndex === 0 && (
                          <td
                            rowSpan={visibleDays.length}
                            className="border border-[#52525B] px-2 py-2 text-center align-middle font-bold bg-[#FAFAFA] text-[#3F3F46]"
                          >
                            <div>{'টিফিন'}</div>
                            <div className="text-[10px] font-normal mt-0.5">
                              {breakTimeLabel || 'বিরতি'}
                            </div>
                          </td>
                        )}
                        {afterBreakPeriods.map((col) =>
                          renderPrintPeriodCell(byPeriod, col.period)
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </FormalExamDocumentShell>
          </div>
        </div>
      </Modal>
    </div>
  );
}
