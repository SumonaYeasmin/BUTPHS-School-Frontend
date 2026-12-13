'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle,
  Clock,
  FileText,
  GripVertical,
  Layers,
  Lightbulb,
  Pencil,
  Plus,
  Printer,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  useGetSchoolClassesQuery,
  useGetSectionsQuery,
  useGetClassSubjectsQuery,
  useGetClassRoutinesQuery,
  useCreateClassRoutineMutation,
  useUpdateClassRoutineMutation,
  useDeleteClassRoutineMutation,
  useGetTeacherAssignmentsQuery,
  useGetAcademicGroupsQuery,
  useGetRoomsQuery,
  useGetSubjectsQuery,
  useGetClassTeachersQuery,
  type ClassRoutineSlot,
} from '@/src/services/academic';

const isUuid = (id?: string) =>
  Boolean(id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));
import { useGetStaffQuery } from '@/src/features/staff/api/staff.api';
import { formatNumber } from '@/src/lib/formatters';
import {
  filterAndRankTeachersForSubject,
  findRoutineDraftErrors,
  getTodayWeekDay,
  groupTeachersByDepartmentForSubject,
  normalizeRoomKey,
  periodClock,
  splitPeriodsAtBreak,
  type RoutineDraftEntry,
} from '@/src/lib/classRoutine';
import { ENUM_LABELS } from '@/src/lib/constants/enums';
import { useSchoolSchedule } from '@/src/features/institution/hooks/useSchoolSchedule';
import { usePortalSchoolIdentity } from '@/src/features/institution/hooks/useSchoolProfile';
import { cn, triggerPrint } from '@/src/lib/utils/cn';
import { ConfirmDialog, LoadingSkeleton, SchoolEmblem } from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { Button, Card, FormField, Modal, Select } from '@/src/components/ui/primitives';
import type { AcademicGroup, AcademicYear, SchoolClass, Section } from '@/src/types/entities';
import { RoomType, StaffStatus, StaffType, WeekDay } from '@/src/types/enums';

const DAY_LABEL = {
  [WeekDay.SUNDAY]: ['রবিবার', 'Sunday'],
  [WeekDay.MONDAY]: ['সোমবার', 'Monday'],
  [WeekDay.TUESDAY]: ['মঙ্গলবার', 'Tuesday'],
  [WeekDay.WEDNESDAY]: ['বুধবার', 'Wednesday'],
  [WeekDay.THURSDAY]: ['বৃহস্পতিবার', 'Thursday'],
} as const;

type RoutineViewMode = 'section' | 'teacher';

