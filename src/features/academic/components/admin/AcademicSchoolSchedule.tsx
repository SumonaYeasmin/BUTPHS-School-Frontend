'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CalendarOff, Clock, Info, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, LoadingSkeleton } from '@/src/components/shared/Feedback';
import { Button, Card, FormField, Input, Select } from '@/src/components/ui';
import {
  useGetSchoolScheduleQuery,
  useUpdateSchoolScheduleMutation,
} from '@/src/features/institution/api/institution.api';
import {
  formatTimeRangeBn,
  periodLabelBn,
  WEEK_ORDER,
} from '@/src/lib/classRoutine';
import { ENUM_LABELS } from '@/src/lib/constants/enums';
import { formatNumber } from '@/src/lib/formatters';
import { WeekDay } from '@/src/types/enums';

type PeriodRow = { startTime: string; endTime: string };

const MIN_PERIOD_MINUTES = 10;
const MAX_PERIODS = 12;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const fromMinutes = (total: number) => {
  const clamped = Math.max(0, Math.min(total, 23 * 60 + 59));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
};

function apiErrorMessage(err: unknown, fallback: string): string {
  const e = err as { data?: { message?: string | string[] }; message?: string };
  const msg = e?.data?.message ?? e?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  return msg || fallback;
}

/** Same rules the server enforces in SchoolScheduleService#updateSchedule. */
function validateSchedule(
  holidays: WeekDay[],
  periods: PeriodRow[],
  breakAfter: number | null,
  breakStart: string,
  breakEnd: string
): string[] {
  const errors: string[] = [];
  if (holidays.length >= WEEK_ORDER.length) {
    errors.push('সপ্তাহে কমপক্ষে একটি কর্মদিবস থাকতে হবে।');
  }
  if (periods.length === 0) errors.push('কমপক্ষে একটি পিরিয়ড থাকতে হবে।');
  periods.forEach((p, i) => {
    const label = periodLabelBn(i + 1);
    if (!HHMM.test(p.startTime) || !HHMM.test(p.endTime)) {
      errors.push(`${label}: শুরু ও শেষের সময় দিন।`);
      return;
    }
    if (toMinutes(p.endTime) - toMinutes(p.startTime) < MIN_PERIOD_MINUTES) {
      errors.push(`${label}: শেষের সময় শুরুর কমপক্ষে ${formatNumber(MIN_PERIOD_MINUTES, 'bn')} মিনিট পরে হতে হবে।`);
    }
    const prev = periods[i - 1];
    if (prev && HHMM.test(prev.endTime) && toMinutes(p.startTime) < toMinutes(prev.endTime)) {
      errors.push(`${label}: আগের পিরিয়ড শেষ হওয়ার আগে শুরু হতে পারে না।`);
    }
  });
  if (breakAfter !== null) {
    const before = periods[breakAfter - 1];
    const after = periods[breakAfter];
    if (!before || !after) {
      errors.push('টিফিন বিরতি দুটি পিরিয়ডের মাঝে হতে হবে।');
    } else if (!HHMM.test(breakStart) || !HHMM.test(breakEnd)) {
      errors.push('টিফিন বিরতির শুরু ও শেষের সময় দিন।');
    } else if (toMinutes(breakEnd) <= toMinutes(breakStart)) {
      errors.push('টিফিন বিরতির শেষের সময় শুরুর সময়ের পরে হতে হবে।');
    } else if (
      toMinutes(breakStart) < toMinutes(before.endTime) ||
      toMinutes(breakEnd) > toMinutes(after.startTime)
    ) {
      errors.push(
        `টিফিন বিরতি ${periodLabelBn(breakAfter)} শেষ ও ${periodLabelBn(breakAfter + 1)} শুরুর মধ্যে হতে হবে।`
      );
    }
  }
  return errors;
}

/**
 * Admin page: /admin/academic/school-schedule
 * Weekly holidays + class period clock + tiffin break. Saved values drive the
 * attendance closed-day check, routine validation, and every routine grid
 * (teacher, parent, admin builder).
 */
