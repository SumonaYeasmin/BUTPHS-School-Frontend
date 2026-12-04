import { WeekDay } from '../enums';

export interface TeacherAssignment {
  id: string;
  staffId: string;
  academicYearId: string;
  classId: string;
  sectionId: string;
  classSubjectId: string;
  canEnterMarks: boolean;
  assignedDate: string;
  releasedDate?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SectionClassTeacher {
  id: string;
  academicYearId: string;
  sectionId: string;
  staffId: string;
  assignedDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassRoutine {
  id: string;
  academicYearId: string;
  classId?: string;
  teacherAssignmentId?: string | null;
  classSubjectId?: string | null;
  groupId?: string | null;
  staffId?: string | null;
  sectionId: string;
  day: WeekDay;
  periodNumber: number;
  periodName?: string | null;
  startTime: string;
  endTime: string;
  room?: string | null;
  isBreak?: boolean;
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
}
