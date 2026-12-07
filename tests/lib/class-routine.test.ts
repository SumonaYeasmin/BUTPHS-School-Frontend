import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterAndRankTeachersForSubject,
  findRoutineDraftErrors,
  groupTeachersByDepartmentForSubject,
  normalizeRoomKey,
  type RoutineConflictSlot,
} from '@/src/lib/classRoutine';
import { WeekDay } from '@/src/types/enums';

const baseSlots: RoutineConflictSlot[] = [
  {
    id: 'slot-6a-wed-2',
    class: { id: 'cls-6', name: 'Class 6', nameBn: '৬ষ্ঠ শ্রেণি', numericValue: 6 },
    section: { id: 'sec-6a', name: 'ক' },
    group: null,
    day: WeekDay.WEDNESDAY,
    periodNumber: 2,
    isBreak: false,
    room: 'রুম ১০১',
    subject: { id: 'sub-bgs', classSubjectId: 'cs-6-bgs', name: 'বাংলাদেশ ও বিশ্বপরিচয়' },
    teacher: { id: 'staff-1', name: 'নাসরিন সুলতানা' },
    isActive: true,
  },
];

test('Class routine room normalization and conflict validation', async (t) => {
  await t.test('normalizeRoomKey unifies Bangla/English numerals and room prefixes', () => {
    assert.equal(normalizeRoomKey('রুম ১০১'), '101');
    assert.equal(normalizeRoomKey('১০১'), '101');
    assert.equal(normalizeRoomKey('101'), '101');
    assert.equal(normalizeRoomKey('Room-101'), '101');
    assert.equal(normalizeRoomKey('রুম নং ১০১'), '101');
    assert.notEqual(normalizeRoomKey('পদার্থবিজ্ঞান ল্যাব'), normalizeRoomKey('রসায়ন ল্যাব'));
  });

  await t.test('blocks duplicate subject on the same day in the same section', () => {
    const errors = findRoutineDraftErrors(
      [
        {
          sectionId: 'sec-6a',
          classSubjectId: 'cs-6-bgs',
          staffId: 'staff-2',
          day: WeekDay.WEDNESDAY,
          periodNumber: 3,
          room: 'রুম ১০১',
        },
      ],
      baseSlots
    );
    assert.ok(errors.some((e) => e.includes('বাংলাদেশ ও বিশ্বপরিচয়')));
  });

  await t.test('allows same section homeroom across different periods on the same day with a different subject', () => {
    const errors = findRoutineDraftErrors(
      [
        {
          sectionId: 'sec-6a',
          classSubjectId: 'cs-6-math',
          staffId: 'staff-2',
          day: WeekDay.WEDNESDAY,
          periodNumber: 3,
          room: 'রুম ১০১',
        },
      ],
      baseSlots
    );
    assert.equal(errors.length, 0);
  });

  await t.test('blocks room double-booking across classes even with variant room formats', () => {
    const errors = findRoutineDraftErrors(
      [
        {
          sectionId: 'sec-7a',
          classSubjectId: 'cs-7-math',
          staffId: 'staff-2',
          day: WeekDay.WEDNESDAY,
          periodNumber: 2,
          room: '101',
        },
      ],
      baseSlots
    );
    assert.ok(errors.some((e) => e.includes('কক্ষ')));
  });

  await t.test('blocks teacher clash across different sections in the same period', () => {
    const errors = findRoutineDraftErrors(
      [
        {
          sectionId: 'sec-7a',
          classSubjectId: 'cs-7-bgs',
          staffId: 'staff-1',
          day: WeekDay.WEDNESDAY,
          periodNumber: 2,
          room: 'রুম ২০২',
        },
      ],
      baseSlots
    );
    assert.ok(errors.some((e) => e.includes('শিক্ষক')));
  });

  await t.test('blocks cross-group duplicate room or teacher inside parallel 9-10 group slots', () => {
    const errors = findRoutineDraftErrors(
      [
        {
          sectionId: 'sec-9a',
          groupId: 'grp-sci',
          classSubjectId: 'cs-9-phy',
          staffId: 'staff-4',
          day: WeekDay.SUNDAY,
          periodNumber: 1,
          room: 'রুম ২০৫',
          labelPrefix: 'বিজ্ঞান বিভাগ',
        },
        {
          sectionId: 'sec-9a',
          groupId: 'grp-hum',
          classSubjectId: 'cs-9-his',
          staffId: 'staff-4',
          day: WeekDay.SUNDAY,
          periodNumber: 1,
          room: '205',
          labelPrefix: 'মানবিক বিভাগ',
        },
      ],
      []
    );
    assert.ok(errors.some((e) => e.includes('একই শিক্ষক')));
    assert.ok(errors.some((e) => e.includes('একই কক্ষ')));
  });

  await t.test('excludes current slot when editing an existing slot', () => {
    const errors = findRoutineDraftErrors(
      [
        {
          sectionId: 'sec-6a',
          classSubjectId: 'cs-6-bgs',
          staffId: 'staff-1',
          day: WeekDay.WEDNESDAY,
          periodNumber: 2,
          room: 'রুম ১০১',
        },
      ],
      baseSlots,
      { excludeId: 'slot-6a-wed-2' }
    );
    assert.equal(errors.length, 0);
  });

  await t.test('live validation mode produces zero errors before a subject is selected on an empty period', () => {
    const errors = findRoutineDraftErrors(
      [
        {
          sectionId: 'sec-6a',
          classSubjectId: '',
          staffId: '',
          day: WeekDay.WEDNESDAY,
          periodNumber: 4,
          room: 'রুম ১০১',
        },
      ],
      baseSlots,
      { requireSubjectAndRoom: false }
    );
    assert.equal(errors.length, 0);
  });

  await t.test('filters teachers strictly by subject department & subject assignments with assigned teacher first', () => {
    const teachers = [
      { id: 't-math', name: 'গণিত শিক্ষক', department: { id: 'd-math', name: 'গণিত বিভাগ', code: 'MATH' } },
      { id: 't-bn-dept', name: 'কাজী ফারহানা', department: { id: 'd-bn', name: 'বাংলা বিভাগ', code: 'BN' } },
      { id: 't-bn-paper2', name: 'কাজী জুলহাস', designation: 'সহকারী শিক্ষক' },
      { id: 't-bn-assigned', name: 'আব্দুস ছাত্তার', designation: 'সিনিয়র শিক্ষক' },
      { id: 't-eng', name: 'ইংরেজি শিক্ষক', department: { id: 'd-eng', name: 'English Department', code: 'ENG' } },
    ];

    const sectionAssignments = [
      { staffId: 't-bn-assigned', sectionId: 'sec-6a', classSubjectId: 'cs-6-bn1', isActive: true },
    ];
    const schoolAssignments = [
      ...sectionAssignments,
      {
        staffId: 't-bn-paper2',
        sectionId: 'sec-7a',
        classSubjectId: 'cs-7-bn2',
        isActive: true,
        classSubject: { subject: { name: 'বাংলা ২য় পত্র' } },
      },
    ];

    const result = filterAndRankTeachersForSubject({
      teachers,
      classSubjectId: 'cs-6-bn1',
      sectionId: 'sec-6a',
      subjectName: 'বাংলা ১ম পত্র',
      sectionAssignments,
      schoolAssignments,
    });

    assert.equal(result.isFilteredBySubject, true);
    assert.equal(result.isFallbackAll, false);
    assert.equal(result.assignedStaffId, 't-bn-assigned');
    assert.deepEqual(
      result.teachers.map((t) => t.id),
      ['t-bn-assigned', 't-bn-dept', 't-bn-paper2']
    );

    // Ensure "বাংলাদেশ ও বিশ্বপরিচয়" does NOT mis-match "বাংলা" department teachers
    const bgsResult = filterAndRankTeachersForSubject({
      teachers,
      classSubjectId: 'cs-6-bgs',
      sectionId: 'sec-6a',
      subjectName: 'বাংলাদেশ ও বিশ্বপরিচয়',
      sectionAssignments,
      schoolAssignments,
    });
    assert.equal(bgsResult.isFallbackAll, true);
    assert.equal(bgsResult.teachers.length, teachers.length);
  });

  await t.test('excludeIds excludes all parallel group slots during batch group edit', () => {
    const existingGroupSlots: RoutineConflictSlot[] = [
      {
        id: 'slot-9a-sun-1-sci',
        class: { id: 'cls-9', name: 'Class 9', numericValue: 9 },
        section: { id: 'sec-9a', name: 'ক' },
        group: { id: 'grp-sci', name: 'Science' },
        day: WeekDay.SUNDAY,
        periodNumber: 1,
        isBreak: false,
        room: '৩০১',
        subject: { id: 'sub-phy', classSubjectId: 'cs-9-phy', name: 'পদার্থবিজ্ঞান' },
        teacher: { id: 'staff-sci', name: 'Md. Sajan' },
        isActive: true,
      },
      {
        id: 'slot-9a-sun-1-hum',
        class: { id: 'cls-9', name: 'Class 9', numericValue: 9 },
        section: { id: 'sec-9a', name: 'ক' },
        group: { id: 'grp-hum', name: 'Humanities' },
        day: WeekDay.SUNDAY,
        periodNumber: 1,
        isBreak: false,
        room: '২০৬',
        subject: { id: 'sub-his', classSubjectId: 'cs-9-his', name: 'ইতিহাস' },
        teacher: { id: 'staff-hum', name: 'Afroja Sultana Munni' },
        isActive: true,
      },
    ];

    const batchErrors = findRoutineDraftErrors(
      [
        {
          sectionId: 'sec-9a',
          groupId: 'grp-sci',
          classSubjectId: 'cs-9-phy',
          staffId: 'staff-hum',
          day: WeekDay.SUNDAY,
          periodNumber: 1,
          room: '২০৬',
          labelPrefix: 'বিজ্ঞান বিভাগ',
        },
        {
          sectionId: 'sec-9a',
          groupId: 'grp-hum',
          classSubjectId: 'cs-9-his',
          staffId: 'staff-sci',
          day: WeekDay.SUNDAY,
          periodNumber: 1,
          room: '৩০১',
          labelPrefix: 'মানবিক বিভাগ',
        },
      ],
      existingGroupSlots,
      { excludeIds: ['slot-9a-sun-1-sci', 'slot-9a-sun-1-hum'] }
    );
    assert.equal(batchErrors.length, 0);
  });

  await t.test('groupTeachersByDepartmentForSubject places matching department headline first and puts remaining teachers under অন্যান্য', () => {
    const teachers = [
      { id: 't-unassigned', name: 'সাধারণ শিক্ষক' },
      { id: 't-math', name: 'গণিত শিক্ষক', department: { id: 'd-math', name: 'গণিত বিভাগ', code: 'MATH' } },
      { id: 't-bn-dept', name: 'বাংলা শিক্ষক', department: { id: 'd-bn', name: 'বাংলা বিভাগ', code: 'BN' } },
      { id: 't-eng', name: 'ইংরেজি শিক্ষক', department: { id: 'd-eng', name: 'ইংরেজি বিভাগ', code: 'ENG' } },
    ];

    const grouped = groupTeachersByDepartmentForSubject({
      teachers,
      classSubjectId: 'cs-6-bn2',
      sectionId: 'sec-6a',
      subjectName: 'বাংলা ২য় পত্র',
      sectionAssignments: [],
      schoolAssignments: [],
    });

    assert.equal(grouped.groups.length, 2);
    assert.equal(grouped.groups[0].isRecommended, true);
    assert.equal(grouped.groups[0].label, 'বাংলা বিভাগ');
    assert.deepEqual(
      grouped.groups[0].teachers.map((t) => t.id),
      ['t-bn-dept']
    );
    assert.equal(grouped.groups[1].isRecommended, false);
    assert.equal(grouped.groups[1].label, 'অন্যান্য');
    assert.deepEqual(
      grouped.groups[1].teachers.map((t) => t.id),
      ['t-unassigned', 't-math', 't-eng']
    );
  });
});
