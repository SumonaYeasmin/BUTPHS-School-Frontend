import { WeekDay } from '@/src/types/enums';

/**
 * Display metadata for one class period. The live values come from the
 * school-wide schedule (`GET /institution/schedule`, managed by admins at
 * `/admin/academic/school-schedule`) via `useSchoolSchedule()`; `PERIOD_META`
 * below is only the fallback used before that request resolves.
 */
export interface PeriodMeta {
  period: number;
  labelBn: string;
  labelEn: string;
  timeBn: string;
  timeEn: string;
  startTime: string;
  endTime: string;
}

/** Shape returned by `GET /institution/schedule`. */
export interface SchoolScheduleSettings {
  weeklyHolidays: WeekDay[];
  schoolDays: WeekDay[];
  periods: Array<{ period: number; startTime: string; endTime: string }>;
  breakAfterPeriod: number | null;
  breakStartTime: string | null;
  breakEndTime: string | null;
}

export interface SchoolScheduleView {
  periods: PeriodMeta[];
  schoolDays: WeekDay[];
  weeklyHolidays: WeekDay[];
  breakAfterPeriod: number | null;
  breakStartTime: string | null;
  breakEndTime: string | null;
  /** e.g. "০১:০০ – ০২:০০", or null when the school has no tiffin break. */
  breakTimeBn: string | null;
}

