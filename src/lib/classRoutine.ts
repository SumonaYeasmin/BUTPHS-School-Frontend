import { WeekDay } from '@/src/types/enums';

export const PERIOD_META = [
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
] as const;

export const SCHOOL_DAYS = [
  WeekDay.SUNDAY,
  WeekDay.MONDAY,
  WeekDay.TUESDAY,
  WeekDay.WEDNESDAY,
  WeekDay.THURSDAY,
] as const;

export function periodClock(period: number) {
  return PERIOD_META.find((item) => item.period === period) ?? PERIOD_META[0];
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
    requireSubjectAndRoom?: boolean;
    classNameById?: Map<string, string>;
    groupNameById?: Map<string, string>;
    subjectNameByClassSubjectId?: Map<string, string>;
    teacherNameById?: Map<string, string>;
  }
): string[] {
  const errors: string[] = [];
  const requireFields = options?.requireSubjectAndRoom ?? true;
  const activeSlots = existingSlots.filter(
    (s) => s.isActive !== false && (!options?.excludeId || s.id !== options.excludeId)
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
