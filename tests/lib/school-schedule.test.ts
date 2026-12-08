import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildScheduleView,
  formatTimeRangeBn,
  PERIOD_META,
  periodClock,
  periodLabelBn,
  splitPeriodsAtBreak,
} from '@/src/lib/classRoutine';
import { WeekDay } from '@/src/types/enums';

test('default schedule view reproduces the previous hardcoded values', () => {
  const view = buildScheduleView(undefined);
  assert.equal(view.periods.length, 5);
  assert.deepEqual(view.schoolDays, [
    WeekDay.SUNDAY,
    WeekDay.MONDAY,
    WeekDay.TUESDAY,
    WeekDay.WEDNESDAY,
    WeekDay.THURSDAY,
  ]);
  assert.equal(view.breakAfterPeriod, 3);
  assert.equal(view.breakTimeBn, '০১:০০ – ০২:০০');
});

test('schedule view follows the server settings (Saturday open, 6 periods, no break)', () => {
  const view = buildScheduleView({
    weeklyHolidays: [WeekDay.FRIDAY],
    schoolDays: [],
    periods: [
      { period: 1, startTime: '08:00', endTime: '08:45' },
      { period: 2, startTime: '08:45', endTime: '09:30' },
      { period: 3, startTime: '09:30', endTime: '10:15' },
      { period: 4, startTime: '10:15', endTime: '11:00' },
      { period: 5, startTime: '11:00', endTime: '11:45' },
      { period: 6, startTime: '11:45', endTime: '12:30' },
    ],
    breakAfterPeriod: null,
    breakStartTime: null,
    breakEndTime: null,
  });
  assert.equal(view.schoolDays[0], WeekDay.SATURDAY);
  assert.equal(view.schoolDays.length, 6);
  assert.ok(!view.schoolDays.includes(WeekDay.FRIDAY));
  assert.equal(view.periods.length, 6);
  assert.equal(view.periods[5].labelBn, '৬ষ্ঠ পিরিয়ড');
  assert.equal(view.periods[0].timeBn, '০৮:০০ – ০৮:৪৫');
  assert.equal(view.breakAfterPeriod, null);
  assert.equal(view.breakTimeBn, null);

  const split = splitPeriodsAtBreak(view.periods, view.breakAfterPeriod);
  assert.equal(split.before.length, 6);
  assert.equal(split.after.length, 0);
});

test('splitPeriodsAtBreak places the break after the configured period', () => {
  const { before, after } = splitPeriodsAtBreak(PERIOD_META, 2);
  assert.deepEqual(before.map((p) => p.period), [1, 2]);
  assert.deepEqual(after.map((p) => p.period), [3, 4, 5]);
});

test('periodClock never borrows another period for unknown numbers', () => {
  const meta = periodClock(7, PERIOD_META);
  assert.equal(meta.period, 7);
  assert.equal(meta.labelBn, periodLabelBn(7));
  assert.equal(meta.startTime, '');
});

test('formatTimeRangeBn uses 12-hour Bangla digits', () => {
  assert.equal(formatTimeRangeBn('12:00', '13:00'), '১২:০০ – ০১:০০');
  assert.equal(formatTimeRangeBn('15:00', '16:00'), '০৩:০০ – ০৪:০০');
});