/** Week order used across the school (Bangladesh calendar starts on Saturday). */
export const WEEK_ORDER: WeekDay[] = [
  WeekDay.SATURDAY,
  WeekDay.SUNDAY,
  WeekDay.MONDAY,
  WeekDay.TUESDAY,
  WeekDay.WEDNESDAY,
  WeekDay.THURSDAY,
  WeekDay.FRIDAY,
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const toBn = (value: string) => value.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

const BN_ORDINALS: Record<number, string> = {
  1: '১ম',
  2: '২য়',
  3: '৩য়',
  4: '৪র্থ',
  5: '৫ম',
  6: '৬ষ্ঠ',
  7: '৭ম',
  8: '৮ম',
  9: '৯ম',
  10: '১০ম',
};

export function periodLabelBn(period: number): string {
  return `${BN_ORDINALS[period] ?? `${toBn(String(period))}তম`} পিরিয়ড`;
}

function to12h(hhmm: string): { clock: string; suffix: 'AM' | 'PM' } {
  const [h, m] = hhmm.split(':').map(Number);
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return {
    clock: `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    suffix: h < 12 ? 'AM' : 'PM',
  };
}

/** "13:00","14:00" → "০১:০০ – ০২:০০" (12-hour, Bangla digits — same style as before). */
export function formatTimeRangeBn(startTime: string, endTime: string): string {
  return `${toBn(to12h(startTime).clock)} – ${toBn(to12h(endTime).clock)}`;
}

export function formatTimeRangeEn(startTime: string, endTime: string): string {
  const s = to12h(startTime);
  const e = to12h(endTime);
  return s.suffix === e.suffix
    ? `${s.clock} – ${e.clock} ${e.suffix}`
    : `${s.clock} ${s.suffix} – ${e.clock} ${e.suffix}`;
}

export function buildPeriodMeta(
  periods: Array<{ period: number; startTime: string; endTime: string }>
): PeriodMeta[] {
  return [...periods]
    .sort((a, b) => a.period - b.period)
    .map((p) => ({
      period: p.period,
      labelBn: periodLabelBn(p.period),
      labelEn: `Period ${p.period}`,
      timeBn: formatTimeRangeBn(p.startTime, p.endTime),
      timeEn: formatTimeRangeEn(p.startTime, p.endTime),
      startTime: p.startTime,
      endTime: p.endTime,
    }));
}

export function buildScheduleView(settings?: SchoolScheduleSettings | null): SchoolScheduleView {
  if (!settings) {
    return {
      periods: [...PERIOD_META],
      schoolDays: [...SCHOOL_DAYS],
      weeklyHolidays: [WeekDay.FRIDAY, WeekDay.SATURDAY],
      breakAfterPeriod: 3,
      breakStartTime: '13:00',
      breakEndTime: '14:00',
      breakTimeBn: formatTimeRangeBn('13:00', '14:00'),
    };
  }
  const weeklyHolidays = WEEK_ORDER.filter((d) => settings.weeklyHolidays.includes(d));
  const hasBreak =
    settings.breakAfterPeriod !== null &&
    Boolean(settings.breakStartTime && settings.breakEndTime);
  return {
    periods: buildPeriodMeta(settings.periods),
    schoolDays: WEEK_ORDER.filter((d) => !weeklyHolidays.includes(d)),
    weeklyHolidays,
    breakAfterPeriod: hasBreak ? settings.breakAfterPeriod : null,
    breakStartTime: hasBreak ? settings.breakStartTime : null,
    breakEndTime: hasBreak ? settings.breakEndTime : null,
    breakTimeBn: hasBreak
      ? formatTimeRangeBn(settings.breakStartTime as string, settings.breakEndTime as string)
      : null,
  };
}

/**
 * Splits periods around the tiffin break. With no break every period is in
 * `before` and `after` is empty.
 */
export function splitPeriodsAtBreak<T extends { period: number }>(
  periods: readonly T[],
  breakAfterPeriod: number | null
): { before: T[]; after: T[] } {
  if (breakAfterPeriod === null) return { before: [...periods], after: [] };
  return {
    before: periods.filter((p) => p.period <= breakAfterPeriod),
    after: periods.filter((p) => p.period > breakAfterPeriod),
  };
}

/** Fallback only (see `useSchoolSchedule`). Mirrors the migration defaults. */
export const PERIOD_META: readonly PeriodMeta[] = [
  {
    period: 1,
    labelBn: '১ম পিরিয়ড',
    labelEn: 'Period 1',
    timeBn: '১০:০০ – ১১:০০',
    timeEn: '10:00 – 11:00 AM',
    startTime: '10:00',
    endTime: '11:00',
  },
  {
    period: 2,
    labelBn: '২য় পিরিয়ড',
    labelEn: 'Period 2',
    timeBn: '১১:০০ – ১২:০০',
    timeEn: '11:00 AM – 12:00 PM',
    startTime: '11:00',
    endTime: '12:00',
  },
  {
    period: 3,
    labelBn: '৩য় পিরিয়ড',
    labelEn: 'Period 3',
    timeBn: '১২:০০ – ০১:০০',
    timeEn: '12:00 – 01:00 PM',
    startTime: '12:00',
    endTime: '13:00',
  },
  {
    period: 4,
    labelBn: '৪র্থ পিরিয়ড',
    labelEn: 'Period 4',
    timeBn: '০২:০০ – ০৩:০০',
    timeEn: '02:00 – 03:00 PM',
    startTime: '14:00',
    endTime: '15:00',
  },
  {
    period: 5,
    labelBn: '৫ম পিরিয়ড',
    labelEn: 'Period 5',
    timeBn: '০৩:০০ – ০৪:০০',
    timeEn: '03:00 – 04:00 PM',
    startTime: '15:00',
    endTime: '16:00',
  },
];

/** Fallback only (see `useSchoolSchedule`). */
export const SCHOOL_DAYS: readonly WeekDay[] = [
  WeekDay.SUNDAY,
  WeekDay.MONDAY,
  WeekDay.TUESDAY,
  WeekDay.WEDNESDAY,
  WeekDay.THURSDAY,
];

/**
 * Metadata for a period number. Pass the live `periods` from `useSchoolSchedule()`.
 * Unknown numbers get a generated label (never another period's label/time).
 */
export function periodClock(period: number, periods: readonly PeriodMeta[] = PERIOD_META): PeriodMeta {
  return (
    periods.find((item) => item.period === period) ?? {
      period,
      labelBn: periodLabelBn(period),
      labelEn: `Period ${period}`,
      timeBn: '',
      timeEn: '',
      startTime: '',
      endTime: '',
    }
  );
}

export function getTodayWeekDay(): WeekDay | null {
  const map: Record<number, WeekDay> = {
    0: WeekDay.SUNDAY,
    1: WeekDay.MONDAY,
    2: WeekDay.TUESDAY,
    3: WeekDay.WEDNESDAY,
    4: WeekDay.THURSDAY,
    5: WeekDay.FRIDAY,
    6: WeekDay.SATURDAY,
  };
  return map[new Date().getDay()] ?? null;
}

const BN_TO_EN_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

/**
 * Normalizes room strings so "রুম ১০১", "১০১", "101", "Room 101", and "রুম-১০১" map to the same key.
 */
export function normalizeRoomKey(room?: string | null): string {
  if (!room) return '';
  const ascii = room.replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] ?? d);
  return ascii
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[-_.:#]+/g, ' ')
    .replace(/(^|\s)(?:রুম|কক্ষ|নং|room|no)(?=\s|$|[0-9])/gi, ' ')
    .replace(/(^|\s)(?:রুম|কক্ষ|নং|room|no)(?=\s|$|[0-9])/gi, ' ')
    .replace(/\s+/g, '')
    .trim()
    .toLowerCase();
}

export interface RoutineConflictSlot {
  id: string;
  class: { id: string; name: string; nameBn?: string | null; numericValue?: number };
  section: { id: string; name: string };
  group: { id: string; name: string; nameBn?: string | null } | null;
  day: WeekDay;
  periodNumber: number;
  isBreak: boolean;
  roomId?: string | null;
  room: string | null;
  subject: { id: string; classSubjectId: string; name: string } | null;
  teacher: { id: string; name: string } | null;
  isActive?: boolean;
}

export interface RoutineDraftEntry {
  sectionId: string;
  groupId?: string | null;
  classSubjectId: string;
  staffId?: string | null;
  day: WeekDay;
  periodNumber: number;
  roomId?: string | null;
  room?: string | null;
  isBreak?: boolean;
  labelPrefix?: string;
}

const WEEKDAY_BN_LABEL: Record<string, string> = {
  [WeekDay.SATURDAY]: 'শনিবার',
  [WeekDay.SUNDAY]: 'রবিবার',
  [WeekDay.MONDAY]: 'সোমবার',
  [WeekDay.TUESDAY]: 'মঙ্গলবার',
  [WeekDay.WEDNESDAY]: 'বুধবার',
  [WeekDay.THURSDAY]: 'বৃহস্পতিবার',
  [WeekDay.FRIDAY]: 'শুক্রবার',
};

export function findRoutineDraftErrors(
  entries: RoutineDraftEntry[],
  existingSlots: RoutineConflictSlot[],
  options?: {
    excludeId?: string | null;
    excludeIds?: string[];
    requireSubjectAndRoom?: boolean;
    classNameById?: Map<string, string>;
    groupNameById?: Map<string, string>;
    subjectNameByClassSubjectId?: Map<string, string>;
    teacherNameById?: Map<string, string>;
  }
): string[] {
  const errors: string[] = [];
  const requireFields = options?.requireSubjectAndRoom ?? true;
  const excludedSet = new Set<string>(options?.excludeIds ?? []);
  if (options?.excludeId) excludedSet.add(options.excludeId);
  const activeSlots = existingSlots.filter(
    (s) => s.isActive !== false && !excludedSet.has(s.id)
  );

  const resolveCls = (slot: RoutineConflictSlot) =>
    options?.classNameById?.get(slot.class.id) || slot.class.nameBn || slot.class.name;

  const resolveGrp = (slot: RoutineConflictSlot) =>
    slot.group
      ? options?.groupNameById?.get(slot.group.id) || slot.group.nameBn || slot.group.name
      : '';

  for (const entry of entries) {
    const prefix = entry.labelPrefix ? `${entry.labelPrefix}: ` : '';
    const dayBn = WEEKDAY_BN_LABEL[entry.day] ?? entry.day;
    const periodLabel = periodClock(entry.periodNumber).labelBn;

    if (requireFields && !entry.isBreak) {
      if (!entry.classSubjectId) {
        errors.push(`${prefix}পাঠদানের বিষয় নির্বাচন করুন।`);
      }
      if (!entry.roomId && !normalizeRoomKey(entry.room)) {
        errors.push(`${prefix}কক্ষ নির্বাচন করুন।`);
      }
    }

    // 1. Section slot collision
    const sectionSlotConflicts = activeSlots.filter(
      (s) =>
        s.section.id === entry.sectionId &&
        s.day === entry.day &&
        s.periodNumber === entry.periodNumber
    );
    for (const ex of sectionSlotConflicts) {
      if (ex.isBreak || entry.isBreak) {
        errors.push(`${prefix}${dayBn} ${periodLabel}-এ ইতিমধ্যেই একটি স্লট আছে।`);
        break;
      }
      if (!ex.group) {
        errors.push(
          `${prefix}${dayBn} ${periodLabel}-এ '${ex.subject?.name || 'ক্লাস'}' ইতিমধ্যেই নির্ধারিত আছে।`
        );
        break;
      }
      if (!entry.groupId) {
        const grp = resolveGrp(ex);
        errors.push(
          `${prefix}${dayBn} ${periodLabel}-এ '${grp}' বিভাগের '${ex.subject?.name || 'ক্লাস'}' ইতিমধ্যেই আছে।`
        );
        break;
      }
      if (ex.group.id === entry.groupId) {
        const grp = resolveGrp(ex);
        errors.push(
          `${prefix}${dayBn} ${periodLabel}-এ '${grp}' বিভাগের ক্লাস ইতিমধ্যেই আছে।`
        );
        break;
      }
    }

    // 2. Same-day duplicate subject in the same section
    if (!entry.isBreak && entry.classSubjectId) {
      const sameDayDup = activeSlots.find(
        (s) =>
          !s.isBreak &&
          s.section.id === entry.sectionId &&
          s.day === entry.day &&
          s.subject?.classSubjectId === entry.classSubjectId
      );
      if (sameDayDup) {
        const subName =
          sameDayDup.subject?.name ||
          options?.subjectNameByClassSubjectId?.get(entry.classSubjectId) ||
          'এই বিষয়টি';
        const dupPeriod = periodClock(sameDayDup.periodNumber).labelBn;
        errors.push(`${prefix}${dayBn} ${dupPeriod}-এ '${subName}' ইতিমধ্যেই নির্ধারিত আছে।`);
      }
    }

    // 3. Teacher clash across entire school
    if (!entry.isBreak && entry.staffId) {
      const teacherClash = activeSlots.find(
        (s) =>
          !s.isBreak &&
          s.teacher?.id === entry.staffId &&
          s.day === entry.day &&
          s.periodNumber === entry.periodNumber
      );
      if (teacherClash) {
        const tName =
          teacherClash.teacher?.name ||
          options?.teacherNameById?.get(entry.staffId) ||
          'নির্বাচিত শিক্ষক';
        errors.push(
          `${prefix}শিক্ষক '${tName}' ${dayBn} ${periodLabel}-এ ${resolveCls(teacherClash)} (${teacherClash.section.name})-এ ক্লাস নিচ্ছেন।`
        );
      }
    }

    // 4. Normalized room double-booking across entire school & parallel groups
    const roomKey = normalizeRoomKey(entry.room);
    if (entry.roomId || roomKey) {
      const roomClash = activeSlots.find(
        (s) =>
          s.day === entry.day &&
          s.periodNumber === entry.periodNumber &&
          ((entry.roomId && s.roomId && s.roomId === entry.roomId) ||
            (roomKey && normalizeRoomKey(s.room) === roomKey))
      );
      if (roomClash) {
        const grp = resolveGrp(roomClash);
        const roomLabel = entry.room?.trim() || roomClash.room || 'নির্বাচিত কক্ষ';
        errors.push(
          `${prefix}কক্ষ '${roomLabel}' ${dayBn} ${periodLabel}-এ ${resolveCls(roomClash)} (${roomClash.section.name})${grp ? ` [${grp}]` : ''}-এর জন্য বুক করা আছে।`
        );
      }
    }
  }

  // 5. Cross-group conflicts when adding multiple parallel groups at once
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];
      const pairLabel = `${a.labelPrefix || '১ম বিভাগ'} ও ${b.labelPrefix || '২য় বিভাগ'}`;
      if (a.classSubjectId && b.classSubjectId && a.classSubjectId === b.classSubjectId) {
        errors.push(`${pairLabel}-এ একই বিষয় নির্বাচন করা হয়েছে।`);
      }
      if (a.staffId && b.staffId && a.staffId === b.staffId) {
        const tName = options?.teacherNameById?.get(a.staffId) || 'একই শিক্ষক';
        errors.push(`একই পিরিয়ডে ${pairLabel}-এ একই শিক্ষক (${tName}) রাখা যাবে না।`);
      }
      const roomA = normalizeRoomKey(a.room);
      const roomB = normalizeRoomKey(b.room);
      const sameCrossRoomId = Boolean(a.roomId && b.roomId && a.roomId === b.roomId);
      const sameCrossRoomKey = Boolean(roomA && roomB && roomA === roomB);
      if (sameCrossRoomId || sameCrossRoomKey) {
        errors.push(
          `একই পিরিয়ডে ${pairLabel}-এ একই কক্ষ ('${a.room?.trim() || 'নির্বাচিত কক্ষ'}') ব্যবহার করা যাবে না।`
        );
      }
    }
  }

  return Array.from(new Set(errors));
}

export interface RoutineTeacherCandidate {
  id: string;
  name: string;
  designation?: string | null;
  qualification?: string | null;
  departmentId?: string | null;
  department?: { id: string; name: string; code?: string | null } | null;
}

export interface RoutineTeacherSubjectAssignment {
  staffId: string;
  sectionId?: string;
  classSubjectId?: string;
  isActive?: boolean;
  staff?: { id: string; name: string; designation?: string | null } | null;
  classSubject?: {
    id?: string;
    subject?: { id?: string; name?: string | null; nameBn?: string | null } | null;
  } | null;
}

interface SubjectTopicRule {
  departmentTitleBn: string;
  test: string[];
  subjectKeywords: string[];
  deptAndProfileKeywords: string[];
}

function normalizeMatchText(value?: string | null): string {
  return (value ?? '')
    .normalize('NFC')
    .replace(/য়/g, 'য়')
    .replace(/ড়/g, 'ড়')
    .replace(/ঢ়/g, 'ঢ়')
    .trim()
    .toLowerCase();
}

const SUBJECT_TOPIC_RULES: SubjectTopicRule[] = [
  {
    departmentTitleBn: 'সমাজবিজ্ঞান ও মানবিক বিভাগ',
    test: ['বিশ্বপরিচয়', 'সমাজ', 'social'],
    subjectKeywords: ['বিশ্বপরিচয়', 'সমাজ', 'social'],
    deptAndProfileKeywords: ['বিশ্বপরিচয়', 'সমাজ', 'social', 'humanities', 'মানবিক', 'history', 'geography', 'bgs'],
  },
  {
    departmentTitleBn: 'ইতিহাস ও মানবিক বিভাগ',
    test: ['ইতিহাস', 'history'],
    subjectKeywords: ['ইতিহাস', 'history'],
    deptAndProfileKeywords: ['ইতিহাস', 'history', 'মানবিক', 'humanities', 'সমাজ', 'social'],
  },
  {
    departmentTitleBn: 'ব্যবসায় শিক্ষা বিভাগ',
    test: ['হিসাব', 'accounting', 'ব্যবসায়', 'business', 'ফিন্যান্স', 'finance'],
    subjectKeywords: ['হিসাব', 'accounting', 'ব্যবসায়', 'business', 'ফিন্যান্স', 'finance'],
    deptAndProfileKeywords: ['হিসাব', 'account', 'ব্যবসায়', 'business', 'ফিন্যান্স', 'finance', 'বাণিজ্য', 'commerce'],
  },
  {
    departmentTitleBn: 'গার্হস্থ্য বিজ্ঞান বিভাগ',
    test: ['গার্হস্থ্য', 'home science', 'home economics'],
    subjectKeywords: ['গার্হস্থ্য', 'home'],
    deptAndProfileKeywords: ['গার্হস্থ্য', 'home science', 'home economics'],
  },
  {
    departmentTitleBn: 'বাংলা বিভাগ',
    test: ['বাংলা', 'চারুপাঠ', 'আনন্দপাঠ', 'bangla', 'bengali'],
    subjectKeywords: ['বাংলা', 'চারুপাঠ', 'আনন্দপাঠ', 'bangla', 'bengali'],
    deptAndProfileKeywords: ['বাংলা', 'bangla', 'bengali', 'bn'],
  },
  {
    departmentTitleBn: 'ইংরেজি বিভাগ',
    test: ['english', 'ইংরেজি'],
    subjectKeywords: ['english', 'ইংরেজি'],
    deptAndProfileKeywords: ['english', 'ইংরেজি', 'elt', 'eng'],
  },
  {
    departmentTitleBn: 'গণিত বিভাগ',
    test: ['উচ্চতর গণিত', 'higher math', 'গণিত', 'math'],
    subjectKeywords: ['গণিত', 'math'],
    deptAndProfileKeywords: ['গণিত', 'math', 'mathematics'],
  },
  {
    departmentTitleBn: 'বিজ্ঞান বিভাগ (পদার্থবিজ্ঞান)',
    test: ['পদার্থ', 'physics'],
    subjectKeywords: ['পদার্থ', 'physics'],
    deptAndProfileKeywords: ['পদার্থ', 'physic', 'বিজ্ঞান', 'science', 'sci'],
  },
  {
    departmentTitleBn: 'বিজ্ঞান বিভাগ (রসায়ন)',
    test: ['রসায়ন', 'chemistry'],
    subjectKeywords: ['রসায়ন', 'chemistry'],
    deptAndProfileKeywords: ['রসায়ন', 'chem', 'বিজ্ঞান', 'science', 'sci'],
  },
  {
    departmentTitleBn: 'বিজ্ঞান বিভাগ (জীববিজ্ঞান)',
    test: ['জীববিজ্ঞান', 'biology'],
    subjectKeywords: ['জীববিজ্ঞান', 'biology'],
    deptAndProfileKeywords: ['জীববিজ্ঞান', 'জীব', 'biology', 'bio', 'বিজ্ঞান', 'science', 'sci'],
  },
  {
    departmentTitleBn: 'বিজ্ঞান বিভাগ',
    test: ['বিজ্ঞান', 'science'],
    subjectKeywords: ['বিজ্ঞান', 'science', 'পদার্থ', 'রসায়ন', 'জীববিজ্ঞান'],
    deptAndProfileKeywords: ['বিজ্ঞান', 'science', 'sci', 'পদার্থ', 'physic', 'রসায়ন', 'chem', 'জীববিজ্ঞান', 'biology'],
  },
  {
    departmentTitleBn: 'ভূগোল ও মানবিক বিভাগ',
    test: ['ভূগোল', 'geography'],
    subjectKeywords: ['ভূগোল', 'geography'],
    deptAndProfileKeywords: ['ভূগোল', 'geog', 'মানবিক', 'humanities', 'সমাজ', 'social'],
  },
  {
    departmentTitleBn: 'পৌরনীতি ও মানবিক বিভাগ',
    test: ['পৌরনীতি', 'civics'],
    subjectKeywords: ['পৌরনীতি', 'civics'],
    deptAndProfileKeywords: ['পৌরনীতি', 'civic', 'মানবিক', 'humanities', 'সমাজ', 'social'],
  },
  {
    departmentTitleBn: 'অর্থনীতি বিভাগ',
    test: ['অর্থনীতি', 'economics'],
    subjectKeywords: ['অর্থনীতি', 'economics'],
    deptAndProfileKeywords: ['অর্থনীতি', 'econ', 'মানবিক', 'humanities', 'ব্যবসায়', 'commerce', 'business'],
  },
  {
    departmentTitleBn: 'তথ্য ও যোগাযোগ প্রযুক্তি বিভাগ',
    test: ['তথ্য', 'আইসিটি', 'ict', 'computer'],
    subjectKeywords: ['তথ্য', 'আইসিটি', 'ict', 'computer'],
    deptAndProfileKeywords: ['তথ্য', 'আইসিটি', 'ict', 'computer', 'cse'],
  },
  {
    departmentTitleBn: 'ধর্ম ও নৈতিক শিক্ষা বিভাগ',
    test: ['ধর্ম', 'ইসলাম', 'হিন্দু', 'নৈতিক', 'religion', 'islam'],
    subjectKeywords: ['ধর্ম', 'ইসলাম', 'হিন্দু', 'নৈতিক', 'religion', 'islam'],
    deptAndProfileKeywords: ['ধর্ম', 'ইসলাম', 'হিন্দু', 'নৈতিক', 'religion', 'islam', 'kamil', 'fazil'],
  },
  {
    departmentTitleBn: 'কৃষিশিক্ষা বিভাগ',
    test: ['কৃষি', 'agriculture'],
    subjectKeywords: ['কৃষি', 'agriculture'],
    deptAndProfileKeywords: ['কৃষি', 'agri'],
  },
  {
    departmentTitleBn: 'শারীরিক শিক্ষা বিভাগ',
    test: ['শারীরিক', 'physical'],
    subjectKeywords: ['শারীরিক', 'physical'],
    deptAndProfileKeywords: ['শারীরিক', 'physical', 'b.p.ed', 'm.p.ed'],
  },
  {
    departmentTitleBn: 'চারু ও কারুকলা বিভাগ',
    test: ['চারু', 'কারু', 'arts', 'craft'],
    subjectKeywords: ['চারু', 'কারু', 'art', 'craft'],
    deptAndProfileKeywords: ['চারু', 'কারু', 'art', 'craft', 'fine'],
  },
  {
    departmentTitleBn: 'কর্ম ও ক্যারিয়ার শিক্ষা',
    test: ['কর্ম', 'জীবনমুখী', 'ক্যারিয়ার', 'career'],
    subjectKeywords: ['কর্ম', 'ক্যারিয়ার', 'career'],
    deptAndProfileKeywords: ['কর্ম', 'ক্যারিয়ার', 'career', 'work'],
  },
];

function containsWordOrSubstr(haystack: string, keyword: string): boolean {
  if (!haystack || !keyword) return false;
  if (/^[a-z]{2,3}$/.test(keyword)) {
    const pattern = new RegExp(`(?:^|[^a-z])${keyword}(?:$|[^a-z])`, 'i');
    return pattern.test(haystack);
  }
  return haystack.includes(keyword);
}

export function filterAndRankTeachersForSubject<T extends RoutineTeacherCandidate>(params: {
  teachers: T[];
  classSubjectId: string;
  sectionId?: string;
  subjectName?: string;
  subjectNameBn?: string | null;
  sectionAssignments: RoutineTeacherSubjectAssignment[];
  schoolAssignments?: RoutineTeacherSubjectAssignment[];
}): {
  teachers: T[];
  allTeachers: T[];
  assignedStaffId?: string;
  departmentTitleBn?: string;
  isFilteredBySubject: boolean;
  isFallbackAll: boolean;
} {
  const {
    teachers,
    classSubjectId,
    sectionId,
    subjectName,
    subjectNameBn,
    sectionAssignments,
    schoolAssignments = sectionAssignments,
  } = params;

  if (!classSubjectId) {
    return {
      teachers,
      allTeachers: teachers,
      assignedStaffId: undefined,
      departmentTitleBn: undefined,
      isFilteredBySubject: false,
      isFallbackAll: false,
    };
  }

  const assigned = sectionAssignments.find(
    (a) =>
      a.classSubjectId === classSubjectId &&
      a.isActive !== false &&
      (!sectionId || !a.sectionId || a.sectionId === sectionId)
  );
  const assignedStaffId = assigned?.staffId;

  const baseList: T[] =
    assignedStaffId && !teachers.some((t) => t.id === assignedStaffId)
      ? [
          {
            id: assignedStaffId,
            name: assigned?.staff?.name || 'নির্ধারিত শিক্ষক',
            designation: assigned?.staff?.designation ?? null,
          } as T,
          ...teachers,
        ]
      : teachers;

  const normalizedSub = `${normalizeMatchText(subjectName)} ${normalizeMatchText(subjectNameBn)}`.trim();
  const rule = SUBJECT_TOPIC_RULES.find((r) =>
    r.test.some((t) => normalizedSub.includes(normalizeMatchText(t)))
  );

  const sameFamilyAssignedStaffIds = new Set<string>();
  for (const a of schoolAssignments) {
    if (a.isActive === false) continue;
    if (a.classSubjectId === classSubjectId) {
      sameFamilyAssignedStaffIds.add(a.staffId);
      continue;
    }
    if (rule) {
      const aSubText = `${normalizeMatchText(a.classSubject?.subject?.name)} ${normalizeMatchText(a.classSubject?.subject?.nameBn)}`.trim();
      if (rule.subjectKeywords.some((kw) => containsWordOrSubstr(aSubText, normalizeMatchText(kw)))) {
        sameFamilyAssignedStaffIds.add(a.staffId);
      }
    }
  }

  const scoreTeacher = (teacher: T): number => {
    if (assignedStaffId && teacher.id === assignedStaffId) return 4;
    if (rule) {
      const deptText = `${normalizeMatchText(teacher.department?.name)} ${normalizeMatchText(teacher.department?.code)}`.trim();
      if (
        deptText &&
        rule.deptAndProfileKeywords.some((kw) =>
          containsWordOrSubstr(deptText, normalizeMatchText(kw))
        )
      ) {
        return 3;
      }
    }
    if (sameFamilyAssignedStaffIds.has(teacher.id)) return 2;
    if (rule) {
      const profileText = `${normalizeMatchText(teacher.designation)} ${normalizeMatchText(teacher.qualification)}`.trim();
      if (
        profileText &&
        rule.deptAndProfileKeywords.some((kw) =>
          containsWordOrSubstr(profileText, normalizeMatchText(kw))
        )
      ) {
        return 1;
      }
    }
    return 0;
  };

  const matched = baseList
    .map((teacher, index) => ({ teacher, score: scoreTeacher(teacher), index }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.teacher);

  const departmentTitleBn =
    rule?.departmentTitleBn ??
    (subjectNameBn || subjectName ? `${subjectNameBn || subjectName} বিভাগ` : 'সংশ্লিষ্ট বিভাগ');

  if (matched.length > 0) {
    return {
      teachers: matched,
      allTeachers: baseList,
      assignedStaffId,
      departmentTitleBn,
      isFilteredBySubject: true,
      isFallbackAll: false,
    };
  }

  return {
    teachers: baseList,
    allTeachers: baseList,
    assignedStaffId,
    departmentTitleBn,
    isFilteredBySubject: false,
    isFallbackAll: true,
  };
}

export interface DepartmentGroupedTeachers<T extends RoutineTeacherCandidate> {
  groups: Array<{
    label: string;
    isRecommended: boolean;
    teachers: T[];
  }>;
  assignedStaffId?: string;
  departmentTitleBn?: string;
}

/**
 * Organizes ALL active teachers into two clear sections for routine and teacher
 * assignment dropdowns:
 *   1. Selected subject's Bangla department headline (assigned + department/subject teachers first)
 *   2. "অন্যান্য" headline (all remaining active teachers so admins can still pick anyone)
 */
export function groupTeachersByDepartmentForSubject<
  T extends RoutineTeacherCandidate,
>(params: {
  teachers: T[];
  classSubjectId: string;
  sectionId?: string;
  subjectName?: string;
  subjectNameBn?: string | null;
  sectionAssignments: RoutineTeacherSubjectAssignment[];
  schoolAssignments?: RoutineTeacherSubjectAssignment[];
}): DepartmentGroupedTeachers<T> {
  const ranked = filterAndRankTeachersForSubject(params);
  const recommendedTeachers = ranked.isFilteredBySubject ? ranked.teachers : [];
  const recommendedIds = new Set(recommendedTeachers.map((t) => t.id));
  const remaining = ranked.allTeachers.filter((t) => !recommendedIds.has(t.id));

  const groups: DepartmentGroupedTeachers<T>['groups'] = [];
  if (recommendedTeachers.length > 0) {
    groups.push({
      label: ranked.departmentTitleBn || 'সংশ্লিষ্ট বিভাগ',
      isRecommended: true,
      teachers: recommendedTeachers,
    });
  }

  if (remaining.length > 0) {
    groups.push({
      label: recommendedTeachers.length > 0 ? 'অন্যান্য' : ranked.departmentTitleBn ? 'অন্যান্য' : '',
      isRecommended: false,
      teachers: remaining,
    });
  }

  return {
    groups,
    assignedStaffId: ranked.assignedStaffId,
    departmentTitleBn: ranked.departmentTitleBn,
  };
}