export function AcademicSchoolSchedule() {
  const { data, isLoading, isError, refetch } = useGetSchoolScheduleQuery();
  const [saveSchedule, { isLoading: saving }] = useUpdateSchoolScheduleMutation();

  const [holidays, setHolidays] = useState<WeekDay[]>([]);
  const [periods, setPeriods] = useState<PeriodRow[]>([]);
  const [breakAfter, setBreakAfter] = useState<number | null>(null);
  const [breakStart, setBreakStart] = useState('');
  const [breakEnd, setBreakEnd] = useState('');
  const [dirty, setDirty] = useState(false);

  // Load server values into the form (and again after a successful save).
  useEffect(() => {
    if (!data || dirty) return;
    setHolidays(data.weeklyHolidays);
    setPeriods(data.periods.map((p) => ({ startTime: p.startTime, endTime: p.endTime })));
    setBreakAfter(data.breakAfterPeriod);
    setBreakStart(data.breakStartTime ?? '');
    setBreakEnd(data.breakEndTime ?? '');
  }, [data, dirty]);

  const errors = useMemo(
    () => validateSchedule(holidays, periods, breakAfter, breakStart, breakEnd),
    [holidays, periods, breakAfter, breakStart, breakEnd]
  );

  const touch = () => setDirty(true);

  const toggleHoliday = (day: WeekDay) => {
    touch();
    setHolidays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const updatePeriod = (index: number, key: keyof PeriodRow, value: string) => {
    touch();
    setPeriods((prev) => prev.map((p, i) => (i === index ? { ...p, [key]: value } : p)));
  };

  const addPeriod = () => {
    touch();
    setPeriods((prev) => {
      const last = prev[prev.length - 1];
      const start = last && HHMM.test(last.endTime) ? toMinutes(last.endTime) : 10 * 60;
      return [...prev, { startTime: fromMinutes(start), endTime: fromMinutes(start + 60) }];
    });
  };

  const removeLastPeriod = () => {
    touch();
    setPeriods((prev) => prev.slice(0, -1));
    // A break can never sit after the (new) last period.
    setBreakAfter((prev) => (prev !== null && prev >= periods.length - 1 ? null : prev));
  };

  const changeBreakAfter = (value: string) => {
    touch();
    if (!value) {
      setBreakAfter(null);
      return;
    }
    const n = Number(value);
    setBreakAfter(n);
    // Suggest the natural gap between the two periods if no time is set yet.
    const before = periods[n - 1];
    const after = periods[n];
    if (before && after && (!breakStart || !breakEnd)) {
      setBreakStart(before.endTime);
      setBreakEnd(after.startTime);
    }
  };

  const resetForm = () => {
    setDirty(false);
  };

  const handleSave = async () => {
    if (errors.length > 0) {
      toast.error(errors[0]);
      return;
    }
    try {
      const res = await saveSchedule({
        weeklyHolidays: WEEK_ORDER.filter((d) => holidays.includes(d)),
        periods: periods.map((p, i) => ({ period: i + 1, ...p })),
        breakAfterPeriod: breakAfter,
        breakStartTime: breakAfter !== null ? breakStart : null,
        breakEndTime: breakAfter !== null ? breakEnd : null,
      }).unwrap();
      setDirty(false);
      toast.success(
        res.syncedSlots > 0
          ? `সময়সূচি সংরক্ষিত হয়েছে। চলতি শিক্ষাবর্ষের ${formatNumber(res.syncedSlots, 'bn')}টি রুটিন স্লটের সময় হালনাগাদ হয়েছে।`
          : 'সময়সূচি সংরক্ষিত হয়েছে।'
      );
    } catch (err) {
      toast.error(apiErrorMessage(err, 'সময়সূচি সংরক্ষণ করা যায়নি।'));
    }
  };

  if (isLoading) return <LoadingSkeleton />;
  if (isError || !data) {
    return (
      <EmptyState
        title={'সময়সূচি লোড করা যায়নি'}
        description={'সার্ভার থেকে বিদ্যালয়ের সময়সূচি আনতে সমস্যা হয়েছে।'}
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {'আবার চেষ্টা করুন'}
          </Button>
        }
      />
    );
  }

  const workingDays = WEEK_ORDER.filter((d) => !holidays.includes(d));

  return (
    <div className="space-y-5">
      <div className="p-3.5 rounded-[var(--radius)] border border-info/40 bg-info/10 text-sm flex items-start gap-2.5">
        <Info className="w-4 h-4 text-info shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            {'এখানকার সাপ্তাহিক ছুটি ও পিরিয়ডের সময় শিক্ষক, অভিভাবক ও অ্যাডমিনের সব ক্লাস রুটিন এবং হাজিরার "বন্ধ দিবস" যাচাইয়ে ব্যবহৃত হয়।'}
          </p>
          <p>
            {'সংরক্ষণ করলে চলতি শিক্ষাবর্ষের রুটিনের সব ক্লাসের সময় নতুন পিরিয়ড-সময় অনুযায়ী স্বয়ংক্রিয়ভাবে হালনাগাদ হবে। যে দিনে বা যে পিরিয়ডে চলতি বছরের রুটিনে ক্লাস আছে, সেই দিনকে ছুটি করা বা সেই পিরিয়ড বাদ দেওয়া যাবে না — আগে রুটিন থেকে ক্লাসগুলো সরাতে হবে।'}
          </p>
        </div>
      </div>

      {/* Weekly holidays */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <CalendarOff className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold">{'সাপ্তাহিক ছুটি'}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {WEEK_ORDER.map((day) => {
            const isHoliday = holidays.includes(day);
            return (
              <label
                key={day}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
                  isHoliday
                    ? 'bg-destructive/10 border-destructive/40 text-destructive'
                    : 'bg-background border-border hover:bg-muted/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isHoliday}
                  onChange={() => toggleHoliday(day)}
                  className="accent-[var(--destructive)]"
                />
                {ENUM_LABELS.WeekDay?.[day]?.bn ?? day}
              </label>
            );
          })}
        </div>
        <p className="text-sm text-muted-foreground">
          {`কর্মদিবস (${formatNumber(workingDays.length, 'bn')} দিন): `}
          {workingDays.map((d) => ENUM_LABELS.WeekDay?.[d]?.bn ?? d).join(', ') || '—'}
        </p>
      </Card>

      {/* Periods */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold">{'ক্লাস পিরিয়ডের সময়'}</h2>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={removeLastPeriod}
              disabled={periods.length <= 1}
            >
              <Trash2 className="w-4 h-4" />
              {'শেষ পিরিয়ড বাদ দিন'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={addPeriod}
              disabled={periods.length >= MAX_PERIODS}
            >
              <Plus className="w-4 h-4" />
              {'পিরিয়ড যোগ করুন'}
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[520px]">
            <thead className="bg-muted/40 text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">{'পিরিয়ড'}</th>
                <th className="px-3 py-2 text-left">{'শুরু'}</th>
                <th className="px-3 py-2 text-left">{'শেষ'}</th>
                <th className="px-3 py-2 text-left">{'প্রদর্শিত সময়'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {periods.map((p, i) => (
                <React.Fragment key={i}>
                  <tr>
                    <td className="px-3 py-2 font-semibold whitespace-nowrap">{periodLabelBn(i + 1)}</td>
                    <td className="px-3 py-2">
                      <Input
                        type="time"
                        aria-label={`${periodLabelBn(i + 1)} শুরু`}
                        value={p.startTime}
                        onChange={(e) => updatePeriod(i, 'startTime', e.target.value)}
                        className="h-9 w-32"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        type="time"
                        aria-label={`${periodLabelBn(i + 1)} শেষ`}
                        value={p.endTime}
                        onChange={(e) => updatePeriod(i, 'endTime', e.target.value)}
                        className="h-9 w-32"
                      />
                    </td>
                    <td className="px-3 py-2 tabular-nums text-muted-foreground">
                      {HHMM.test(p.startTime) && HHMM.test(p.endTime)
                        ? formatTimeRangeBn(p.startTime, p.endTime)
                        : '—'}
                    </td>
                  </tr>
                  {breakAfter === i + 1 && (
                    <tr className="bg-warning/10">
                      <td className="px-3 py-2 font-semibold text-warning" colSpan={3}>
                        {'টিফিন বিরতি'}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-muted-foreground">
                        {HHMM.test(breakStart) && HHMM.test(breakEnd)
                          ? formatTimeRangeBn(breakStart, breakEnd)
                          : '—'}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Tiffin break */}
      <Card className="p-5 space-y-4">
        <h2 className="text-base font-bold">{'টিফিন বিরতি'}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FormField label={'কোন পিরিয়ডের পরে'}>
            <Select value={breakAfter ?? ''} onChange={(e) => changeBreakAfter(e.target.value)}>
              <option value="">{'বিরতি নেই'}</option>
              {periods.slice(0, -1).map((_, i) => (
                <option key={i + 1} value={i + 1}>
                  {`${periodLabelBn(i + 1)}-এর পরে`}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={'শুরু'}>
            <Input
              type="time"
              value={breakStart}
              disabled={breakAfter === null}
              onChange={(e) => {
                touch();
                setBreakStart(e.target.value);
              }}
            />
          </FormField>
          <FormField label={'শেষ'}>
            <Input
              type="time"
              value={breakEnd}
              disabled={breakAfter === null}
              onChange={(e) => {
                touch();
                setBreakEnd(e.target.value);
              }}
            />
          </FormField>
        </div>
      </Card>

      {errors.length > 0 && (
        <div className="p-3.5 rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 text-sm space-y-1">
          {errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={resetForm} disabled={!dirty || saving}>
          {'পরিবর্তন বাতিল'}
        </Button>
        <Button variant="primary" onClick={handleSave} disabled={!dirty || saving || errors.length > 0}>
          <Save className="w-4 h-4" />
          {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
        </Button>
      </div>
    </div>
  );
}
