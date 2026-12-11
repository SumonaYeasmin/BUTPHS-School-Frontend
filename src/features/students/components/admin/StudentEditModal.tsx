'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Camera,
  GraduationCap,
  MapPin,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import { LoadingSkeleton } from '@/src/components/shared/Feedback';
import { resolveMediaUrl } from '@/src/lib/media-url';
import {
  Button,
  FormField,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/src/components/ui/primitives';
import {
  BloodGroup,
  CardStatus,
  Gender,
  RelationshipType,
  Religion,
  StudentStatus,
} from '@/src/types/enums';
import { useUpdateStudentMutation } from '@/src/store/api';
import type { UpdateStudentPayload } from '@/src/features/students/api/students.api';
import { useGetStudentByIdQuery } from '@/src/features/students/api/students.api';
import { useGetAcademicYearsQuery } from '@/src/services/academic/year.api';
import { useGetSchoolClassesQuery } from '@/src/services/academic/class.api';
import { useGetSectionsQuery } from '@/src/services/academic/section.api';
import { useGetAcademicGroupsQuery } from '@/src/services/academic/group.api';
import { useGetClassSubjectsQuery } from '@/src/services/academic/class-subject.api';
import type { MockDatabase } from '@/src/mocks/seed';
import type {
  Parent,
  ParentStudent,
  Student,
  StudentEnrollment,
  StudentRFIDcard,
} from '@/src/types/entities';
import {
  formatStructuredAddress,
  parseAddressToStructured,
} from '@/src/features/admission/rules';
import type { StructuredAddress } from '@/src/types/proposed/future';
import { BLOOD_LABEL, errorMessage } from './studentShared';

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

function cleanDigits(value: string, maxLength: number): string {
  return value
    .replace(/[০-৯]/g, (ch) => BN_TO_EN_DIGITS[ch] ?? ch)
    .replace(/\D/g, '')
    .slice(0, maxLength);
}

function cleanDecimal(value: string, maxLength = 4): string {
  const normalized = value
    .replace(/[০-৯]/g, (ch) => BN_TO_EN_DIGITS[ch] ?? ch)
    .replace(/[^0-9.]/g, '');
  const parts = normalized.split('.');
  const rebuilt =
    parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('')}` : normalized;
  return rebuilt.slice(0, maxLength);
}

const BD_PHONE_RE = /^01[3-9]\d{8}$/;
const NID_RE = /^(?:\d{10}|\d{13}|\d{17})$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface StudentEditFormState {
  nameEn: string;
  nameBn: string;
  photo: string;
  dateOfBirth: string;
  gender: Gender;
  bloodGroup: BloodGroup | '';
  religion: Religion | '';
  birthCertificateNo: string;
  boardRegistrationNo: string;
  boardRoll: string;
  boardRegistrationSession: string;
  rfidCardNo: string;
  presentAddressParts: StructuredAddress;
  permanentAddressParts: StructuredAddress;
  sameAsPermanent: boolean;
  status: StudentStatus;
  sectionId: string;
  groupId: string;
  optionalClassSubjectId: string;
  roll: string;
  formSerialNo: string;
  remarks: string;
  fatherAlive: boolean;
  fatherNameBn: string;
  fatherNameEn: string;
  fatherOccupation: string;
  fatherPhone: string;
  fatherEmail: string;
  fatherNid: string;
  motherAlive: boolean;
  motherNameBn: string;
  motherNameEn: string;
  motherOccupation: string;
  motherPhone: string;
  motherEmail: string;
  motherNid: string;
  primaryGuardianType: 'FATHER' | 'MOTHER' | 'LEGAL_GUARDIAN';
  guardianMonthlyIncome: string;
  hasSeparateGuardian: boolean;
  legalGuardianNameBn: string;
  legalGuardianNameEn: string;
  legalGuardianRelation: string;
  legalGuardianPhone: string;
  legalGuardianNid: string;
  legalGuardianAddress: string;
  previousSchoolName: string;
  previousSchoolAddress: string;
  prevExamPassingYear: string;
  prevExamRoll: string;
  prevExamGpa: string;
  previousGrade: string;
}

const EMPTY_FORM_STATE: StudentEditFormState = {
  nameEn: '',
  nameBn: '',
  photo: '',
  dateOfBirth: '',
  gender: Gender.MALE,
  bloodGroup: '',
  religion: '',
  birthCertificateNo: '',
  boardRegistrationNo: '',
  boardRoll: '',
  boardRegistrationSession: '',
  rfidCardNo: '',
  presentAddressParts: { village: '', postOffice: '', postCode: '', upazila: '', district: '' },
  permanentAddressParts: { village: '', postOffice: '', postCode: '', upazila: '', district: '' },
  sameAsPermanent: false,
  status: StudentStatus.ACTIVE,
  sectionId: '',
  groupId: '',
  optionalClassSubjectId: '',
  roll: '',
  formSerialNo: '',
  remarks: '',
  fatherAlive: true,
  fatherNameBn: '',
  fatherNameEn: '',
  fatherOccupation: '',
  fatherPhone: '',
  fatherEmail: '',
  fatherNid: '',
  motherAlive: true,
  motherNameBn: '',
  motherNameEn: '',
  motherOccupation: '',
  motherPhone: '',
  motherEmail: '',
  motherNid: '',
  primaryGuardianType: 'FATHER',
  guardianMonthlyIncome: '',
  hasSeparateGuardian: false,
  legalGuardianNameBn: '',
  legalGuardianNameEn: '',
  legalGuardianRelation: '',
  legalGuardianPhone: '',
  legalGuardianNid: '',
  legalGuardianAddress: '',
  previousSchoolName: '',
  previousSchoolAddress: '',
  prevExamPassingYear: '',
  prevExamRoll: '',
  prevExamGpa: '',
  previousGrade: '',
};

type LiveStudentShape = Student & {
  enrollments?: Array<
    StudentEnrollment & {
      academicYear?: { id: string; name: string; isActive: boolean };
      schoolClass?: {
        id: string;
        name: string;
        nameBn?: string | null;
        numericValue: number;
      };
      section?: { id: string; name: string };
      group?: { id: string; name: string; nameBn?: string | null } | null;
    }
  >;
  parents?: Array<ParentStudent & { parent?: Parent }>;
  rfidcards?: StudentRFIDcard[];
};

export function StudentEditModal({
  open,
  onClose,
  onSaved,
  studentId,
  yearId,
  db,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void | Promise<void>;
  studentId: string | null;
  yearId: string;
  db?: MockDatabase;
}) {
  const [updateStudent, { isLoading }] = useUpdateStudentMutation();
  const { data: liveStudent, isLoading: loadingStudent } =
    useGetStudentByIdQuery(studentId!, { skip: !open || !studentId });
  const { data: liveYears = [] } = useGetAcademicYearsQuery();
  const { data: liveClasses = [] } = useGetSchoolClassesQuery();
  const { data: liveSections = [] } = useGetSectionsQuery();
  const { data: liveGroups = [] } = useGetAcademicGroupsQuery();
  const { data: liveClassSubjects = [] } = useGetClassSubjectsQuery({
    isActive: true,
  });

  const academicYears = liveYears.length ? liveYears : (db?.academicYears ?? []);
  const classes = liveClasses.length ? liveClasses : (db?.classes ?? []);
  const sections = liveSections.length ? liveSections : (db?.sections ?? []);
  const academicGroups = liveGroups.length ? liveGroups : (db?.academicGroups ?? []);
  const classSubjects = liveClassSubjects.length
    ? liveClassSubjects
    : (db?.classSubjects ?? []);

  const student = (liveStudent ??
    (studentId ? db?.students.find((item) => item.id === studentId) : undefined)) as
    | LiveStudentShape
    | undefined;

  const [form, setForm] = useState<StudentEditFormState>(EMPTY_FORM_STATE);
  const photoInputRef = React.useRef<HTMLInputElement | null>(null);

  const buildEditState = React.useCallback((): StudentEditFormState => {
    if (!student) return EMPTY_FORM_STATE;

    const stEnrollments = (
      student.enrollments ??
      (db?.enrollments ?? []).filter((item) => item.studentId === student.id)
    ).slice();
    const activeEnr =
      stEnrollments.find((item) => item.academicYearId === yearId) ?? stEnrollments[0];

    const stParents = student.parents
      ? student.parents.map((link) => ({ link, parent: link.parent }))
      : (db?.parentStudents ?? [])
          .filter((link) => link.studentId === student.id)
          .map((link) => ({
            link,
            parent: db?.parents.find((item) => item.id === link.parentId),
          }));

    const fatherEntry = stParents.find(
      (p) => p.link.relationship === RelationshipType.FATHER,
    );
    const motherEntry = stParents.find(
      (p) => p.link.relationship === RelationshipType.MOTHER,
    );
    const legalEntry = stParents.find(
      (p) => p.link.relationship === RelationshipType.GUARDIAN,
    );
    const father = fatherEntry?.parent;
    const mother = motherEntry?.parent;
    const legalGuardian = legalEntry?.parent;
    const primaryEntry =
      stParents.find((p) => p.link.isPrimary) ?? fatherEntry ?? motherEntry ?? legalEntry;
    const resolvedPrimaryType: 'FATHER' | 'MOTHER' | 'LEGAL_GUARDIAN' =
      primaryEntry?.link.relationship === RelationshipType.MOTHER
        ? 'MOTHER'
        : primaryEntry?.link.relationship === RelationshipType.GUARDIAN
          ? 'LEGAL_GUARDIAN'
          : 'FATHER';
    const stCards =
      student.rfidcards ??
      (db?.rfidCards ?? []).filter((item) => item.studentId === student.id);
    const activeRfid =
      stCards.find((item) => item.status === CardStatus.ACTIVE) ?? stCards[0];

    return {
      nameEn: student.nameEn ?? '',
      nameBn: student.nameBn ?? '',
      photo: student.photo ?? '',
      dateOfBirth: student.dateOfBirth ? student.dateOfBirth.slice(0, 10) : '',
      gender: student.gender,
      bloodGroup: student.bloodGroup ?? '',
      religion: student.religion ?? '',
      birthCertificateNo: student.birthCertificateNo ?? '',
      boardRegistrationNo: student.boardRegistrationNo ?? '',
      boardRoll: student.boardRoll ?? '',
      boardRegistrationSession: student.boardRegistrationSession ?? '',
      rfidCardNo: activeRfid?.cardNumber ?? '',
      presentAddressParts: parseAddressToStructured(student.presentAddress),
      permanentAddressParts: parseAddressToStructured(student.permanentAddress),
      sameAsPermanent:
        Boolean(student.permanentAddress?.trim()) &&
        student.presentAddress?.trim() === student.permanentAddress?.trim(),
      status: student.status,
      sectionId: activeEnr?.sectionId ?? '',
      groupId: activeEnr?.groupId ?? '',
      optionalClassSubjectId: activeEnr?.optionalClassSubjectId ?? '',
      roll: activeEnr?.roll ? String(activeEnr.roll) : '',
      formSerialNo: activeEnr?.formSerialNo ?? '',
      remarks: activeEnr?.remarks ?? '',
      fatherAlive: student.fatherAlive ?? true,
      fatherNameBn: father?.nameBn ?? '',
      fatherNameEn: father?.name ?? '',
      fatherOccupation: father?.occupation ?? '',
      fatherPhone: father?.phone && father.phone !== 'N/A' ? father.phone : '',
      fatherEmail: father?.email ?? '',
      fatherNid: father?.nid ?? '',
      motherAlive: student.motherAlive ?? true,
      motherNameBn: mother?.nameBn ?? '',
      motherNameEn: mother?.name ?? '',
      motherOccupation: mother?.occupation ?? '',
      motherPhone: mother?.phone && mother.phone !== 'N/A' ? mother.phone : '',
      motherEmail: mother?.email ?? '',
      motherNid: mother?.nid ?? '',
      primaryGuardianType: resolvedPrimaryType,
      guardianMonthlyIncome:
        primaryEntry?.parent?.monthlyIncome !== undefined &&
        primaryEntry?.parent?.monthlyIncome !== null
          ? String(primaryEntry.parent.monthlyIncome)
          : '',
      hasSeparateGuardian: Boolean(legalGuardian),
      legalGuardianNameBn: legalGuardian?.nameBn ?? '',
      legalGuardianNameEn: legalGuardian?.name ?? '',
      legalGuardianRelation: legalGuardian?.occupation ?? '',
      legalGuardianPhone:
        legalGuardian?.phone && legalGuardian.phone !== 'N/A'
          ? legalGuardian.phone
          : '',
      legalGuardianNid: legalGuardian?.nid ?? '',
      legalGuardianAddress: legalGuardian?.address ?? '',
      previousSchoolName: student.previousSchoolName ?? '',
      previousSchoolAddress: student.previousSchoolAddress ?? '',
      prevExamPassingYear: student.prevExamPassingYear
        ? String(student.prevExamPassingYear)
        : '',
      prevExamRoll: student.prevExamRoll ?? '',
      prevExamGpa:
        student.prevExamGpa !== undefined && student.prevExamGpa !== null
          ? String(student.prevExamGpa)
          : '',
      previousGrade: student.previousGrade ?? '',
    };
  }, [student, db, yearId]);

  useEffect(() => {
    if (open && student) {
      setForm(buildEditState());
    }
  }, [open, student, buildEditState]);

  if (!open) return null;

  if (loadingStudent && !student) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title={'শিক্ষার্থীর প্রোফাইল সম্পাদনা'}
        description={'তথ্য লোড হচ্ছে...'}
        maxWidth="max-w-3xl"
      >
        <div className="py-6">
          <LoadingSkeleton />
        </div>
      </Modal>
    );
  }

  if (!student) return null;

  const enrollments = (
    student.enrollments ??
    (db?.enrollments ?? []).filter((item) => item.studentId === student.id)
  )
    .slice()
    .sort((a, b) => {
      const ya = academicYears.find((y) => y.id === a.academicYearId)?.name ?? '';
      const yb = academicYears.find((y) => y.id === b.academicYearId)?.name ?? '';
      return yb.localeCompare(ya);
    });
  const enrollment =
    enrollments.find((item) => item.academicYearId === yearId) ?? enrollments[0];

  const guardians = (
    student.parents
      ? student.parents.map((link) => ({ link, parent: link.parent }))
      : (db?.parentStudents ?? [])
          .filter((link) => link.studentId === student.id)
          .map((link) => ({
            link,
            parent: db?.parents.find((item) => item.id === link.parentId),
          }))
  )
    .filter((g) => Boolean(g.parent))
    .sort((a, b) => Number(b.link.isPrimary) - Number(a.link.isPrimary));

  const fatherLink = guardians.find(
    (g) => g.link.relationship === RelationshipType.FATHER,
  );
  const motherLink = guardians.find(
    (g) => g.link.relationship === RelationshipType.MOTHER,
  );

  const enrolledClassObj = enrollment
    ? (classes.find((c) => c.id === enrollment.classId) ??
      (
        enrollment as {
          schoolClass?: {
            id: string;
            name: string;
            nameBn?: string | null;
            numericValue: number;
          };
        }
      ).schoolClass)
    : undefined;
  const enrolledNumericClass = enrolledClassObj?.numericValue ?? 6;

  const classSections = enrollment
    ? sections.filter(
        (s) => s.classId === enrollment.classId && s.isActive !== false,
      )
    : [];

  const optionalSubjectChoices = enrollment
    ? classSubjects.filter(
        (cs) =>
          cs.isOptional &&
          cs.isActive !== false &&
          cs.classId === enrollment.classId &&
          (!enrollment.academicYearId ||
            cs.academicYearId === enrollment.academicYearId) &&
          (!form.groupId || !cs.groupId || cs.groupId === form.groupId),
      )
    : [];

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('শুধুমাত্র JPG, PNG অথবা WebP ছবি আপলোড করুন।');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('ছবির সাইজ সর্বোচ্চ ২ মেগাবাইট হতে পারবে।');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, photo: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const saveEdit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!form.nameEn.trim() || form.nameEn.trim().length < 2) {
      toast.error('শিক্ষার্থীর ইংরেজি নাম লিখুন।');
      return;
    }
    if (
      form.birthCertificateNo.trim() &&
      !/^\d{17}$/.test(form.birthCertificateNo.trim())
    ) {
      toast.error('জন্ম নিবন্ধন নম্বর অবশ্যই ১৭ ডিজিটের হতে হবে।');
      return;
    }
    if (form.boardRoll.trim() && !/^[0-9]{4,10}$/.test(form.boardRoll.trim())) {
      toast.error('বোর্ড রোল / আইডি ৪ থেকে ১০ ডিজিটের সংখ্যা হতে হবে।');
      return;
    }
    if (
      form.boardRegistrationNo.trim() &&
      !/^[0-9]{8,14}$/.test(form.boardRegistrationNo.trim())
    ) {
      toast.error('বোর্ড রেজিস্ট্রেশন নম্বর ৮ থেকে ১৪ ডিজিটের সংখ্যা হতে হবে।');
      return;
    }
    if (form.fatherPhone.trim() && !BD_PHONE_RE.test(form.fatherPhone.trim())) {
      toast.error('পিতার মোবাইল নম্বর ১১ ডিজিটের সঠিক বাংলাদেশি নম্বর হতে হবে।');
      return;
    }
    if (form.motherPhone.trim() && !BD_PHONE_RE.test(form.motherPhone.trim())) {
      toast.error('মাতার মোবাইল নম্বর ১১ ডিজিটের সঠিক বাংলাদেশি নম্বর হতে হবে।');
      return;
    }
    if (form.fatherEmail.trim() && !EMAIL_RE.test(form.fatherEmail.trim())) {
      toast.error('পিতার সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }
    if (form.motherEmail.trim() && !EMAIL_RE.test(form.motherEmail.trim())) {
      toast.error('মাতার সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }
    if (form.fatherNid.trim() && !NID_RE.test(form.fatherNid.trim())) {
      toast.error('পিতার এনআইডি ১০, ১৩ অথবা ১৭ ডিজিটের হতে হবে।');
      return;
    }
    if (form.motherNid.trim() && !NID_RE.test(form.motherNid.trim())) {
      toast.error('মাতার এনআইডি ১০, ১৩ অথবা ১৭ ডিজিটের হতে হবে।');
      return;
    }
    if (
      form.legalGuardianPhone.trim() &&
      !BD_PHONE_RE.test(form.legalGuardianPhone.trim())
    ) {
      toast.error('আইনগত অভিভাবকের মোবাইল নম্বর ১১ ডিজিটের সঠিক বাংলাদেশি নম্বর হতে হবে।');
      return;
    }
    if (form.legalGuardianNid.trim() && !NID_RE.test(form.legalGuardianNid.trim())) {
      toast.error('আইনগত অভিভাবকের এনআইডি ১০, ১৩ অথবা ১৭ ডিজিটের হতে হবে।');
      return;
    }
    if (form.prevExamGpa.trim()) {
      const gpaNum = Number(form.prevExamGpa.trim());
      if (Number.isNaN(gpaNum) || gpaNum < 0 || gpaNum > 5) {
        toast.error('জিপিএ ০.০০ থেকে ৫.০০-এর মধ্যে হতে হবে।');
        return;
      }
    }
    if (
      form.permanentAddressParts.postCode.trim() &&
      !/^\d{4}$/.test(form.permanentAddressParts.postCode.trim())
    ) {
      toast.error('স্থায়ী ঠিকানার পোস্ট কোড ৪ ডিজিটের হতে হবে।');
      return;
    }
    if (
      !form.sameAsPermanent &&
      form.presentAddressParts.postCode.trim() &&
      !/^\d{4}$/.test(form.presentAddressParts.postCode.trim())
    ) {
      toast.error('বর্তমান ঠিকানার পোস্ট কোড ৪ ডিজিটের হতে হবে।');
      return;
    }

    const permanentFormatted = formatStructuredAddress(form.permanentAddressParts);
    const presentFormatted = formatStructuredAddress(
      form.sameAsPermanent ? form.permanentAddressParts : form.presentAddressParts,
    );

    const payload: UpdateStudentPayload = {
      id: student.id,
      nameEn: form.nameEn.trim(),
      nameBn: form.nameBn.trim() || undefined,
      photo: form.photo.trim() || undefined,
      dateOfBirth: form.dateOfBirth ? form.dateOfBirth.slice(0, 10) : undefined,
      gender: form.gender,
      bloodGroup: form.bloodGroup || null,
      religion: form.religion || null,
      birthCertificateNo: form.birthCertificateNo.trim() || undefined,
      boardRegistrationNo: form.boardRegistrationNo.trim() || undefined,
      boardRoll: form.boardRoll.trim() || undefined,
      boardRegistrationSession: form.boardRegistrationSession.trim() || undefined,
      rfidCardNo: form.rfidCardNo.trim() || undefined,
      presentAddress: presentFormatted || undefined,
      permanentAddress: permanentFormatted || undefined,
      previousSchoolName: form.previousSchoolName.trim() || undefined,
      previousSchoolAddress: form.previousSchoolAddress.trim() || undefined,
      prevExamPassingYear: form.prevExamPassingYear.trim()
        ? Number(form.prevExamPassingYear.trim())
        : undefined,
      prevExamRoll: form.prevExamRoll.trim() || undefined,
      prevExamGpa: form.prevExamGpa.trim()
        ? Number(form.prevExamGpa.trim())
        : undefined,
      previousGrade: form.previousGrade.trim() || undefined,
      status:
        student.status === StudentStatus.TRANSFERRED ||
        student.status === StudentStatus.GRADUATED
          ? student.status
          : form.status === StudentStatus.INACTIVE
            ? StudentStatus.INACTIVE
            : StudentStatus.ACTIVE,
    };

    if (enrollment) {
      if (form.sectionId) payload.sectionId = form.sectionId;
      if (form.roll.trim()) {
        const rollNum = Number(form.roll.trim());
        if (!Number.isInteger(rollNum) || rollNum < 1) {
          toast.error('সঠিক রোল নম্বর প্রদান করুন।');
          return;
        }
        payload.roll = rollNum;
      }
      if (enrolledNumericClass >= 9 || enrollment.groupId) {
        payload.groupId = form.groupId || null;
        payload.optionalClassSubjectId = form.optionalClassSubjectId || null;
      }
      payload.formSerialNo = form.formSerialNo.trim();
      payload.remarks = form.remarks.trim();
    }

    payload.fatherAlive = form.fatherAlive;
    payload.fatherNameBn = form.fatherNameBn.trim();
    payload.fatherNameEn = form.fatherNameEn.trim();
    payload.fatherOccupation = form.fatherOccupation.trim();
    payload.fatherPhone = form.fatherPhone.trim();
    payload.fatherEmail = form.fatherEmail.trim();
    payload.fatherNid = form.fatherNid.trim();

    payload.motherAlive = form.motherAlive;
    payload.motherNameBn = form.motherNameBn.trim();
    payload.motherNameEn = form.motherNameEn.trim();
    payload.motherOccupation = form.motherOccupation.trim();
    payload.motherPhone = form.motherPhone.trim();
    payload.motherEmail = form.motherEmail.trim();
    payload.motherNid = form.motherNid.trim();

    payload.primaryGuardianType = form.primaryGuardianType;
    if (form.guardianMonthlyIncome.trim()) {
      const incomeNum = Number(form.guardianMonthlyIncome.trim());
      if (!Number.isNaN(incomeNum) && incomeNum >= 0) {
        payload.guardianMonthlyIncome = incomeNum;
      }
    }

    if (form.hasSeparateGuardian || form.primaryGuardianType === 'LEGAL_GUARDIAN') {
      payload.legalGuardianNameBn = form.legalGuardianNameBn.trim();
      payload.legalGuardianNameEn = form.legalGuardianNameEn.trim();
      payload.legalGuardianRelation = form.legalGuardianRelation.trim();
      payload.legalGuardianPhone = form.legalGuardianPhone.trim();
      payload.legalGuardianNid = form.legalGuardianNid.trim();
      payload.legalGuardianAddress = form.legalGuardianAddress.trim();
    }

    try {
      await updateStudent(payload).unwrap();
      await Promise.resolve(onSaved?.());
      toast.success('শিক্ষার্থীর তথ্য হালনাগাদ হয়েছে।');
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, 'হালনাগাদ করা যায়নি।'));
    }
  };

  return (
      <Modal
        open={open}
        onClose={onClose}
        title={"শিক্ষার্থীর প্রোফাইল সম্পাদনা"}
        description={
          "শিক্ষার্থীর ব্যক্তিগত, একাডেমিক, অভিভাবক এবং ঠিকানার তথ্য হালনাগাদ করুন।"
        }
        maxWidth="max-w-3xl"
      >
        <form onSubmit={saveEdit} noValidate className="space-y-5">
          {/* Photo Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-surface-muted/30 p-3.5">
            <div className="flex items-center gap-3.5">
              <div className="w-24 aspect-[7/9] rounded-none border-2 border-white bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-md ring-1 ring-border">
                {form.photo ? (
                  <img
                    src={resolveMediaUrl(form.photo)}
                    alt={form.nameBn || form.nameEn || "Student photo"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-6 h-6 text-muted-foreground" />
                )}
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-foreground">
                  {"শিক্ষার্থীর ছবি (ঐচ্ছিক)"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {"JPG, PNG বা WebP ফরম্যাটে সর্বোচ্চ ২ মেগাবাইট"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handlePhotoUpload}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => photoInputRef.current?.click()}
              >
                <Upload className="w-4 h-4" />
                <span>{form.photo ? "ছবি পরিবর্তন" : "ছবি আপলোড"}</span>
              </Button>
              {form.photo && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => setForm((prev) => ({ ...prev, photo: "" }))}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{"মুছুন"}</span>
                </Button>
              )}
            </div>
          </div>

          {/* 1. Personal & Identity Info */}
          <section className="rounded-2xl border border-border/80 bg-surface-muted/20 p-4 space-y-3.5">
            <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-primary border-b border-border/70 pb-2">
              <User className="w-4 h-4" aria-hidden="true" />
              <h3>{"১. ব্যক্তিগত ও নিবন্ধন তথ্য"}</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FormField label={"ইংরেজি নাম"} required>
                <Input
                  placeholder="ইংরেজি পূর্ণ নাম"
                  value={form.nameEn}
                  onChange={(event) =>
                    setForm({ ...form, nameEn: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"বাংলা নাম"}>
                <Input
                  placeholder="বাংলা পূর্ণ নাম"
                  value={form.nameBn}
                  onChange={(event) =>
                    setForm({ ...form, nameBn: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"জন্ম তারিখ"}>
                <Input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(event) =>
                    setForm({ ...form, dateOfBirth: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"লিঙ্গ"}>
                <Select
                  value={form.gender}
                  onChange={(event) =>
                    setForm({ ...form, gender: event.target.value as Gender })
                  }
                >
                  <option value={Gender.MALE}>{"ছাত্র"}</option>
                  <option value={Gender.FEMALE}>{"ছাত্রী"}</option>
                </Select>
              </FormField>
              <FormField label={"জন্ম নিবন্ধন নম্বর (১৭ ডিজিট)"}>
                <Input
                  inputMode="numeric"
                  maxLength={17}
                  placeholder="১৭ ডিজিটের নম্বর"
                  className="font-mono tabular-nums"
                  value={form.birthCertificateNo}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      birthCertificateNo: cleanDigits(event.target.value, 17),
                    })
                  }
                />
              </FormField>
              <FormField label={"বোর্ড রেজিস্ট্রেশন নম্বর"}>
                <Input
                  inputMode="numeric"
                  maxLength={14}
                  placeholder="৮–১৪ ডিজিটের নম্বর"
                  className="font-mono tabular-nums"
                  value={form.boardRegistrationNo}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      boardRegistrationNo: cleanDigits(event.target.value, 14),
                    })
                  }
                />
              </FormField>
              <FormField label={"বোর্ড রোল / আইডি"}>
                <Input
                  placeholder="৪–১০ ডিজিটের বোর্ড রোল"
                  inputMode="numeric"
                  maxLength={10}
                  className="font-mono tabular-nums"
                  value={form.boardRoll}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      boardRoll: cleanDigits(event.target.value, 10),
                    })
                  }
                />
              </FormField>
              <FormField label={"বোর্ড রেজিস্ট্রেশন সেশন"}>
                <Input
                  placeholder="যেমন: 2025-26"
                  className="font-mono tabular-nums"
                  value={form.boardRegistrationSession}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      boardRegistrationSession: event.target.value,
                    })
                  }
                />
              </FormField>
              <FormField label={"RFID কার্ড নম্বর"}>
                <Input
                  placeholder="RFID কার্ড নম্বর (ঐচ্ছিক)"
                  className="font-mono tabular-nums"
                  value={form.rfidCardNo}
                  onChange={(event) =>
                    setForm({ ...form, rfidCardNo: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"রক্তের গ্রুপ"}>
                <Select
                  value={form.bloodGroup}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      bloodGroup: (event.target.value || "") as BloodGroup | "",
                    })
                  }
                >
                  <option value="">{"নির্বাচন করুন"}</option>
                  {Object.keys(BLOOD_LABEL).map((bg) => (
                    <option key={bg} value={bg}>
                      {BLOOD_LABEL[bg]}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label={"ধর্ম"}>
                <Select
                  value={form.religion}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      religion: (event.target.value || "") as Religion | "",
                    })
                  }
                >
                  <option value="">{"নির্বাচন করুন"}</option>
                  <option value={Religion.ISLAM}>{"ইসলাম"}</option>
                  <option value={Religion.HINDUISM}>{"হিন্দু"}</option>
                  <option value={Religion.BUDDHISM}>{"বৌদ্ধ"}</option>
                  <option value={Religion.CHRISTIANITY}>{"খ্রিষ্টান"}</option>
                </Select>
              </FormField>
              {student.status !== StudentStatus.TRANSFERRED &&
                student.status !== StudentStatus.GRADUATED && (
                  <FormField label={"অবস্থা"}>
                    <Select
                      value={form.status}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          status: event.target.value as StudentStatus,
                        })
                      }
                    >
                      <option value={StudentStatus.ACTIVE}>{"সক্রিয়"}</option>
                      <option value={StudentStatus.INACTIVE}>
                        {"নিষ্ক্রিয়"}
                      </option>
                    </Select>
                  </FormField>
                )}
            </div>
          </section>

          {/* 2. Active Enrollment Corrections */}
          {enrollment && (
            <section className="rounded-2xl border border-border/80 bg-surface-muted/20 p-4 space-y-3.5">
              <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-primary border-b border-border/70 pb-2">
                <GraduationCap className="w-4 h-4" aria-hidden="true" />
                <h3>{"২. শ্রেণি ও ভর্তি সংক্রান্ত তথ্য"}</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField label={"শাখা"}>
                  <Select
                    value={form.sectionId}
                    onChange={(event) =>
                      setForm({ ...form, sectionId: event.target.value })
                    }
                  >
                    <option value="">{"শাখা নির্বাচন করুন"}</option>
                    {classSections.map((secItem) => (
                      <option key={secItem.id} value={secItem.id}>
                        {secItem.name}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label={"রোল নম্বর"}>
                  <Input
                    inputMode="numeric"
                    placeholder="রোল নম্বর"
                    className="font-mono tabular-nums"
                    value={form.roll}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        roll: cleanDigits(event.target.value, 5),
                      })
                    }
                  />
                </FormField>
                {(enrolledNumericClass >= 9 || Boolean(enrollment.groupId)) && (
                  <>
                    <FormField label={"বিভাগ"}>
                      <Select
                        value={form.groupId}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            groupId: event.target.value,
                            optionalClassSubjectId: "",
                          })
                        }
                      >
                        <option value="">{"বিভাগ নির্বাচন করুন"}</option>
                        {academicGroups.map((grp) => (
                          <option key={grp.id} value={grp.id}>
                            {grp.nameBn || grp.name}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                    {optionalSubjectChoices.length > 0 && (
                      <FormField label={"৪র্থ (ঐচ্ছিক) বিষয়"}>
                        <Select
                          value={form.optionalClassSubjectId}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              optionalClassSubjectId: event.target.value,
                            })
                          }
                        >
                          <option value="">{"ঐচ্ছিক বিষয় নির্বাচন করুন"}</option>
                          {optionalSubjectChoices.map((cs) => (
                            <option key={cs.id} value={cs.id}>
                              {cs.subject?.nameBn || cs.subject?.name || cs.id}
                            </option>
                          ))}
                        </Select>
                      </FormField>
                    )}
                  </>
                )}
                <FormField label={"ভর্তি ফরম ক্রমিক নং"}>
                  <Input
                    placeholder="ফরম ক্রমিক নং (ঐচ্ছিক)"
                    value={form.formSerialNo}
                    onChange={(event) =>
                      setForm({ ...form, formSerialNo: event.target.value })
                    }
                  />
                </FormField>
                <FormField label={"মন্তব্য"}>
                  <Input
                    placeholder="মন্তব্য (ঐচ্ছিক)"
                    value={form.remarks}
                    onChange={(event) =>
                      setForm({ ...form, remarks: event.target.value })
                    }
                  />
                </FormField>
              </div>
            </section>
          )}

          {/* 3. Father, Mother & Guardian Info */}
          <section className="rounded-2xl border border-border/80 bg-surface-muted/20 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-bold text-primary border-b border-border/70 pb-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" aria-hidden="true" />
                <h3>{"৩. পিতা, মাতা ও অভিভাবকের তথ্য"}</h3>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium text-foreground">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.fatherAlive}
                    onChange={(event) =>
                      setForm({ ...form, fatherAlive: event.target.checked })
                    }
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                  <span>{"পিতা জীবিত"}</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.motherAlive}
                    onChange={(event) =>
                      setForm({ ...form, motherAlive: event.target.checked })
                    }
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                  <span>{"মাতা জীবিত"}</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FormField label={"পিতার নাম (বাংলায়)"}>
                <Input
                  placeholder="পিতার বাংলা নাম"
                  value={form.fatherNameBn}
                  onChange={(event) =>
                    setForm({ ...form, fatherNameBn: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"পিতার নাম (ইংরেজিতে)"}>
                <Input
                  placeholder="পিতার ইংরেজি নাম"
                  value={form.fatherNameEn}
                  onChange={(event) =>
                    setForm({ ...form, fatherNameEn: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"পিতার মোবাইল নম্বর"}>
                <Input
                  type="tel"
                  inputMode="numeric"
                  maxLength={11}
                  placeholder="017XXXXXXXX"
                  className="font-mono tabular-nums"
                  value={form.fatherPhone}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      fatherPhone: cleanDigits(event.target.value, 11),
                    })
                  }
                />
              </FormField>
              <FormField label={"পিতার ইমেইল (ঐচ্ছিক)"}>
                <Input
                  type="email"
                  placeholder="father@example.com"
                  value={form.fatherEmail}
                  onChange={(event) =>
                    setForm({ ...form, fatherEmail: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"পিতার এনআইডি ও পেশা"}>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    inputMode="numeric"
                    maxLength={17}
                    placeholder="এনআইডি"
                    className="font-mono tabular-nums"
                    value={form.fatherNid}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        fatherNid: cleanDigits(event.target.value, 17),
                      })
                    }
                  />
                  <Input
                    placeholder="পেশা"
                    value={form.fatherOccupation}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        fatherOccupation: event.target.value,
                      })
                    }
                  />
                </div>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-dashed border-border/70">
              <FormField label={"মাতার নাম (বাংলায়)"}>
                <Input
                  placeholder="মাতার বাংলা নাম"
                  value={form.motherNameBn}
                  onChange={(event) =>
                    setForm({ ...form, motherNameBn: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"মাতার নাম (ইংরেজিতে)"}>
                <Input
                  placeholder="মাতার ইংরেজি নাম"
                  value={form.motherNameEn}
                  onChange={(event) =>
                    setForm({ ...form, motherNameEn: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"মাতার মোবাইল নম্বর"}>
                <Input
                  type="tel"
                  inputMode="numeric"
                  maxLength={11}
                  placeholder="018XXXXXXXX"
                  className="font-mono tabular-nums"
                  value={form.motherPhone}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      motherPhone: cleanDigits(event.target.value, 11),
                    })
                  }
                />
              </FormField>
              <FormField label={"মাতার ইমেইল (ঐচ্ছিক)"}>
                <Input
                  type="email"
                  placeholder="mother@example.com"
                  value={form.motherEmail}
                  onChange={(event) =>
                    setForm({ ...form, motherEmail: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"মাতার এনআইডি ও পেশা"}>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    inputMode="numeric"
                    maxLength={17}
                    placeholder="এনআইডি"
                    className="font-mono tabular-nums"
                    value={form.motherNid}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        motherNid: cleanDigits(event.target.value, 17),
                      })
                    }
                  />
                  <Input
                    placeholder="পেশা"
                    value={form.motherOccupation}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        motherOccupation: event.target.value,
                      })
                    }
                  />
                </div>
              </FormField>
            </div>

            {/* Primary Guardian & Monthly Income */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-dashed border-border/70">
              <FormField label={"প্রধান অভিভাবক"}>
                <Select
                  value={form.primaryGuardianType}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      primaryGuardianType: event.target.value as
                        | 'FATHER'
                        | 'MOTHER'
                        | 'LEGAL_GUARDIAN',
                    })
                  }
                >
                  <option value="FATHER">{"পিতা"}</option>
                  <option value="MOTHER">{"মাতা"}</option>
                  <option value="LEGAL_GUARDIAN">{"আইনগত অভিভাবক"}</option>
                </Select>
              </FormField>
              <FormField label={"অভিভাবকের মাসিক আয় (টাকা)"}>
                <Input
                  inputMode="numeric"
                  placeholder="যেমন: 25000 (ঐচ্ছিক)"
                  className="tabular-nums"
                  value={form.guardianMonthlyIncome}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      guardianMonthlyIncome: cleanDigits(event.target.value, 9),
                    })
                  }
                />
              </FormField>
            </div>

            <div className="pt-2">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={
                    form.hasSeparateGuardian ||
                    form.primaryGuardianType === 'LEGAL_GUARDIAN'
                  }
                  disabled={form.primaryGuardianType === 'LEGAL_GUARDIAN'}
                  onChange={(event) =>
                    setForm({ ...form, hasSeparateGuardian: event.target.checked })
                  }
                  className="w-4 h-4 accent-primary rounded cursor-pointer"
                />
                <span>{"পিতা/মাতা ব্যতীত পৃথক আইনগত অভিভাবক যোগ করুন / সম্পাদনা করুন"}</span>
              </label>

              {(form.hasSeparateGuardian ||
                form.primaryGuardianType === 'LEGAL_GUARDIAN') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-3 pt-3 border-t border-dashed border-border/70">
                  <FormField label={"অভিভাবকের নাম (বাংলায়)"}>
                    <Input
                      placeholder="অভিভাবকের বাংলা নাম"
                      value={form.legalGuardianNameBn}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          legalGuardianNameBn: event.target.value,
                        })
                      }
                    />
                  </FormField>
                  <FormField label={"অভিভাবকের নাম (ইংরেজিতে)"}>
                    <Input
                      placeholder="অভিভাবকের ইংরেজি নাম"
                      value={form.legalGuardianNameEn}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          legalGuardianNameEn: event.target.value,
                        })
                      }
                    />
                  </FormField>
                  <FormField label={"শিক্ষার্থীর সাথে সম্পর্ক"}>
                    <Input
                      placeholder="যেমন: চাচা, মামা, দাদা"
                      value={form.legalGuardianRelation}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          legalGuardianRelation: event.target.value,
                        })
                      }
                    />
                  </FormField>
                  <FormField label={"অভিভাবকের মোবাইল নম্বর"}>
                    <Input
                      type="tel"
                      inputMode="numeric"
                      maxLength={11}
                      placeholder="019XXXXXXXX"
                      className="font-mono tabular-nums"
                      value={form.legalGuardianPhone}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          legalGuardianPhone: cleanDigits(event.target.value, 11),
                        })
                      }
                    />
                  </FormField>
                  <FormField label={"অভিভাবকের এনআইডি"}>
                    <Input
                      inputMode="numeric"
                      maxLength={17}
                      placeholder="এনআইডি নম্বর"
                      className="font-mono tabular-nums"
                      value={form.legalGuardianNid}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          legalGuardianNid: cleanDigits(event.target.value, 17),
                        })
                      }
                    />
                  </FormField>
                  <FormField label={"অভিভাবকের ঠিকানা"}>
                    <Input
                      placeholder="বর্তমান ঠিকানা"
                      value={form.legalGuardianAddress}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          legalGuardianAddress: event.target.value,
                        })
                      }
                    />
                  </FormField>
                </div>
              )}
            </div>
          </section>

          {/* 4. Address & Previous Academic Record */}
          <section className="rounded-2xl border border-border/80 bg-surface-muted/20 p-4 space-y-4">
            <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-primary border-b border-border/70 pb-2">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <h3>{"৪. ঠিকানা ও পূর্ববর্তী শিক্ষাপ্রতিষ্ঠানের তথ্য"}</h3>
            </div>

            {/* Permanent Address (Structured) */}
            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-foreground">
                {"স্থায়ী ঠিকানা"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <FormField label={"গ্রাম / মহল্লা / বাসা নং"}>
                  <Input
                    placeholder="গ্রাম / মহল্লা / বাসা নং"
                    value={form.permanentAddressParts.village}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        permanentAddressParts: {
                          ...form.permanentAddressParts,
                          village: event.target.value,
                        },
                      })
                    }
                  />
                </FormField>
                <FormField label={"ডাকঘর"}>
                  <Input
                    placeholder="ডাকঘরের নাম"
                    value={form.permanentAddressParts.postOffice}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        permanentAddressParts: {
                          ...form.permanentAddressParts,
                          postOffice: event.target.value,
                        },
                      })
                    }
                  />
                </FormField>
                <FormField label={"পোস্ট কোড"}>
                  <Input
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="৪ ডিজিট (ঐচ্ছিক)"
                    className="tabular-nums"
                    value={form.permanentAddressParts.postCode}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        permanentAddressParts: {
                          ...form.permanentAddressParts,
                          postCode: cleanDigits(event.target.value, 4),
                        },
                      })
                    }
                  />
                </FormField>
                <FormField label={"উপজেলা / থানা"}>
                  <Input
                    placeholder="উপজেলা / থানা"
                    value={form.permanentAddressParts.upazila}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        permanentAddressParts: {
                          ...form.permanentAddressParts,
                          upazila: event.target.value,
                        },
                      })
                    }
                  />
                </FormField>
                <FormField label={"জেলা"}>
                  <Input
                    placeholder="জেলার নাম"
                    value={form.permanentAddressParts.district}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        permanentAddressParts: {
                          ...form.permanentAddressParts,
                          district: event.target.value,
                        },
                      })
                    }
                  />
                </FormField>
              </div>
            </div>

            {/* Present Address (Structured) */}
            <div className="space-y-2.5 pt-3 border-t border-dashed border-border/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-foreground">
                  {"বর্তমান ঠিকানা"}
                </p>
                <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.sameAsPermanent}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setForm({
                        ...form,
                        sameAsPermanent: checked,
                        ...(checked
                          ? {
                              presentAddressParts: {
                                ...form.permanentAddressParts,
                              },
                            }
                          : {}),
                      });
                    }}
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                  <span>{"স্থায়ী ঠিকানার অনুরূপ"}</span>
                </label>
              </div>

              {!form.sameAsPermanent && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <FormField label={"গ্রাম / মহল্লা / বাসা নং"}>
                    <Input
                      placeholder="গ্রাম / মহল্লা / বাসা নং"
                      value={form.presentAddressParts.village}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          presentAddressParts: {
                            ...form.presentAddressParts,
                            village: event.target.value,
                          },
                        })
                      }
                    />
                  </FormField>
                  <FormField label={"ডাকঘর"}>
                    <Input
                      placeholder="ডাকঘরের নাম"
                      value={form.presentAddressParts.postOffice}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          presentAddressParts: {
                            ...form.presentAddressParts,
                            postOffice: event.target.value,
                          },
                        })
                      }
                    />
                  </FormField>
                  <FormField label={"পোস্ট কোড"}>
                    <Input
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="৪ ডিজিট (ঐচ্ছিক)"
                      className="tabular-nums"
                      value={form.presentAddressParts.postCode}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          presentAddressParts: {
                            ...form.presentAddressParts,
                            postCode: cleanDigits(event.target.value, 4),
                          },
                        })
                      }
                    />
                  </FormField>
                  <FormField label={"উপজেলা / থানা"}>
                    <Input
                      placeholder="উপজেলা / থানা"
                      value={form.presentAddressParts.upazila}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          presentAddressParts: {
                            ...form.presentAddressParts,
                            upazila: event.target.value,
                          },
                        })
                      }
                    />
                  </FormField>
                  <FormField label={"জেলা"}>
                    <Input
                      placeholder="জেলার নাম"
                      value={form.presentAddressParts.district}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          presentAddressParts: {
                            ...form.presentAddressParts,
                            district: event.target.value,
                          },
                        })
                      }
                    />
                  </FormField>
                </div>
              )}
            </div>

            {/* Previous Academic Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-dashed border-border/70">
              <FormField label={"পূর্বের শিক্ষাপ্রতিষ্ঠান"}>
                <Input
                  placeholder="পূর্ববর্তী বিদ্যালয়ের নাম"
                  value={form.previousSchoolName}
                  onChange={(event) =>
                    setForm({ ...form, previousSchoolName: event.target.value })
                  }
                />
              </FormField>
              <FormField label={"পূর্বের প্রতিষ্ঠানের ঠিকানা"}>
                <Input
                  placeholder="পূর্ববর্তী বিদ্যালয়ের ঠিকানা"
                  value={form.previousSchoolAddress}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      previousSchoolAddress: event.target.value,
                    })
                  }
                />
              </FormField>
              <FormField label={"পাসের সন ও রোল"}>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="সন (যেমন: 2025)"
                    className="tabular-nums"
                    value={form.prevExamPassingYear}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        prevExamPassingYear: cleanDigits(event.target.value, 4),
                      })
                    }
                  />
                  <Input
                    placeholder="রোল নম্বর"
                    className="tabular-nums"
                    value={form.prevExamRoll}
                    onChange={(event) =>
                      setForm({ ...form, prevExamRoll: event.target.value })
                    }
                  />
                </div>
              </FormField>
              <FormField label={"প্রাপ্ত জিপিএ ও গ্রেড"}>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    inputMode="decimal"
                    placeholder="জিপিএ (0.00 - 5.00)"
                    className="tabular-nums"
                    value={form.prevExamGpa}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        prevExamGpa: cleanDecimal(event.target.value, 4),
                      })
                    }
                  />
                  <Input
                    placeholder="গ্রেড (যেমন: A+)"
                    value={form.previousGrade}
                    onChange={(event) =>
                      setForm({ ...form, previousGrade: event.target.value })
                    }
                  />
                </div>
              </FormField>
            </div>
          </section>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              {"বাতিল"}
            </Button>
            <Button type="submit" variant="primary" disabled={isLoading}>
              {isLoading ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
            </Button>
          </div>
        </form>
      </Modal>
  );
}