export function AcademicRoutine({
  year,
}: {
  year: AcademicYear;
}) {
  // Working days, periods and tiffin break come from the admin-managed school
  // schedule (/admin/academic/school-schedule); the server enforces the same rules.
  const schoolSchedule = useSchoolSchedule();
  const schedulePeriods = schoolSchedule.periods;
  const scheduleDays = schoolSchedule.schoolDays;
  const hasBreak = schoolSchedule.breakAfterPeriod !== null;
  const { before: periodsBeforeBreak, after: periodsAfterBreak } = splitPeriodsAtBreak(
    schedulePeriods,
    schoolSchedule.breakAfterPeriod
  );
  const schoolIdentity = usePortalSchoolIdentity();

  // API Mutations
  const [createRoutine, { isLoading: adding }] = useCreateClassRoutineMutation();
  const [updateRoutine, { isLoading: updating }] = useUpdateClassRoutineMutation();
  const [deleteRoutine] = useDeleteClassRoutineMutation();

  const [viewMode, setViewMode] = useState<RoutineViewMode>('section');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<'ALL' | string>('ALL');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  // 1. Fetch real Classes
  const { data: realClasses, isLoading: classesLoading } = useGetSchoolClassesQuery();
  const classList: SchoolClass[] = useMemo(
    () => [...(realClasses ?? [])].sort((a, b) => a.numericValue - b.numericValue),
    [realClasses]
  );

  // Keep classId synchronized with real classes
  useEffect(() => {
    if (classList.length > 0 && (!classId || !classList.some((c) => c.id === classId))) {
      setClassId(classList[0].id);
    }
  }, [classList, classId]);

  const schoolClass = classList.find((item) => item.id === classId) ?? classList[0];
  const usesGroup = Boolean(schoolClass && schoolClass.numericValue >= 9);

  // 2. Fetch Groups (Science, Humanities, Business Studies), Subjects & Rooms
  const { data: realGroups } = useGetAcademicGroupsQuery();
  const groupList: AcademicGroup[] = realGroups ?? [];
  const { data: subjectsList = [] } = useGetSubjectsQuery();
  const { data: allRooms = [] } = useGetRoomsQuery();
  const activeRooms = useMemo(() => allRooms.filter((r) => r.isActive), [allRooms]);
  const roomById = useMemo(() => new Map(allRooms.map((r) => [r.id, r])), [allRooms]);

  // 3. Fetch real Sections for selected class
  const { data: realSections } = useGetSectionsQuery(
    schoolClass?.id ? { classId: schoolClass.id } : undefined,
    { skip: !schoolClass?.id }
  );
  const sections: Section[] = useMemo(
    () =>
      (realSections ?? [])
        .filter((s) => s.isActive)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name, 'bn')),
    [realSections]
  );

  // Keep sectionId synchronized
  useEffect(() => {
    if (sections.length > 0 && (!sectionId || !sections.some((s) => s.id === sectionId))) {
      setSectionId(sections[0].id);
    }
  }, [sections, sectionId]);

  const effectiveSectionId = sections.some((s) => s.id === sectionId)
    ? sectionId
    : sections[0]?.id ?? '';
  const section = sections.find((item) => item.id === effectiveSectionId);

  // 4. Fetch real Teachers
  const { data: realStaff } = useGetStaffQuery({
    staffType: StaffType.TEACHER,
    status: StaffStatus.ACTIVE,
    limit: 100,
  });
  const teachers = realStaff ?? [];

  // Keep selected teacher synchronized
  useEffect(() => {
    if (teachers.length > 0 && (!selectedTeacherId || !teachers.some((t) => t.id === selectedTeacherId))) {
      setSelectedTeacherId(teachers[0].id);
    }
  }, [teachers, selectedTeacherId]);

  const effectiveTeacherId = teachers.some((t) => t.id === selectedTeacherId)
    ? selectedTeacherId
    : teachers[0]?.id ?? '';
  const selectedTeacher = teachers.find((t) => t.id === effectiveTeacherId) ?? null;

  // 5. Fetch real Class Subjects for selected class
  const { data: realClassSubjects } = useGetClassSubjectsQuery(
    schoolClass?.id && isUuid(year?.id)
      ? { academicYearId: year.id, classId: schoolClass.id, isActive: true, limit: 200 }
      : undefined,
    { skip: !schoolClass?.id || !isUuid(year?.id) }
  );
  const classSubjects = realClassSubjects ?? [];

  // 6. Fetch active Teacher Assignments for the academic year (section + school-wide subject matches)
  const { data: realYearAssignments } = useGetTeacherAssignmentsQuery(
    isUuid(year?.id)
      ? { academicYearId: year.id, isActive: true, limit: 500 }
      : undefined,
    { skip: !isUuid(year?.id) }
  );
  const yearAssignments = realYearAssignments ?? [];
  const assignments = useMemo(
    () => yearAssignments.filter((a) => a.sectionId === effectiveSectionId),
    [yearAssignments, effectiveSectionId]
  );

  // 7. Fetch real Class Routines for academic year
  const { data: realRoutines, isLoading: routinesLoading } = useGetClassRoutinesQuery(
    isUuid(year?.id) ? { academicYearId: year.id } : undefined,
    { skip: !isUuid(year?.id) }
  );
  const yearRoutines = realRoutines ?? [];

  // 8. Fetch real Class Teachers for academic year
  const { data: classTeachersList = [] } = useGetClassTeachersQuery(
    isUuid(year?.id) ? { academicYearId: year.id } : undefined,
    { skip: !isUuid(year?.id) }
  );

  // Slots for the active section
  const slots = useMemo(
    () =>
      yearRoutines.filter((slot) => {
        const secId = slot.section?.id;
        return secId === effectiveSectionId;
      }),
    [yearRoutines, effectiveSectionId]
  );

  // Slots for the active teacher
  const teacherSlots = useMemo(
    () =>
      yearRoutines.filter((slot) => {
        const stId = slot.teacher?.id;
        return stId === effectiveTeacherId;
      }),
    [yearRoutines, effectiveTeacherId]
  );

  // Class Teacher
  const realClassTeacherEntry = classTeachersList.find(
    (row) => row.sectionId === effectiveSectionId && row.academicYearId === year.id
  );
  const classTeacher = realClassTeacherEntry?.staff
    ? realClassTeacherEntry.staff
    : realClassTeacherEntry
    ? teachers.find((member) => member.id === realClassTeacherEntry.staffId) ?? null
    : null;

  const today = getTodayWeekDay();

  // Drag and Drop & Form State
  const [dragRoutineId, setDragRoutineId] = useState<string | null>(null);
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);
  const [editingSlot, setEditingSlot] = useState<any | null>(null);
  const [editingGroupIds, setEditingGroupIds] = useState<{
    science?: string;
    humanities?: string;
    business?: string;
  } | null>(null);
  const [routineType, setRoutineType] = useState<'single' | 'group'>('single');
  const [form, setForm] = useState({
    groupId: '',
    classSubjectId: '',
    staffId: '',
    teacherAssignmentId: '',
    day: WeekDay.SUNDAY,
    periodNumber: 1,
    roomId: '',
    room: '',
    isBreak: false,
  });

  // A new slot must never default to a weekly holiday (e.g. if Sunday is made a holiday).
  useEffect(() => {
    if (editingRoutineId || editingGroupIds) return;
    if (scheduleDays.length > 0 && !scheduleDays.includes(form.day)) {
      setForm((prev) => ({ ...prev, day: scheduleDays[0] }));
    }
  }, [scheduleDays, form.day, editingRoutineId, editingGroupIds]);

  const [groupForm, setGroupForm] = useState({
    science: {
      classSubjectId: '',
      staffId: '',
      roomId: '',
    },
    humanities: {
      classSubjectId: '',
      staffId: '',
      roomId: '',
    },
    business: {
      classSubjectId: '',
      staffId: '',
      roomId: '',
    },
  });

  const [composerOpen, setComposerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    ids: string[];
    dayLabel: string;
    periodLabel: string;
    subjectTitle: string;
    isGroupBatch?: boolean;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isEditingGroup = Boolean(
    editingGroupIds && Object.values(editingGroupIds).some(Boolean)
  );
  const isEditingModal = Boolean(editingRoutineId || isEditingGroup);

  const firstOpenSlot = useMemo(() => {
    if (!effectiveSectionId || routinesLoading) return null;
    for (const d of scheduleDays) {
      for (const p of schedulePeriods) {
        const cell = slots.filter((s) => s.day === d && s.periodNumber === p.period);
        if (cell.length === 0) {
          return { day: d, period: p.period };
        }
        if (usesGroup) {
          const hasBreakOrCommon = cell.some((s) => s.isBreak || !s.group);
          const filledGroups = new Set(cell.map((s) => s.group?.id).filter(Boolean)).size;
          if (!hasBreakOrCommon && filledGroups < Math.max(1, groupList.length)) {
            return { day: d, period: p.period };
          }
        }
      }
    }
    return null;
  }, [effectiveSectionId, routinesLoading, slots, usesGroup, groupList.length, scheduleDays, schedulePeriods]);

  const schoolName = schoolIdentity.name;

  // Metrics
  const uniqueTeachersInSection = new Set(
    slots.map((s) => s.teacher?.id).filter(Boolean)
  ).size;
  const maxWeeklySlots = scheduleDays.length * schedulePeriods.length;
  const teacherFreeSlots = Math.max(0, maxWeeklySlots - teacherSlots.length);

  // Group Entities
  const scienceGroup = groupList.find((g) => g.name === 'Science');
  const humanitiesGroup = groupList.find((g) => g.name === 'Humanities');
  const businessGroup = groupList.find((g) => g.name === 'Business Studies');

  // Filtered Subject Lists
  const scienceSubjects = useMemo(() => {
    if (!scienceGroup) return [];
    return classSubjects.filter((cs) => cs.groupId === scienceGroup.id);
  }, [classSubjects, scienceGroup]);

  const humanitiesSubjects = useMemo(() => {
    if (!humanitiesGroup) return [];
    return classSubjects.filter((cs) => cs.groupId === humanitiesGroup.id);
  }, [classSubjects, humanitiesGroup]);

  const businessSubjects = useMemo(() => {
    if (!businessGroup) return [];
    return classSubjects.filter((cs) => cs.groupId === businessGroup.id);
  }, [classSubjects, businessGroup]);

  const commonSubjects = useMemo(() => {
    if (!usesGroup) return classSubjects;
    return classSubjects.filter((cs) => !cs.groupId);
  }, [classSubjects, usesGroup]);

  const selectableSubjects = useMemo(() => {
    let list: any[] = classSubjects;
    if (!usesGroup) {
      list = classSubjects;
    } else if (editingRoutineId) {
      if (form.groupId) {
        list = classSubjects.filter((cs) => cs.groupId === form.groupId);
      } else {
        list = classSubjects;
      }
    } else {
      list = commonSubjects;
    }

    // CRITICAL: Ensure currently selected classSubjectId is ALWAYS present in the options list
    if (form.classSubjectId && !list.some((cs) => cs.id === form.classSubjectId)) {
      const matchInAll = classSubjects.find((cs) => cs.id === form.classSubjectId);
      if (matchInAll) {
        list = [matchInAll, ...list];
      } else {
        const subName =
          editingSlot?.subject?.name ||
          subjectsList.find((s) => s.id === form.classSubjectId)?.name ||
          resolveSubjectName(editingSlot) ||
          'নির্বাচিত বিষয়';
        const fallbackCs = {
          id: form.classSubjectId,
          subjectId: editingSlot?.subject?.id || form.classSubjectId,
          subject: {
            id: editingSlot?.subject?.id || form.classSubjectId,
            name: subName,
          },
          groupId: form.groupId || null,
        };
        list = [fallbackCs, ...list];
      }
    }
    return list;
  }, [classSubjects, usesGroup, editingRoutineId, form.groupId, form.classSubjectId, commonSubjects, editingSlot]);

  // Smart subject-wise teacher matcher & sorter
  const getAssignedStaffForSubject = (classSubjectId: string) => {
    if (!classSubjectId) return undefined;
    return assignments.find(
      (a) => a.classSubjectId === classSubjectId && a.isActive !== false
    );
  };

  const getSubjectTeacherMatch = (classSubjectId: string) => {
    const targetCs = classSubjects.find((cs) => cs.id === classSubjectId);
    const subjectMeta = targetCs
      ? subjectsList.find((s) => s.id === targetCs.subjectId)
      : undefined;
    const subName = targetCs?.subject?.name || subjectMeta?.name || '';
    const subNameBn = subjectMeta?.nameBn ?? null;

    return filterAndRankTeachersForSubject({
      teachers,
      classSubjectId,
      sectionId: effectiveSectionId,
      subjectName: subName,
      subjectNameBn: subNameBn,
      sectionAssignments: assignments,
      schoolAssignments: yearAssignments,
    });
  };

  const getTeachersForSubject = (classSubjectId: string) =>
    getSubjectTeacherMatch(classSubjectId).teachers;

  const renderTeacherSelectOptions = (targetClassSubjectId: string, selectedStaffId?: string) => {
    const targetCs = classSubjects.find((cs) => cs.id === targetClassSubjectId);
    const subjectMeta = targetCs
      ? subjectsList.find((s) => s.id === targetCs.subjectId)
      : undefined;
    const subName = targetCs?.subject?.name || subjectMeta?.name || '';
    const subNameBn = subjectMeta?.nameBn ?? null;

    const { assignedStaffId, groups } = groupTeachersByDepartmentForSubject({
      teachers,
      classSubjectId: targetClassSubjectId,
      sectionId: effectiveSectionId,
      subjectName: subName,
      subjectNameBn: subNameBn,
      sectionAssignments: assignments,
      schoolAssignments: yearAssignments,
    });

    const missingSelected =
      selectedStaffId &&
      !groups.some((g) => g.teachers.some((t) => t.id === selectedStaffId));

    const extraOption = missingSelected
      ? (() => {
          const fallbackTeacher =
            teachers.find((t) => t.id === selectedStaffId) ||
            ({
              id: selectedStaffId,
              name: editingSlot?.teacher?.name || 'নির্ধারিত শিক্ষক',
            } as any);
          return (
            <option key={fallbackTeacher.id} value={fallbackTeacher.id}>
              {fallbackTeacher.name}
            </option>
          );
        })()
      : null;

    const renderOpt = (t: any) => {
      const isAssigned = Boolean(assignedStaffId && t.id === assignedStaffId);
      const deptLabel = t.department?.name ? ` (${t.department.name})` : '';
      return (
        <option key={t.id} value={t.id}>
          {t.name}
          {deptLabel}
          {isAssigned ? ' ★ (নির্ধারিত শিক্ষক)' : ''}
        </option>
      );
    };

    return (
      <>
        {extraOption}
        {groups.map((grp, idx) =>
          grp.label ? (
            <optgroup key={`${grp.label}-${idx}`} label={grp.label}>
              {grp.teachers.map(renderOpt)}
            </optgroup>
          ) : (
            grp.teachers.map(renderOpt)
          )
        )}
      </>
    );
  };

  const resolveRoomDisplay = (roomIdValue?: string, fallbackRoomText?: string | null) => {
    if (roomIdValue) {
      const meta = roomById.get(roomIdValue);
      if (meta) return meta.roomNumber;
    }
    return fallbackRoomText?.trim() || '';
  };

  const renderRoomSelectOptions = (selectedRoomId?: string) => {
    const busyAtSlot = yearRoutines.filter(
      (s) =>
        s.isActive !== false &&
        s.id !== editingRoutineId &&
        s.day === form.day &&
        s.periodNumber === form.periodNumber
    );

    const list =
      selectedRoomId && !activeRooms.some((r) => r.id === selectedRoomId)
        ? [roomById.get(selectedRoomId), ...activeRooms].filter(Boolean)
        : activeRooms;

    return list.map((r) => {
      if (!r) return null;
      const name = r.nameBn || r.name;
      const label = name === r.roomNumber ? name : `${r.roomNumber} - ${name}`;
      const typeTag =
        r.roomType !== RoomType.CLASSROOM
          ? ` (${ENUM_LABELS.RoomType?.[r.roomType]?.bn ?? r.roomType})`
          : '';
      const rKey = normalizeRoomKey(r.nameBn || r.name || r.roomNumber);
      const clash = busyAtSlot.find(
        (s) =>
          (s.roomId && s.roomId === r.id) ||
          (rKey && normalizeRoomKey(s.room) === rKey)
      );
      const clashCls = clash
        ? classNameById.get(clash.class.id) || clash.class.name
        : '';
      const busyNote = clash ? ` — [ব্যস্ত: ${clashCls} (${clash.section.name})]` : '';

      return (
        <option key={r.id} value={r.id} disabled={!r.isActive}>
          {label}
          {typeTag}
          {busyNote}
        </option>
      );
    });
  };

  const chooseClass = (nextClassId: string) => {
    setClassId(nextClassId);
    setSelectedGroupFilter('ALL');
    setForm((prev) => ({ ...prev, groupId: '', classSubjectId: '', teacherAssignmentId: '' }));
  };

  const chooseSection = (nextSectionId: string) => {
    setSectionId(nextSectionId);
    setSelectedGroupFilter('ALL');
    setForm((prev) => ({ ...prev, teacherAssignmentId: '' }));
  };

  const formatApiError = (err: any, fallback: string) => {
    const msg = err?.data?.message || err?.message;
    return Array.isArray(msg) ? msg.join(', ') : msg || fallback;
  };

  // Helper to get clean, short room number without section/group brackets
  const cleanRoom = (roomStr?: string | null) => {
    if (!roomStr) return '';
    return roomStr.replace(/\s*\([^)]*\)/gi, '').trim();
  };

  const extractSlotDraft = (slot: any) => {
    // 1. Resolve ClassSubject ID:
    let csId =
      slot.classSubjectId ||
      slot.classSubject?.id ||
      slot.subject?.classSubjectId ||
      '';

    if (!csId && slot.subject) {
      const match = classSubjects.find(
        (cs) =>
          cs.id === slot.subject?.id ||
          cs.subjectId === slot.subject?.id ||
          cs.subject?.id === slot.subject?.id ||
          (cs.subject?.name &&
            slot.subject?.name &&
            cs.subject.name.trim().toLowerCase() === slot.subject.name.trim().toLowerCase())
      );
      if (match) csId = match.id;
    }

    if (!csId && slot.teacherAssignmentId) {
      const ta = assignments.find((a) => a.id === slot.teacherAssignmentId);
      if (ta?.classSubjectId) csId = ta.classSubjectId;
    }

    if (!csId && slot.subject?.id) {
      csId = slot.subject.id;
    }

    // 2. Resolve Group ID:
    let targetGroupId =
      slot.groupId ||
      slot.group?.id ||
      slot.classSubject?.groupId ||
      '';

    if (!targetGroupId && csId) {
      const cs = classSubjects.find((x) => x.id === csId);
      if (cs?.groupId) targetGroupId = cs.groupId;
    }
    if (!targetGroupId && slot.group?.name) {
      const matchedGroup = groupList.find(
        (g) =>
          g.name.trim().toLowerCase() === slot.group.name.trim().toLowerCase() ||
          (g.nameBn && slot.group.name && g.nameBn.trim() === slot.group.name.trim())
      );
      if (matchedGroup) targetGroupId = matchedGroup.id;
    }

    // 3. Resolve Staff / Teacher ID:
    const matchedAssignment = csId ? assignments.find((a) => a.classSubjectId === csId) : undefined;
    let staffId =
      slot.staffId ||
      slot.teacher?.id ||
      slot.staff?.id ||
      slot.teacherId ||
      '';

    if (!staffId && slot.teacher?.name) {
      const matchedTeacher = teachers.find(
        (t) =>
          t.name.trim().toLowerCase() === slot.teacher.name.trim().toLowerCase() ||
          (t.nameBn && slot.teacher.name && t.nameBn.trim() === slot.teacher.name.trim())
      );
      if (matchedTeacher) staffId = matchedTeacher.id;
    }

    if (!staffId && matchedAssignment?.staffId) {
      staffId = matchedAssignment.staffId;
    }

    // 4. Resolve Room:
    const roomText = cleanRoom(slot.room);
    const matchedRoom =
      (slot.roomId && roomById.get(slot.roomId)) ||
      (slot.roomDetails?.id && roomById.get(slot.roomDetails.id)) ||
      allRooms.find((r) => {
        const key = normalizeRoomKey(roomText);
        if (!key) return false;
        return (
          normalizeRoomKey(r.roomNumber) === key ||
          normalizeRoomKey(r.nameBn || r.name) === key ||
          normalizeRoomKey(r.name) === key
        );
      });
    const roomId = matchedRoom?.id || slot.roomId || '';
    const room = matchedRoom ? matchedRoom.nameBn || matchedRoom.name : roomText;

    return {
      csId,
      targetGroupId,
      staffId,
      matchedAssignment,
      roomId,
      room,
    };
  };

  const resolveSlotGroupBucket = (
    slot: any
  ): 'science' | 'humanities' | 'business' | null => {
    const grp = slot.group || (slot.groupId ? groupList.find((g) => g.id === slot.groupId) : null);
    if (!grp) return null;
    if ((scienceGroup && grp.id === scienceGroup.id) || grp.name === 'Science') return 'science';
    if ((humanitiesGroup && grp.id === humanitiesGroup.id) || grp.name === 'Humanities') return 'humanities';
    if ((businessGroup && grp.id === businessGroup.id) || grp.name === 'Business Studies') return 'business';
    return null;
  };

  const openGroupEditModal = (cellSlots: any[]) => {
    if (!cellSlots || cellSlots.length === 0) return;
    const firstSlot = cellSlots[0];
    setEditingRoutineId(null);
    setEditingSlot(null);

    const nextIds: { science?: string; humanities?: string; business?: string } = {};
    const nextGroupForm = {
      science: { classSubjectId: '', staffId: '', roomId: '' },
      humanities: { classSubjectId: '', staffId: '', roomId: '' },
      business: { classSubjectId: '', staffId: '', roomId: '' },
    };

    for (const s of cellSlots) {
      const bucket = resolveSlotGroupBucket(s);
      if (!bucket) continue;
      const draft = extractSlotDraft(s);
      nextIds[bucket] = s.id || s.routineId || '';
      nextGroupForm[bucket] = {
        classSubjectId: draft.csId,
        staffId: draft.staffId,
        roomId: draft.roomId,
      };
    }

    setEditingGroupIds(nextIds);
    setGroupForm(nextGroupForm);
    setForm({
      groupId: '',
      classSubjectId: '',
      staffId: '',
      teacherAssignmentId: '',
      day: firstSlot.day || WeekDay.SUNDAY,
      periodNumber: firstSlot.periodNumber || 1,
      roomId: '',
      room: '',
      isBreak: false,
    });
    setRoutineType('group');
    setComposerOpen(true);
  };

  const openEditModal = (slot: any) => {
    if (!slot) return;
    const routineId = slot.id || slot.routineId || '';
    setEditingGroupIds(null);
    setEditingRoutineId(routineId);
    setEditingSlot(slot);
    setRoutineType('single');

    const { csId, targetGroupId, staffId, matchedAssignment, roomId, room } =
      extractSlotDraft(slot);

    // 5. Resolve Day, Period, Break:
    const day = slot.day || WeekDay.SUNDAY;
    const periodNumber = slot.periodNumber || 1;
    const isBreak = Boolean(slot.isBreak);

    setForm({
      groupId: targetGroupId,
      classSubjectId: csId,
      staffId,
      teacherAssignmentId: slot.teacherAssignmentId || matchedAssignment?.id || '',
      day,
      periodNumber,
      roomId,
      room,
      isBreak,
    });

    setComposerOpen(true);
  };

  const openQuickAdd = (day: WeekDay, periodNumber: number, targetGroupId?: string) => {
    setEditingGroupIds(null);
    setEditingRoutineId(null);
    setEditingSlot(null);

    setForm({
      groupId: targetGroupId !== undefined ? targetGroupId : '',
      classSubjectId: '',
      staffId: '',
      teacherAssignmentId: '',
      day,
      periodNumber,
      roomId: '',
      room: '',
      isBreak: false,
    });

    if (usesGroup) {
      setGroupForm({
        science: {
          classSubjectId: '',
          staffId: '',
          roomId: '',
        },
        humanities: {
          classSubjectId: '',
          staffId: '',
          roomId: '',
        },
        business: {
          classSubjectId: '',
          staffId: '',
          roomId: '',
        },
      });

      setRoutineType(targetGroupId ? 'group' : 'single');
    } else {
      setRoutineType('single');
    }

    setComposerOpen(true);
  };

  // Helper to resolve Subject display title
  const resolveSubjectName = (slot: any) => {
    if (slot.subject?.name) return slot.subject.name;
    if (slot.classSubjectId) {
      const cs = classSubjects.find((x) => x.id === slot.classSubjectId);
      if (cs) {
        return (
          cs.subject?.name ||
          subjectsList.find((s) => s.id === cs.subjectId)?.name ||
          '—'
        );
      }
    }
    if (slot.teacherAssignmentId) {
      const ta = assignments.find((x) => x.id === slot.teacherAssignmentId);
      if (ta) {
        const cs = classSubjects.find((x) => x.id === ta.classSubjectId);
        return (
          cs?.subject?.name ||
          subjectsList.find((s) => s.id === (cs?.subjectId || cs?.subject?.id))?.name ||
          '—'
        );
      }
    }
    return '—';
  };

  // Helper to resolve Teacher name
  const resolveTeacherName = (slot: any) => {
    if (slot.teacher?.name) return slot.teacher.name;
    const stId = slot.staffId || slot.teacher?.id || slot.staff?.id;
    if (stId) {
      const t = teachers.find((x) => x.id === stId);
      if (t) return t.name;
    }
    const csId = slot.classSubjectId || slot.classSubject?.id || slot.subject?.classSubjectId;
    if (csId) {
      const assigned = assignments.find((a) => a.classSubjectId === csId);
      if (assigned?.staffId) {
        const t = teachers.find((x) => x.id === assigned.staffId);
        if (t) return t.name;
      }
    }
    return '—';
  };

  const classNameById = useMemo(
    () => new Map(classList.map((c) => [c.id, c.nameBn || c.name])),
    [classList]
  );

  const groupNameById = useMemo(
    () => new Map(groupList.map((g) => [g.id, g.nameBn || g.name])),
    [groupList]
  );

  const subjectNameByClassSubjectId = useMemo(
    () =>
      new Map(
        classSubjects.map((cs) => [
          cs.id,
          cs.subject?.name ||
            subjectsList.find((s) => s.id === cs.subjectId)?.name ||
            'বিষয়',
        ])
      ),
    [classSubjects, subjectsList]
  );

  const teacherNameById = useMemo(
    () => new Map(teachers.map((t) => [t.id, t.name])),
    [teachers]
  );

  const [batchSaving, setBatchSaving] = useState(false);
  const modalSaving = adding || updating || batchSaving;

  const modalValidationErrors = useMemo(() => {
    if (!composerOpen || !effectiveSectionId) return [];

    if (usesGroup && routineType === 'group') {
      const entries: RoutineDraftEntry[] = [
        { group: scienceGroup, data: groupForm.science, label: 'বিজ্ঞান বিভাগ' },
        { group: humanitiesGroup, data: groupForm.humanities, label: 'মানবিক বিভাগ' },
        { group: businessGroup, data: groupForm.business, label: 'ব্যবসায় শিক্ষা বিভাগ' },
      ]
        .filter((item) => Boolean(item.group?.id && item.data.classSubjectId))
        .map((item) => ({
          sectionId: effectiveSectionId,
          groupId: item.group?.id ?? null,
          classSubjectId: item.data.classSubjectId,
          staffId: item.data.staffId || null,
          day: form.day,
          periodNumber: form.periodNumber,
          roomId: item.data.roomId || null,
          room: resolveRoomDisplay(item.data.roomId),
          isBreak: false,
          labelPrefix: item.label,
        }));

      if (entries.length === 0) return [];
      const excludeIds = editingGroupIds
        ? Object.values(editingGroupIds).filter((id): id is string => Boolean(id))
        : [];
      return findRoutineDraftErrors(entries, yearRoutines, {
        excludeIds,
        requireSubjectAndRoom: false,
        classNameById,
        groupNameById,
        subjectNameByClassSubjectId,
        teacherNameById,
      });
    }

    const targetSectionId = editingRoutineId
      ? editingSlot?.section?.id || editingSlot?.sectionId || effectiveSectionId
      : effectiveSectionId;

    return findRoutineDraftErrors(
      [
        {
          sectionId: targetSectionId,
          groupId: usesGroup && form.groupId ? form.groupId : null,
          classSubjectId: form.classSubjectId,
          staffId: form.staffId || null,
          day: form.day,
          periodNumber: form.periodNumber,
          roomId: form.roomId || null,
          room: resolveRoomDisplay(form.roomId, form.room),
          isBreak: form.isBreak,
        },
      ],
      yearRoutines,
      {
        excludeId: editingRoutineId,
        requireSubjectAndRoom: false,
        classNameById,
        groupNameById,
        subjectNameByClassSubjectId,
        teacherNameById,
      }
    );
  }, [
    composerOpen,
    effectiveSectionId,
    usesGroup,
    routineType,
    scienceGroup,
    humanitiesGroup,
    businessGroup,
    groupForm,
    form,
    editingRoutineId,
    editingGroupIds,
    editingSlot,
    yearRoutines,
    classNameById,
    groupNameById,
    subjectNameByClassSubjectId,
    teacherNameById,
  ]);

  const onAdd = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!schoolClass || !effectiveSectionId) {
      toast.error('শ্রেণি ও শাখা নির্বাচন করুন।');
      return;
    }

    if (modalValidationErrors.length > 0) {
      toast.error(modalValidationErrors[0]);
      return;
    }

    const clock = periodClock(form.periodNumber, schedulePeriods);

    // 3-Group Electives batch create / batch update for Class 9/10
    if (usesGroup && routineType === 'group') {
      const bucketDefs = [
        {
          key: 'science' as const,
          group: scienceGroup,
          data: groupForm.science,
          label: 'বিজ্ঞান',
          existingId: editingGroupIds?.science,
        },
        {
          key: 'humanities' as const,
          group: humanitiesGroup,
          data: groupForm.humanities,
          label: 'মানবিক',
          existingId: editingGroupIds?.humanities,
        },
        {
          key: 'business' as const,
          group: businessGroup,
          data: groupForm.business,
          label: 'ব্যবসায় শিক্ষা',
          existingId: editingGroupIds?.business,
        },
      ];

      const filledEntries = bucketDefs.filter((item) =>
        Boolean(item.group?.id && item.data.classSubjectId)
      );

      if (filledEntries.length === 0) {
        toast.error(
          isEditingGroup
            ? "কমপক্ষে একটি বিভাগ রাখুন অথবা 'পুরো পিরিয়ড মুছুন' ব্যবহার করুন।"
            : 'কমপক্ষে একটি বিভাগের বিষয় নির্বাচন করুন।'
        );
        return;
      }

      const missingRoomEntry = filledEntries.find(
        (item) => !roomById.get(item.data.roomId)?.isActive
      );
      if (missingRoomEntry) {
        toast.error(`${missingRoomEntry.label} বিভাগের কক্ষ নির্বাচন করুন।`);
        return;
      }

      setBatchSaving(true);
      try {
        const buildPayload = (item: (typeof bucketDefs)[number]) => {
          const matchedAssignment = assignments.find(
            (a) =>
              a.classSubjectId === item.data.classSubjectId &&
              (!item.data.staffId || a.staffId === item.data.staffId)
          );
          return {
            academicYearId: year.id,
            classId: schoolClass.id,
            sectionId: effectiveSectionId,
            groupId: item.group?.id,
            classSubjectId: item.data.classSubjectId,
            staffId: item.data.staffId || undefined,
            teacherAssignmentId: matchedAssignment?.id || undefined,
            day: form.day,
            periodNumber: form.periodNumber,
            periodName: clock.labelBn,
            startTime: clock.startTime,
            endTime: clock.endTime,
            roomId: item.data.roomId || undefined,
            isBreak: false,
          };
        };

        if (isEditingGroup) {
          // 1. Delete cleared slots first
          const toDelete = bucketDefs.filter(
            (item) => item.existingId && !item.data.classSubjectId
          );
          for (const item of toDelete) {
            await deleteRoutine(item.existingId!).unwrap();
          }

          // 2. Order updates so swapping teachers/rooms between groups doesn't clash mid-batch
          const toUpdate = filledEntries.filter((item) => Boolean(item.existingId));
          const heldState = new Map<string, { staffId?: string | null; roomId?: string | null }>();
          for (const item of toUpdate) {
            const orig = slots.find((s) => s.id === item.existingId);
            if (orig) {
              heldState.set(item.existingId!, {
                staffId: orig.teacher?.id ?? null,
                roomId: orig.roomId ?? null,
              });
            }
          }

          const remaining = [...toUpdate];
          while (remaining.length > 0) {
            const readyIdx = remaining.findIndex((item) => {
              const targetStaff = item.data.staffId || null;
              const targetRoom = item.data.roomId || null;
              for (const [otherId, held] of heldState.entries()) {
                if (otherId === item.existingId) continue;
                if (targetStaff && held.staffId === targetStaff) return false;
                if (targetRoom && held.roomId === targetRoom) return false;
              }
              return true;
            });

            if (readyIdx !== -1) {
              const [item] = remaining.splice(readyIdx, 1);
              await updateRoutine({
                id: item.existingId!,
                ...buildPayload(item),
              }).unwrap();
              heldState.delete(item.existingId!);
            } else {
              // Cyclic swap (e.g., Science & Humanities exchanged rooms/teachers): soft-delete then recreate
              for (const item of remaining) {
                await deleteRoutine(item.existingId!).unwrap();
              }
              for (const item of remaining) {
                await createRoutine(buildPayload(item)).unwrap();
              }
              remaining.length = 0;
            }
          }

          // 3. Create newly populated groups in this period
          const toCreate = filledEntries.filter((item) => !item.existingId);
          for (const item of toCreate) {
            await createRoutine(buildPayload(item)).unwrap();
          }

          toast.success('বিভাগভিত্তিক পিরিয়ড সফলভাবে আপডেট করা হয়েছে।');
          setEditingGroupIds(null);
          setComposerOpen(false);
        } else {
          for (const item of filledEntries) {
            await createRoutine(buildPayload(item)).unwrap();
          }

          toast.success('বিভাগভিত্তিক পিরিয়ডগুলো সফলভাবে রুটিনে যুক্ত হয়েছে।');
          setComposerOpen(false);
        }
      } catch (err: any) {
        toast.error(
          formatApiError(
            err,
            'পিরিয়ড সংরক্ষণ করা যায়নি। শিক্ষক, কক্ষ বা বিষয়ের সংঘর্ষ হয়েছে।'
          )
        );
      } finally {
        setBatchSaving(false);
      }
      return;
    }

    // Edit / Update existing routine slot
    if (editingRoutineId) {
      if (!form.isBreak && !form.classSubjectId) {
        toast.error('পাঠদানের বিষয় নির্বাচন করুন।');
        return;
      }
      if (!form.isBreak && !roomById.get(form.roomId)?.isActive) {
        toast.error('কক্ষ নির্বাচন করুন।');
        return;
      }

      try {
        const matchedAssignment = assignments.find(
          (a) =>
            a.classSubjectId === form.classSubjectId &&
            (!form.staffId || a.staffId === form.staffId)
        );

        await updateRoutine({
          id: editingRoutineId,
          academicYearId: year.id,
          classId: editingSlot?.class?.id || editingSlot?.classId || schoolClass.id,
          sectionId: editingSlot?.section?.id || editingSlot?.sectionId || effectiveSectionId,
          groupId: usesGroup && form.groupId ? form.groupId : undefined,
          classSubjectId: form.isBreak ? undefined : form.classSubjectId || undefined,
          staffId: form.isBreak ? undefined : form.staffId || undefined,
          teacherAssignmentId: form.isBreak
            ? undefined
            : matchedAssignment?.id || form.teacherAssignmentId || undefined,
          day: form.day,
          periodNumber: form.periodNumber,
          periodName: form.isBreak
            ? 'টিফিন / বিরতি'
            : clock.labelBn,
          startTime: clock.startTime,
          endTime: clock.endTime,
          roomId: form.isBreak ? undefined : form.roomId || undefined,
          isBreak: form.isBreak,
        }).unwrap();

        toast.success(
          'ক্লাস রুটিন পিরিয়ড সফলভাবে আপডেট করা হয়েছে।'
        );
        setComposerOpen(false);
        setEditingRoutineId(null);
        setEditingSlot(null);
      } catch (err: any) {
        toast.error(formatApiError(err, 'রুটিন আপডেট করা যায়নি।'));
      }
      return;
    }

    // Single / Common Slot Submission
    if (!form.isBreak && !form.classSubjectId) {
      toast.error('পাঠদানের বিষয় নির্বাচন করুন।');
      return;
    }
    if (!form.isBreak && !roomById.get(form.roomId)?.isActive) {
      toast.error('কক্ষ নির্বাচন করুন।');
      return;
    }

    try {
      const matchedAssignment = assignments.find(
        (a) =>
          a.classSubjectId === form.classSubjectId &&
          (!form.staffId || a.staffId === form.staffId)
      );

      await createRoutine({
        academicYearId: year.id,
        classId: schoolClass.id,
        sectionId: effectiveSectionId,
        groupId: usesGroup && form.groupId ? form.groupId : undefined,
        classSubjectId: form.isBreak ? undefined : form.classSubjectId || undefined,
        staffId: form.isBreak ? undefined : form.staffId || undefined,
        teacherAssignmentId: form.isBreak
          ? undefined
          : matchedAssignment?.id || form.teacherAssignmentId || undefined,
        day: form.day,
        periodNumber: form.periodNumber,
        periodName: form.isBreak
          ? 'টিফিন / বিরতি'
          : clock.labelBn,
        startTime: clock.startTime,
        endTime: clock.endTime,
        roomId: form.isBreak ? undefined : form.roomId || undefined,
        isBreak: form.isBreak,
      }).unwrap();

      toast.success(
        'ক্লাস রুটিনে পিরিয়ড সফলভাবে যুক্ত হয়েছে।'
      );
      setComposerOpen(false);
    } catch (err: any) {
      toast.error(formatApiError(err, 'পিরিয়ড বসানো যায়নি।'));
    }
  };

  const openDeleteConfirm = (slot: any) => {
    if (!slot) return;
    const routineId = slot.id || slot.routineId || '';
    if (!routineId) return;
    const dayKey = (slot.day || WeekDay.SUNDAY) as keyof typeof DAY_LABEL;
    const dayLabel = DAY_LABEL[dayKey]?.[0] ?? String(slot.day || '');
    const periodLabel = periodClock(slot.periodNumber || 1, schedulePeriods).labelBn;
    const subjectTitle = slot.isBreak
      ? slot.periodName || 'বিরতি / টিফিন'
      : resolveSubjectName(slot);
    setDeleteTarget({
      ids: [routineId],
      dayLabel,
      periodLabel,
      subjectTitle,
    });
  };

  const openGroupDeleteConfirm = () => {
    if (!editingGroupIds) return;
    const ids = Object.values(editingGroupIds).filter((id): id is string => Boolean(id));
    if (ids.length === 0) return;
    const dayKey = (form.day || WeekDay.SUNDAY) as keyof typeof DAY_LABEL;
    const dayLabel = DAY_LABEL[dayKey]?.[0] ?? String(form.day || '');
    const periodLabel = periodClock(form.periodNumber || 1, schedulePeriods).labelBn;
    setDeleteTarget({
      ids,
      dayLabel,
      periodLabel,
      subjectTitle: `সকল বিভাগীয় ক্লাস (${formatNumber(ids.length, 'bn')}টি)`,
      isGroupBatch: true,
    });
  };

  const confirmDeleteSlot = async () => {
    if (!deleteTarget || deleteTarget.ids.length === 0) return;
    setDeleting(true);
    try {
      for (const id of deleteTarget.ids) {
        await deleteRoutine(id).unwrap();
      }
      toast.success(
        deleteTarget.isGroupBatch
          ? 'বিভাগভিত্তিক পুরো পিরিয়ড মুছে ফেলা হয়েছে।'
          : 'পিরিয়ড মুছে ফেলা হয়েছে।'
      );
      if (
        (editingRoutineId && deleteTarget.ids.includes(editingRoutineId)) ||
        deleteTarget.isGroupBatch
      ) {
        setComposerOpen(false);
        setEditingRoutineId(null);
        setEditingGroupIds(null);
        setEditingSlot(null);
      }
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(formatApiError(err, 'পিরিয়ড মোছা যায়নি।'));
    } finally {
      setDeleting(false);
    }
  };

  const onDrop = async (day: WeekDay, periodNumber: number) => {
    if (!dragRoutineId) return;
    const dragged = yearRoutines.find((r) => r.id === dragRoutineId);
    if (dragged) {
      const dropErrors = findRoutineDraftErrors(
        [
          {
            sectionId: dragged.section.id,
            groupId: dragged.group?.id ?? null,
            classSubjectId: dragged.subject?.classSubjectId || '',
            staffId: dragged.teacher?.id ?? null,
            day,
            periodNumber,
            roomId: dragged.roomId,
            room: dragged.room,
            isBreak: dragged.isBreak,
          },
        ],
        yearRoutines,
        {
          excludeId: dragged.id,
          classNameById,
          groupNameById,
          subjectNameByClassSubjectId,
          teacherNameById,
        }
      );
      if (dropErrors.length > 0) {
        toast.error(dropErrors[0]);
        setDragRoutineId(null);
        return;
      }
    }

    const clock = periodClock(periodNumber, schedulePeriods);
    try {
      await updateRoutine({
        id: dragRoutineId,
        day,
        periodNumber,
        startTime: clock.startTime,
        endTime: clock.endTime,
      }).unwrap();
      toast.success(
        'রুটিন পিরিয়ড সফলভাবে স্থানান্তরিত হয়েছে।'
      );
    } catch (err: any) {
      toast.error(formatApiError(err, 'এই ঘরে পিরিয়ড সরানো যায়নি।'));
    } finally {
      setDragRoutineId(null);
    }
  };

  const getGroupVisualMeta = (slot: any) => {
    const grp = slot.group || (slot.groupId ? groupList.find((g) => g.id === slot.groupId) : null);
    if (!grp) return null;

    const gName = grp.name || '';
    if (gName === 'Science') {
      return {
        label: 'বিজ্ঞান',
        badgeClass: 'bg-sky-500/15 text-sky-700 border-sky-500/30',
        borderClass: 'border-l-sky-500',
        hoverClass: 'hover:bg-sky-500/[0.06]',
        order: 1,
      };
    }
    if (gName === 'Humanities') {
      return {
        label: 'মানবিক',
        badgeClass: 'bg-amber-500/15 text-amber-700 border-amber-500/30',
        borderClass: 'border-l-amber-500',
        hoverClass: 'hover:bg-amber-500/[0.06]',
        order: 2,
      };
    }
    if (gName === 'Business Studies') {
      return {
        label: 'ব্যবসায়',
        badgeClass: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30',
        borderClass: 'border-l-emerald-500',
        hoverClass: 'hover:bg-emerald-500/[0.06]',
        order: 3,
      };
    }

    return {
      label: grp.nameBn || grp.name || 'বিভাগ',
      badgeClass: 'bg-surface-muted text-foreground border-border',
      borderClass: 'border-l-primary/50',
      hoverClass: 'hover:bg-primary/5',
      order: 4,
    };
  };

  const renderSectionCell = (day: WeekDay, period: number) => {
    const cellSlots = slots.filter((item) => item.day === day && item.periodNumber === period);
    const isGroupFiltered = usesGroup && selectedGroupFilter !== 'ALL';
    const visibleSlots = isGroupFiltered
      ? cellSlots.filter((item) => !item.group || item.group.id === selectedGroupFilter)
      : cellSlots;

    if (visibleSlots.length === 0) {
      return (
        <td
          key={period}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void onDrop(day, period);
          }}
          className="p-2 align-top border-r border-border/50 last:border-r-0 group"
        >
          <button
            type="button"
            onClick={() =>
              openQuickAdd(day, period, isGroupFiltered ? selectedGroupFilter : undefined)
            }
            className="w-full min-h-[76px] rounded-[var(--radius)] border border-dashed border-transparent group-hover:border-primary/40 hover:bg-primary/5 flex items-center justify-center text-sm text-muted-foreground/50 hover:text-primary transition-colors cursor-pointer no-print"
            title={'এই পিরিয়ডে ক্লাস যুক্ত করুন'}
          >
            <Plus className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="group-hover:hidden">—</span>
          </button>
          <span className="hidden print:inline text-muted-foreground">—</span>
        </td>
      );
    }

    // Break slot
    if (visibleSlots.length === 1 && visibleSlots[0].isBreak) {
      const slot = visibleSlots[0];
      return (
        <td
          key={period}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void onDrop(day, period);
          }}
          className="p-2 align-top border-r border-border/50 last:border-r-0"
        >
          <div
            onClick={() => openEditModal(slot)}
            className="rounded-[var(--radius)] border border-amber-500/30 bg-amber-500/10 p-2.5 cursor-pointer hover:border-amber-500/70 hover:shadow-xs transition-all"
            title={'বিরতি / টিফিন সম্পাদনা করতে ক্লিক করুন'}
          >
            <div className="flex items-start justify-between gap-1">
              <p className="font-semibold text-amber-700 text-sm leading-snug">
                {slot.periodName || 'বিরতি / টিফিন'}
              </p>
              <div className="inline-flex items-center gap-0.5 shrink-0 no-print">
                <button
                  type="button"
                  className="p-1 rounded text-muted-foreground hover:text-primary cursor-pointer transition-colors"
                  aria-label={'পিরিয়ড সম্পাদনা করুন'}
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditModal(slot);
                  }}
                  title={'সম্পাদনা / পরিবর্তন'}
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <span
                  draggable
                  onDragStart={(e) => {
                    e.stopPropagation();
                    setDragRoutineId(slot.id);
                  }}
                  className="cursor-grab active:cursor-grabbing p-0.5 rounded text-amber-700/60 hover:bg-amber-500/20"
                  title={'স্থান পরিবর্তন করতে ড্র্যাগ করুন'}
                >
                  <GripVertical className="w-3 h-3" />
                </span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-1 tabular-nums">
              {periodClock(slot.periodNumber, schedulePeriods).timeBn}
            </p>
          </div>
        </td>
      );
    }

    // MULTI-GROUP PARALLEL SLOTS (All-group overview for Class 9/10)
    const hasGroup = visibleSlots.some((s) => Boolean(s.group));

    if (!isGroupFiltered && (hasGroup || visibleSlots.length > 1)) {
      const sortedGroupSlots = [...visibleSlots].sort(
        (a, b) => (getGroupVisualMeta(a)?.order ?? 9) - (getGroupVisualMeta(b)?.order ?? 9)
      );

      return (
        <td
          key={period}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void onDrop(day, period);
          }}
          className="p-2 align-top border-r border-border/50 last:border-r-0"
        >
          <div
            onClick={() => openGroupEditModal(cellSlots)}
            className="rounded-xl border border-border/80 bg-card shadow-xs overflow-hidden cursor-pointer hover:border-primary/50 transition-all"
            title={'একসাথে সব বিভাগ সম্পাদনা করতে ক্লিক করুন'}
          >
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-surface-muted/60 border-b border-border/60">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Layers className="w-3 h-3 text-primary" />
                {'বিভাগভিত্তিক'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openGroupEditModal(cellSlots);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer no-print"
                title={'সবগুলো বিভাগ একসাথে আপডেট করুন'}
              >
                <Pencil className="w-3 h-3" />
                <span>{'সম্পাদনা'}</span>
              </button>
            </div>

            <div className="divide-y divide-border/50">
              {sortedGroupSlots.map((slot) => {
                const meta = getGroupVisualMeta(slot);
                const subjectName = resolveSubjectName(slot);
                const teacherName = resolveTeacherName(slot);
                const roomDisplay = cleanRoom(slot.room);

                return (
                  <div
                    key={slot.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      openGroupEditModal(cellSlots);
                    }}
                    className={cn(
                      'border-l-4 px-2.5 py-2 transition-colors',
                      meta?.borderClass ?? 'border-l-primary/40',
                      meta?.hoverClass ?? 'hover:bg-primary/5'
                    )}
                    title={`${meta?.label ?? ''}: ${subjectName} — শিক্ষক: ${teacherName}${roomDisplay ? ` (${roomDisplay})` : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {meta && (
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded text-[11px] font-bold border shrink-0 leading-none',
                              meta.badgeClass
                            )}
                          >
                            {meta.label}
                          </span>
                        )}
                        <span
                          className="font-semibold text-foreground text-sm leading-snug truncate"
                          title={subjectName}
                        >
                          {subjectName}
                        </span>
                      </div>
                      {roomDisplay && (
                        <span className="px-1.5 py-0.5 rounded bg-surface-muted text-xs font-semibold text-primary shrink-0 tabular-nums">
                          {roomDisplay}
                        </span>
                      )}
                    </div>
                    {teacherName && teacherName !== '—' && (
                      <p
                        className="text-xs text-muted-foreground mt-0.5 truncate"
                        title={teacherName}
                      >
                        {teacherName}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {usesGroup && sortedGroupSlots.length < 3 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openGroupEditModal(cellSlots);
                }}
                className="w-full py-1.5 text-xs font-semibold text-primary hover:bg-primary/5 transition-colors flex items-center justify-center gap-1 border-t border-dashed border-border/60 cursor-pointer no-print"
                title={'বাকি বিভাগ যুক্ত বা সম্পাদনা করুন'}
              >
                <Plus className="w-3 h-3" />
                <span>{'বাকি বিভাগ যুক্ত/সম্পাদনা'}</span>
              </button>
            )}
          </div>
        </td>
      );
    }

    // SINGLE CARD SLOT (Class 6-8, Class 9-10 Common period, or single filtered Group period)
    const slot = visibleSlots[0];
    const subjectName = resolveSubjectName(slot);
    const teacherName = resolveTeacherName(slot);

    return (
      <td
        key={period}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void onDrop(day, period);
        }}
        className="p-2 align-top border-r border-border/50 last:border-r-0"
      >
        <div
          onClick={() => openEditModal(slot)}
          className="rounded-[var(--radius)] border border-border/70 bg-background p-2.5 cursor-pointer hover:border-primary hover:bg-primary/[0.03] hover:shadow-xs transition-all group"
          title={'রুটিন পিরিয়ড সম্পাদনা করতে ক্লিক করুন'}
        >
          <div className="flex items-start justify-between gap-1">
            <p className="font-semibold text-foreground text-sm leading-snug line-clamp-1 group-hover:text-primary transition-colors">
              {subjectName}
            </p>
            <span className="inline-flex items-center gap-0.5 shrink-0 no-print">
              <button
                type="button"
                className="p-0.5 rounded text-muted-foreground hover:text-primary cursor-pointer transition-colors"
                aria-label={'পিরিয়ড সম্পাদনা করুন'}
                onClick={(e) => {
                  e.stopPropagation();
                  openEditModal(slot);
                }}
                title={'সম্পাদনা / পরিবর্তন'}
              >
                <Pencil className="w-3 h-3" />
              </button>
              <span
                draggable
                onDragStart={(e) => {
                  e.stopPropagation();
                  setDragRoutineId(slot.id);
                }}
                className="cursor-grab active:cursor-grabbing p-0.5 rounded hover:bg-surface-muted"
                title={'স্থান পরিবর্তন করতে ড্র্যাগ করুন'}
              >
                <GripVertical className="w-3 h-3 text-muted-foreground" />
              </span>
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1 truncate">{teacherName}</p>
          <p className="text-sm text-primary font-medium tabular-nums mt-0.5">{cleanRoom(slot.room) || '—'}</p>
        </div>
      </td>
    );
  };

  const renderTeacherCell = (day: WeekDay, period: number) => {
    const slot = teacherSlots.find((item) => item.day === day && item.periodNumber === period);

    if (!slot) {
      return (
        <td
          key={period}
          className="p-2.5 align-top border-r border-border/50 last:border-r-0 text-sm text-muted-foreground/60"
        >
          {'বিরতি / অবসর'}
        </td>
      );
    }

    const subName = resolveSubjectName(slot);
    const slotClassMeta = classList.find((c) => c.id === slot.class?.id);
    const clsName =
      slotClassMeta?.nameBn ||
      slot.class?.name ||
      schoolClass?.nameBn ||
      schoolClass?.name ||
      '';
    const secName = slot.section?.name || section?.name || '';
    const grp = slot.group ? groupList.find((g) => g.id === slot.group?.id) ?? slot.group : null;
    const grpLabel = grp
      ? (grp as AcademicGroup).nameBn || grp.name
      : null;

    return (
      <td key={period} className="p-2.5 align-top border-r border-border/50 last:border-r-0">
        <div
          onClick={() => openEditModal(slot)}
          className="rounded-[var(--radius)] border border-primary/25 bg-primary/[0.04] p-2.5 shadow-xs cursor-pointer hover:border-primary hover:bg-primary/[0.08] hover:shadow-xs transition-all"
          title={'রুটিন সম্পাদনা করতে ক্লিক করুন'}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <p className="font-semibold text-foreground text-sm leading-snug line-clamp-1">
              {slot.isBreak ? 'বিরতি' : subName}
            </p>
            {grpLabel && (
              <span className="px-1.5 py-0.2 rounded text-sm font-bold bg-primary/10 text-primary border border-primary/20">
                {grpLabel}
              </span>
            )}
          </div>
          <p className="text-sm text-primary font-medium truncate">
            {clsName} ({secName})
          </p>
          <p className="text-sm text-muted-foreground tabular-nums mt-0.5">{cleanRoom(slot.room) || '—'}</p>
        </div>
      </td>
    );
  };

  if (classesLoading || routinesLoading) {
    return <LoadingSkeleton rows={6} />;
  }

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <Card className="p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-[var(--radius)] border border-border bg-background p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('section')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[calc(var(--radius)-2px)] text-sm font-medium transition-colors cursor-pointer',
                viewMode === 'section'
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Users className="w-4 h-4" />
              {'শাখাভিত্তিক রুটিন'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('teacher')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[calc(var(--radius)-2px)] text-sm font-medium transition-colors cursor-pointer',
                viewMode === 'teacher'
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <UserCheck className="w-4 h-4" />
              {'শিক্ষকভিত্তিক সময়সূচি'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'section' && (
              <Button
                variant="primary"
                size="sm"
                disabled={!firstOpenSlot}
                title={
                  firstOpenSlot
                    ? 'রুটিনে নতুন ক্লাস যুক্ত করুন'
                    : 'এই শাখার সব পিরিয়ড ইতিমধ্যে পূর্ণ হয়ে গেছে'
                }
                onClick={() => firstOpenSlot && openQuickAdd(firstOpenSlot.day, firstOpenSlot.period)}
              >
                <Plus className="w-4 h-4" />
                {'রুটিনে যুক্ত করুন'}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={triggerPrint}>
              <Printer className="w-4 h-4" />
              {'রুটিন প্রিন্ট'}
            </Button>
          </div>
        </div>

        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
          {viewMode === 'section' ? (
            <div className="flex flex-wrap items-end gap-3">
              <FormField label={'শ্রেণি'}>
                <Select
                  value={schoolClass?.id ?? ''}
                  onChange={(event) => chooseClass(event.target.value)}
                  className="w-44 h-9 font-semibold"
                >
                  {classList.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nameBn || item.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={'শাখা'}>
                <Select
                  value={effectiveSectionId}
                  onChange={(event) => chooseSection(event.target.value)}
                  className="w-36 h-9 font-semibold"
                >
                  {sections.map((item) => (
                    <option key={item.id} value={item.id}>
                      {'শাখা:'} {item.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              {usesGroup && groupList.length > 0 && (
                <div className="space-y-1">
                  <span className="block text-xs font-medium text-muted-foreground">
                    {'বিভাগ প্রিভিউ'}
                  </span>
                  <div className="inline-flex flex-wrap rounded-[var(--radius)] border border-border bg-background p-0.5">
                    <button
                      type="button"
                      onClick={() => setSelectedGroupFilter('ALL')}
                      className={cn(
                        'px-2.5 py-1 rounded-[calc(var(--radius)-2px)] text-xs font-semibold transition-colors cursor-pointer',
                        selectedGroupFilter === 'ALL'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {'সকল বিভাগ'}
                    </button>
                    {[scienceGroup, humanitiesGroup, businessGroup]
                      .filter((g): g is AcademicGroup => Boolean(g))
                      .map((grp) => (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => setSelectedGroupFilter(grp.id)}
                          className={cn(
                            'px-2.5 py-1 rounded-[calc(var(--radius)-2px)] text-xs font-semibold transition-colors cursor-pointer',
                            selectedGroupFilter === grp.id
                              ? 'bg-primary text-primary-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {grp.nameBn || grp.name}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <FormField label={'শিক্ষক নির্বাচন করুন'}>
              <Select
                value={effectiveTeacherId}
                onChange={(event) => setSelectedTeacherId(event.target.value)}
                className="w-80 h-9 font-semibold"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </FormField>
          )}

          <p className="text-sm text-muted-foreground">
            {viewMode === 'section'
              ? usesGroup
                    ? 'ক্লাস ৯–১০ এর ক্ষেত্রে বিভাগভিত্তিক পিরিয়ডে বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা একই বক্সে আলাদা কার্ডে প্রদর্শিত হয়।'
                    : 'টিপস: যেকোনো পিরিয়ড ড্র্যাগ করে অন্য ঘরে সরানো যাবে অথবা খালি ঘরে ক্লিক করে সরাসরি ক্লাস বসানো যাবে।'
              : 'প্রতিটি শিক্ষকের সাপ্তাহিক পাঠদান ও অবসর সময়সূচি (শূন্য কনফ্লিক্ট)।'}
          </p>
        </div>
      </Card>

      {/* Prerequisite Setup Guidance Banner */}
      {viewMode === 'section' &&
        schoolClass &&
        (classSubjects.length === 0 || assignments.length === 0) && (
          <div className="no-print rounded-[var(--radius)] border border-amber-500/30 bg-amber-500/5 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-foreground">
                  {classSubjects.length === 0
                    ? `${schoolClass.nameBn || schoolClass.name} শ্রেণিতে এখনো কোনো বিষয় যুক্ত করা হয়নি`
                    : `${schoolClass.nameBn || schoolClass.name} (${section?.name ?? ''}) শাখায় এখনো বিষয়ভিত্তিক শিক্ষক বণ্টন করা হয়নি`}
                </p>
                <p className="text-sm text-muted-foreground">
                  {classSubjects.length === 0
                    ? 'সহজে রুটিন তৈরি করতে আগে ধাপ ৩-এ গিয়ে এই শ্রেণির বিষয়গুলো নির্ধারণ করুন।'
                    : 'ধাপ ৪-এ গিয়ে বিষয়ভিত্তিক শিক্ষক নির্ধারণ করলে রুটিন তৈরির সময় শিক্ষক স্বয়ংক্রিয়ভাবে সিলেক্ট হবে।'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {classSubjects.length === 0 && (
                <Link
                  href="/admin/academic/class-subjects"
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius)] bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  {'ধাপ ৩: বিষয় যুক্ত করুন'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
              {assignments.length === 0 && (
                <Link
                  href="/admin/academic/teacher-assignments"
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius)] border border-border bg-card px-3 py-1.5 text-sm font-semibold text-foreground hover:bg-surface-muted transition-colors"
                >
                  {'ধাপ ৪: শিক্ষক বণ্টন করুন'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}

      {/* Add / Update Period Modal */}
      <Modal
        open={composerOpen}
        onClose={() => {
          setComposerOpen(false);
          setEditingRoutineId(null);
          setEditingGroupIds(null);
          setEditingSlot(null);
        }}
        title={
          isEditingGroup
            ? 'বিভাগভিত্তিক পিরিয়ড একসাথে আপডেট করুন'
            : editingRoutineId
              ? 'রুটিন পিরিয়ড আপডেট করুন'
              : 'রুটিনে নতুন পিরিয়ড বসান'
        }
        description={
          isEditingGroup
            ? 'এই পিরিয়ডের বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা বিভাগের বিষয়, শিক্ষক ও কক্ষ একসাথে পরিবর্তন করুন।'
            : editingRoutineId
              ? 'নির্বাচিত পিরিয়ডের বিষয়, শিক্ষক, কক্ষ বা সময় পরিবর্তন করুন।'
              : 'সরাসরি নির্বাচিত শ্রেণির রুটিনে নতুন পিরিয়ড যুক্ত করুন।'
        }
        size="lg"
      >
        <form onSubmit={onAdd} className="space-y-4">
          {/* Selected Section Header Banner */}
          <div className="flex items-center gap-3 p-3 rounded-xl border border-primary/20 bg-primary/5">
            <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground font-bold flex items-center justify-center text-sm shadow-xs uppercase">
              {section?.name || 'ক'}
            </div>
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-primary">
                {'নির্বাচিত শ্রেণি ও শাখা'}
              </p>
              <p className="text-sm font-bold text-foreground">
                {schoolClass?.nameBn || schoolClass?.name} · {'শাখা'} {section?.name || 'ক'}
              </p>
            </div>
          </div>

          {/* Mode Tabs for Classes 9 & 10 (Only shown when creating a new routine slot) */}
          {usesGroup && !isEditingModal && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-muted/80 border border-border">
              <button
                type="button"
                onClick={() => setRoutineType('single')}
                className={cn(
                  'py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer text-center',
                  routineType === 'single'
                    ? 'bg-background text-foreground shadow-xs font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {'একক / সাধারণ বিষয়'}
              </button>
              <button
                type="button"
                onClick={() => setRoutineType('group')}
                className={cn(
                  'py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5',
                  routineType === 'group'
                    ? 'bg-background text-primary shadow-xs font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Layers className="w-3.5 h-3.5" />
                {'বিভাগভিত্তিক (বিজ্ঞান + মানবিক + ব্যবসায়)'}
              </button>
            </div>
          )}

          {/* Department Selector when editing a Class 9/10 slot */}
          {usesGroup && editingRoutineId && (
            <FormField label={'বিভাগ (গ্রুপ)'}>
              <Select
                value={form.groupId}
                onChange={(event) => {
                  const nextGId = event.target.value;
                  setForm({ ...form, groupId: nextGId, classSubjectId: '' });
                }}
              >
                <option value="">{'সাধারণ (সকলের জন্য সমবেত)'}</option>
                {groupList.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nameBn || g.name}
                  </option>
                ))}
              </Select>
            </FormField>
          )}

          {/* Schedule Timing (Day & Period) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label={'সপ্তাহের বার *'} required>
              <Select
                value={form.day}
                onChange={(event) => setForm({ ...form, day: event.target.value as WeekDay })}
              >
                {scheduleDays.map((day) => (
                  <option key={day} value={day}>
                    {DAY_LABEL[day][0]}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label={'সময় / পিরিয়ড *'} required>
              <Select
                value={form.periodNumber}
                onChange={(event) => setForm({ ...form, periodNumber: Number(event.target.value) })}
              >
                {schedulePeriods.map((period) => (
                  <option key={period.period} value={period.period}>
                    {period.labelBn} · {period.timeBn}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          {/* SINGLE / COMMON SUBJECT VIEW */}
          {(routineType === 'single' || !usesGroup) && (
            <div className="space-y-3">
              {!form.isBreak && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Subject */}
                  <FormField label={'বিষয় *'} required>
                    <Select
                      value={form.classSubjectId}
                      onChange={(event) => {
                        const nextCsId = event.target.value;
                        if (!nextCsId) {
                          setForm({ ...form, classSubjectId: '', staffId: '' });
                          return;
                        }
                        const matchAssignment = getAssignedStaffForSubject(nextCsId);
                        setForm({
                          ...form,
                          classSubjectId: nextCsId,
                          staffId: matchAssignment?.staffId || '',
                        });
                      }}
                    >
                      <option value="">{'বিষয় বাছাই করুন'}</option>
                      {selectableSubjects.map((cs) => {
                        const subName = cs.subject?.name || subjectsList.find((s) => s.id === cs.subjectId)?.name || '—';
                        const grp = cs.group || (cs.groupId ? groupList.find((g) => g.id === cs.groupId) : null);
                        const grpTag = grp ? ` [${grp.nameBn || grp.name}]` : '';
                        const scheduledPeriodOnDay = slots.find(
                          (s) =>
                            !s.isBreak &&
                            s.id !== editingRoutineId &&
                            s.day === form.day &&
                            s.subject?.classSubjectId === cs.id
                        );

                        return (
                          <option key={cs.id} value={cs.id}>
                            {subName}{grpTag} {cs.isOptional ? `(${'ঐচ্ছিক'})` : ''}{scheduledPeriodOnDay ? ` — [এই দিনে ${periodClock(scheduledPeriodOnDay.periodNumber, schedulePeriods).labelBn}-এ যুক্ত]` : ''}
                          </option>
                        );
                      })}
                    </Select>
                  </FormField>

                  {/* Teacher */}
                  {(() => {
                    const matchAssignment = form.classSubjectId
                      ? getAssignedStaffForSubject(form.classSubjectId)
                      : null;
                    const isUnassignedSubject = Boolean(form.classSubjectId && !matchAssignment);
                    const matchInfo = form.classSubjectId
                      ? getSubjectTeacherMatch(form.classSubjectId)
                      : null;
                    const teacherHint = matchInfo?.isFilteredBySubject
                      ? `${matchInfo.departmentTitleBn ?? 'সংশ্লিষ্ট বিভাগ'} (${formatNumber(matchInfo.teachers.length, 'bn')} জন) সবার আগে ও নিচে অন্যান্য শিক্ষক`
                      : matchInfo?.isFallbackAll
                        ? 'সংশ্লিষ্ট বিভাগ না থাকায় সকল সক্রিয় শিক্ষক দেখানো হচ্ছে'
                        : undefined;
                    return (
                      <div className="space-y-1.5">
                        <FormField label={'শিক্ষক'} hint={teacherHint}>
                          <Select
                            value={form.staffId}
                            onChange={(event) => setForm({ ...form, staffId: event.target.value })}
                          >
                            <option value="">{'শিক্ষক বাছাই করুন'}</option>
                            {renderTeacherSelectOptions(form.classSubjectId, form.staffId)}
                          </Select>
                        </FormField>
                        {isUnassignedSubject && (
                          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                            {'সতর্কবার্তা: এই শাখা ও বিষয়ের জন্য এখনো কোনো শিক্ষক বণ্টন করা হয়নি। প্রয়োজনে ম্যানুয়ালি শিক্ষক নির্বাচন করুন।'}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Room */}
                  <FormField label={'কক্ষ নম্বর *'} required>
                    <Select
                      value={form.roomId}
                      onChange={(event) => {
                        const nextRoomId = event.target.value;
                        const meta = nextRoomId ? roomById.get(nextRoomId) : undefined;
                        setForm({
                          ...form,
                          roomId: nextRoomId,
                          room: meta ? meta.nameBn || meta.name : '',
                        });
                      }}
                    >
                      <option value="">
                        {activeRooms.length === 0 ? 'কোনো কক্ষ পাওয়া যায়নি' : 'কক্ষ বাছাই করুন'}
                      </option>
                      {!form.roomId && form.room && (
                        <option value="" disabled>
                          {form.room}
                        </option>
                      )}
                      {renderRoomSelectOptions(form.roomId)}
                    </Select>
                    {activeRooms.length === 0 && (
                      <Link
                        href="/admin/academic/rooms"
                        className="inline-block text-xs font-semibold text-primary hover:underline mt-1"
                      >
                        {'+ কক্ষ ব্যবস্থাপনা থেকে কক্ষ যুক্ত করুন'}
                      </Link>
                    )}
                  </FormField>
                </div>
              )}
            </div>
          )}

          {/* 3-GROUP ELECTIVE VIEW (Classes 9 & 10) */}
          {usesGroup && routineType === 'group' && (
            <div className="space-y-3.5">
              {/* Info Alert */}
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-sm text-amber-800">
                <Lightbulb className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <p>
                  {'বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা বিভাগের শিক্ষার্থীরা একই সময়ে নিজ নিজ কক্ষে আলাদা বিষয়ে ক্লাসে অংশ নেবে।'}
                </p>
              </div>

              {/* 1. Science Group Card */}
              <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.03] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded text-sm font-bold bg-emerald-600 text-white tracking-wide">
                    {'বিজ্ঞান বিভাগ (SCIENCE GROUP)'}
                  </span>
                  <span className="text-sm font-semibold text-emerald-600">
                    {scienceSubjects.length} {'টি বিষয় উপলব্ধ'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <FormField label={'বিষয় *'} required>
                    <Select
                      value={groupForm.science.classSubjectId}
                      onChange={(e) => {
                        const nextCs = e.target.value;
                        const matchAssigned = assignments.find((a) => a.classSubjectId === nextCs);
                        setGroupForm({
                          ...groupForm,
                          science: {
                            ...groupForm.science,
                            classSubjectId: nextCs,
                            staffId: matchAssigned?.staffId || '',
                          },
                        });
                      }}
                    >
                      <option value="">{'বিষয় নির্বাচন করুন'}</option>
                      {scienceSubjects.map((cs) => {
                        const subName = cs.subject?.name || subjectsList.find((s) => s.id === cs.subjectId)?.name || '—';
                        return (
                          <option key={cs.id} value={cs.id}>
                            {subName} {cs.isOptional ? `(${'ঐচ্ছিক'})` : ''}
                          </option>
                        );
                      })}
                    </Select>
                  </FormField>

                  <FormField
                    label={'শিক্ষক'}
                    hint={
                      groupForm.science.classSubjectId &&
                      !assignments.some((a) => a.classSubjectId === groupForm.science.classSubjectId)
                        ? 'সতর্কবার্তা: এই বিষয়ে এখনো শিক্ষক বণ্টন করা হয়নি। প্রয়োজনে ম্যানুয়ালি নির্বাচন করুন।'
                        : undefined
                    }
                  >
                    <Select
                      value={groupForm.science.staffId}
                      onChange={(e) =>
                        setGroupForm({
                          ...groupForm,
                          science: { ...groupForm.science, staffId: e.target.value },
                        })
                      }
                    >
                      <option value="">{'শিক্ষক বাছাই করুন'}</option>
                      {renderTeacherSelectOptions(groupForm.science.classSubjectId, groupForm.science.staffId)}
                    </Select>
                  </FormField>

                  <FormField label={'কক্ষ / ল্যাব *'} required>
                    <Select
                      value={groupForm.science.roomId}
                      onChange={(e) =>
                        setGroupForm({
                          ...groupForm,
                          science: { ...groupForm.science, roomId: e.target.value },
                        })
                      }
                    >
                      <option value="">{'কক্ষ বাছাই করুন'}</option>
                      {renderRoomSelectOptions(groupForm.science.roomId)}
                    </Select>
                  </FormField>
                </div>
              </div>

              {/* 2. Humanities / Arts Group Card */}
              <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.03] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded text-sm font-bold bg-amber-600 text-white tracking-wide">
                    {'মানবিক বিভাগ (HUMANITIES / ARTS GROUP)'}
                  </span>
                  <span className="text-sm font-semibold text-amber-600">
                    {humanitiesSubjects.length} {'টি বিষয় উপলব্ধ'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <FormField label={'বিষয় *'} required>
                    <Select
                      value={groupForm.humanities.classSubjectId}
                      onChange={(e) => {
                        const nextCs = e.target.value;
                        const matchAssigned = assignments.find((a) => a.classSubjectId === nextCs);
                        setGroupForm({
                          ...groupForm,
                          humanities: {
                            ...groupForm.humanities,
                            classSubjectId: nextCs,
                            staffId: matchAssigned?.staffId || '',
                          },
                        });
                      }}
                    >
                      <option value="">{'বিষয় নির্বাচন করুন'}</option>
                      {humanitiesSubjects.map((cs) => {
                        const subName = cs.subject?.name || subjectsList.find((s) => s.id === cs.subjectId)?.name || '—';
                        return (
                          <option key={cs.id} value={cs.id}>
                            {subName} {cs.isOptional ? `(${'ঐচ্ছিক'})` : ''}
                          </option>
                        );
                      })}
                    </Select>
                  </FormField>

                  <FormField
                    label={'শিক্ষক'}
                    hint={
                      groupForm.humanities.classSubjectId &&
                      !assignments.some((a) => a.classSubjectId === groupForm.humanities.classSubjectId)
                        ? 'সতর্কবার্তা: এই বিষয়ে এখনো শিক্ষক বণ্টন করা হয়নি। প্রয়োজনে ম্যানুয়ালি নির্বাচন করুন।'
                        : undefined
                    }
                  >
                    <Select
                      value={groupForm.humanities.staffId}
                      onChange={(e) =>
                        setGroupForm({
                          ...groupForm,
                          humanities: { ...groupForm.humanities, staffId: e.target.value },
                        })
                      }
                    >
                      <option value="">{'শিক্ষক বাছাই করুন'}</option>
                      {renderTeacherSelectOptions(groupForm.humanities.classSubjectId, groupForm.humanities.staffId)}
                    </Select>
                  </FormField>

                  <FormField label={'কক্ষ / ল্যাব *'} required>
                    <Select
                      value={groupForm.humanities.roomId}
                      onChange={(e) =>
                        setGroupForm({
                          ...groupForm,
                          humanities: { ...groupForm.humanities, roomId: e.target.value },
                        })
                      }
                    >
                      <option value="">{'কক্ষ বাছাই করুন'}</option>
                      {renderRoomSelectOptions(groupForm.humanities.roomId)}
                    </Select>
                  </FormField>
                </div>
              </div>

              {/* 3. Commerce / Business Studies Group Card */}
              <div className="p-3.5 rounded-xl border border-sky-500/30 bg-sky-500/[0.03] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded text-sm font-bold bg-sky-600 text-white tracking-wide">
                    {'ব্যবসায় শিক্ষা বিভাগ (COMMERCE / BUSINESS STUDIES GROUP)'}
                  </span>
                  <span className="text-sm font-semibold text-sky-600">
                    {businessSubjects.length} {'টি বিষয় উপলব্ধ'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <FormField label={'বিষয় *'} required>
                    <Select
                      value={groupForm.business.classSubjectId}
                      onChange={(e) => {
                        const nextCs = e.target.value;
                        const matchAssigned = assignments.find((a) => a.classSubjectId === nextCs);
                        setGroupForm({
                          ...groupForm,
                          business: {
                            ...groupForm.business,
                            classSubjectId: nextCs,
                            staffId: matchAssigned?.staffId || '',
                          },
                        });
                      }}
                    >
                      <option value="">{'বিষয় নির্বাচন করুন'}</option>
                      {businessSubjects.map((cs) => {
                        const subName = cs.subject?.name || subjectsList.find((s) => s.id === cs.subjectId)?.name || '—';
                        return (
                          <option key={cs.id} value={cs.id}>
                            {subName} {cs.isOptional ? `(${'ঐচ্ছিক'})` : ''}
                          </option>
                        );
                      })}
                    </Select>
                  </FormField>

                  <FormField
                    label={'শিক্ষক'}
                    hint={
                      groupForm.business.classSubjectId &&
                      !assignments.some((a) => a.classSubjectId === groupForm.business.classSubjectId)
                        ? 'সতর্কবার্তা: এই বিষয়ে এখনো শিক্ষক বণ্টন করা হয়নি। প্রয়োজনে ম্যানুয়ালি নির্বাচন করুন।'
                        : undefined
                    }
                  >
                    <Select
                      value={groupForm.business.staffId}
                      onChange={(e) =>
                        setGroupForm({
                          ...groupForm,
                          business: { ...groupForm.business, staffId: e.target.value },
                        })
                      }
                    >
                      <option value="">{'শিক্ষক বাছাই করুন'}</option>
                      {renderTeacherSelectOptions(groupForm.business.classSubjectId, groupForm.business.staffId)}
                    </Select>
                  </FormField>

                  <FormField label={'কক্ষ / ল্যাব *'} required>
                    <Select
                      value={groupForm.business.roomId}
                      onChange={(e) =>
                        setGroupForm({
                          ...groupForm,
                          business: { ...groupForm.business, roomId: e.target.value },
                        })
                      }
                    >
                      <option value="">{'কক্ষ বাছাই করুন'}</option>
                      {renderRoomSelectOptions(groupForm.business.roomId)}
                    </Select>
                  </FormField>
                </div>
              </div>
            </div>
          )}

          {/* Validation & Conflict Banner */}
          {modalValidationErrors.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive space-y-1.5"
            >
              {modalValidationErrors.map((errMsg, idx) => (
                <div key={idx} className="flex items-start gap-2 font-medium leading-snug">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errMsg}</span>
                </div>
              ))}
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-border">
            {isEditingGroup ? (
              <Button
                type="button"
                variant="destructive"
                onClick={openGroupDeleteConfirm}
              >
                <Trash2 className="w-4 h-4 mr-1" />
                {'পুরো পিরিয়ড মুছুন'}
              </Button>
            ) : editingRoutineId ? (
              <Button
                type="button"
                variant="destructive"
                onClick={() =>
                  openDeleteConfirm(
                    editingSlot ?? {
                      id: editingRoutineId,
                      day: form.day,
                      periodNumber: form.periodNumber,
                      classSubjectId: form.classSubjectId,
                      isBreak: form.isBreak,
                    }
                  )
                }
              >
                <Trash2 className="w-4 h-4 mr-1" />
                {'পিরিয়ড মুছুন'}
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setComposerOpen(false);
                  setEditingRoutineId(null);
                  setEditingGroupIds(null);
                  setEditingSlot(null);
                }}
              >
                {'বাতিল'}
              </Button>
              <Button type="submit" variant="primary" disabled={modalSaving || modalValidationErrors.length > 0}>
                <Check className="w-4 h-4 mr-1" />
                {modalSaving
                  ? 'সংরক্ষণ হচ্ছে...'
                  : isEditingGroup
                    ? 'সব বিভাগ আপডেট করুন'
                    : editingRoutineId
                      ? 'আপডেট সংরক্ষণ করুন'
                      : 'রুটিনে যুক্ত করুন'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Print Letterhead */}
      <div className="hidden print:flex items-center justify-between border-b border-border pb-4 mb-4">
        <div className="flex items-center gap-3">
          <SchoolEmblem size={44} />
          <div>
            <h1 className="text-lg font-bold text-foreground">{schoolName}</h1>
            <p className="text-sm text-muted-foreground">
              {viewMode === 'section'
                ? `সাপ্তাহিক ক্লাস রুটিন ${year.name} · ${schoolClass?.nameBn ?? schoolClass?.name ?? ''} (শাখা: ${section?.name ?? ''}${usesGroup && selectedGroupFilter !== 'ALL' ? ` · ${groupNameById.get(selectedGroupFilter) ?? ''} বিভাগ` : ''})`
                : `শিক্ষকের সাপ্তাহিক রুটিন ${year.name} · ${selectedTeacher?.name ?? ''}`}
            </p>
          </div>
        </div>
        {viewMode === 'section' && classTeacher && (
          <p className="text-sm text-muted-foreground">
            {'শ্রেণিশিক্ষক:'} {classTeacher.name}
          </p>
        )}
      </div>

      {/* Weekly Grid */}
      <Card className="p-0 overflow-x-auto print-landscape">
        <table className="w-full text-base border-collapse min-w-[1040px]">
          <thead className="bg-surface-muted text-muted-foreground">
            <tr>
              <th className="p-3 border-b border-r border-border text-left font-semibold w-28">
                {'বার'}
              </th>
              {periodsBeforeBreak.map((period) => (
                <th key={period.period} className="p-3 border-b border-r border-border/50 text-left">
                  <div className="font-semibold text-foreground text-sm">{period.labelBn}</div>
                  <div className="text-sm text-muted-foreground tabular-nums mt-0.5">
                    {period.timeBn}
                  </div>
                </th>
              ))}
              {hasBreak && (
              <th className="p-2.5 border-b border-x border-border text-center bg-surface-muted/80 w-24">
                <div className="text-sm font-semibold text-primary">{'টিফিন'}</div>
                <div className="text-sm text-muted-foreground tabular-nums mt-0.5">
                  {schoolSchedule.breakTimeBn}
                </div>
              </th>
              )}
              {periodsAfterBreak.map((period) => (
                <th key={period.period} className="p-3 border-b border-r border-border/50 last:border-r-0 text-left">
                  <div className="font-semibold text-foreground text-sm">{period.labelBn}</div>
                  <div className="text-sm text-muted-foreground tabular-nums mt-0.5">
                    {period.timeBn}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {scheduleDays.map((day, dayIndex) => (
              <tr key={day} className={today === day ? 'bg-primary/[0.03]' : undefined}>
                <td className="p-3 font-semibold border-r border-border bg-surface-muted/30 whitespace-nowrap align-top">
                  <div className="flex flex-col gap-1">
                    <StatusBadge enumName="WeekDay" value={day} />
                    {today === day && (
                      <span className="text-sm font-semibold text-primary">
                        {'আজকের দিন'}
                      </span>
                    )}
                  </div>
                </td>
                {periodsBeforeBreak.map(({ period: p }) =>
                  viewMode === 'section' ? renderSectionCell(day, p) : renderTeacherCell(day, p)
                )}
                {hasBreak && dayIndex === 0 && (
                  <td
                    rowSpan={scheduleDays.length}
                    className="p-2.5 border-x border-border bg-surface-muted/40 text-center align-middle"
                  >
                    <div className="flex flex-col items-center justify-center gap-1 text-sm font-semibold text-muted-foreground">
                      <Clock className="w-4 h-4 text-primary" />
                      <span>{'টিফিন'}</span>
                      <span className="tabular-nums">{schoolSchedule.breakTimeBn}</span>
                    </div>
                  </td>
                )}
                {periodsAfterBreak.map(({ period: p }) =>
                  viewMode === 'section' ? renderSectionCell(day, p) : renderTeacherCell(day, p)
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (deleting) return;
          setDeleteTarget(null);
        }}
        onConfirm={confirmDeleteSlot}
        title={deleteTarget?.isGroupBatch ? 'বিভাগভিত্তিক পিরিয়ড মুছুন' : 'রুটিন পিরিয়ড মুছুন'}
        description={
          deleteTarget
            ? `আপনি কি নিশ্চিতভাবে ${deleteTarget.dayLabel} ${deleteTarget.periodLabel}-এর "${deleteTarget.subjectTitle}" রুটিন থেকে মুছে ফেলতে চান?`
            : ''
        }
        confirmLabel={'মুছে ফেলুন'}
        destructive
        loading={deleting}
      />
    </div>
  );
}
