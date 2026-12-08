import { Gender, Religion } from '@/src/types/enums';
import type { AcademicGroup, AcademicYear, ClassSubject, SchoolClass, Section } from '@/src/types/entities';
import {
  buildUnifiedAdmissionSchema,
  type UnifiedAdmissionFormValues,
} from '@/src/features/admission/schema';
import {
  getClassAdmissionRules,
  getOptionalSubjectsForClassGroup,
  type AdmissionCatalogData,
} from '@/src/features/admission/rules';
import { toAdminCreateStudentPayload } from '@/src/features/admission/mappers';
import { parseAddressToStructured } from '@/src/features/admission/rules';

export interface StudentImportRow {
  rowNumber: number;
  studentId: string;
  nameEn: string;
  nameBn: string;
  gender: string;
  dateOfBirth: string;
  birthCertificateNo: string;
  religion: string;
  bloodGroup: string;
  nationality: string;
  studentPhone: string;
  photo: string;
  boardRegistrationNo: string;
  boardRegistrationSession: string;
  rfidCardNo: string;
  admissionDate: string;
  className: string;
  sectionName: string;
  groupName: string;
  optionalSubjectName: string;
  optionalClassSubjectId: string;
  roll: string;
  admissionType: string;
  formSerialNo: string;
  admissionFeePaid: string;
  receiptNo: string;
  sameAsPermanent: string;
  permanentVillage: string;
  permanentPostOffice: string;
  permanentPostCode: string;
  permanentUpazila: string;
  permanentDistrict: string;
  presentVillage: string;
  presentPostOffice: string;
  presentPostCode: string;
  presentUpazila: string;
  presentDistrict: string;
  presentAddress: string;
  permanentAddress: string;
  fatherNameEn: string;
  fatherNameBn: string;
  fatherPhone: string;
  fatherNid: string;
  fatherOccupation: string;
  fatherAlive: string;
  motherNameEn: string;
  motherNameBn: string;
  motherPhone: string;
  motherNid: string;
  motherOccupation: string;
  motherAlive: string;
  primaryGuardianType: string;
  guardianMonthlyIncome: string;
  hasSeparateGuardian: string;
  legalGuardianNameEn: string;
  legalGuardianNameBn: string;
  legalGuardianPhone: string;
  legalGuardianNid: string;
  legalGuardianRelation: string;
  legalGuardianAddress: string;
  previousSchoolName: string;
  previousSchoolEiin: string;
  previousSchoolAddress: string;
  previousClass: string;
  previousGrade: string;
  prevExamPassingYear: string;
  prevExamRoll: string;
  prevExamGpa: string;
  previousGpa: string;
  parentName: string;
  parentPhone: string;
  parentRelation: string;
  transferCertificateNo: string;
  transferCertificateDate: string;
  remarks: string;
}

export interface StudentImportCatalog {
  academicYears: AcademicYear[];
  classes: SchoolClass[];
  sections: Section[];
  academicGroups: AcademicGroup[];
  classSubjects: ClassSubject[];
}

export interface PreparedStudentImportRow {
  issues: string[];
  payload?: Record<string, unknown>;
  className?: string;
  sectionName?: string;
}

export const STUDENT_IMPORT_HEADERS: Array<keyof Omit<StudentImportRow, 'rowNumber' | 'previousGpa'>> = [
  'studentId',
  'nameEn',
  'nameBn',
  'gender',
  'dateOfBirth',
  'birthCertificateNo',
  'religion',
  'bloodGroup',
  'nationality',
  'studentPhone',
  'photo',
  'boardRegistrationNo',
  'boardRegistrationSession',
  'rfidCardNo',
  'admissionDate',
  'className',
  'sectionName',
  'groupName',
  'optionalSubjectName',
  'optionalClassSubjectId',
  'roll',
  'admissionType',
  'formSerialNo',
  'admissionFeePaid',
  'receiptNo',
  'sameAsPermanent',
  'permanentVillage',
  'permanentPostOffice',
  'permanentPostCode',
  'permanentUpazila',
  'permanentDistrict',
  'presentVillage',
  'presentPostOffice',
  'presentPostCode',
  'presentUpazila',
  'presentDistrict',
  'fatherAlive',
  'fatherNameBn',
  'fatherNameEn',
  'fatherOccupation',
  'fatherNid',
  'fatherPhone',
  'motherAlive',
  'motherNameBn',
  'motherNameEn',
  'motherOccupation',
  'motherNid',
  'motherPhone',
  'primaryGuardianType',
  'guardianMonthlyIncome',
  'hasSeparateGuardian',
  'legalGuardianNameBn',
  'legalGuardianNameEn',
  'legalGuardianRelation',
  'legalGuardianNid',
  'legalGuardianPhone',
  'legalGuardianAddress',
  'previousSchoolName',
  'previousSchoolEiin',
  'previousSchoolAddress',
  'previousClass',
  'previousGrade',
  'prevExamPassingYear',
  'prevExamRoll',
  'prevExamGpa',
  'transferCertificateNo',
  'transferCertificateDate',
  'remarks',
];

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

function normalizeDigits(value: string): string {
  return value.replace(/[০-৯]/g, (digit) => String(BN_DIGITS.indexOf(digit)));
}

function normalizeText(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function parseGender(value: string): Gender | undefined {
  const normalized = normalizeText(value);
  if (['male', 'm', 'ছাত্র', 'ছেলে', 'পুরুষ'].includes(normalized)) return Gender.MALE;
  if (['female', 'f', 'ছাত্রী', 'মেয়ে', 'মেয়ে', 'নারী'].includes(normalized)) return Gender.FEMALE;
  if (['other', 'অন্যান্য'].includes(normalized)) return Gender.OTHER;
  return undefined;
}

function parseReligion(value: string): Religion | undefined {
  const normalized = normalizeText(value);
  if (['islam', 'ইসলাম'].includes(normalized)) return Religion.ISLAM;
  if (['hinduism', 'hindu', 'হিন্দু'].includes(normalized)) return Religion.HINDUISM;
  if (['buddhism', 'buddhist', 'বৌদ্ধ'].includes(normalized)) return Religion.BUDDHISM;
  if (['christianity', 'christian', 'খ্রিস্টান'].includes(normalized)) return Religion.CHRISTIANITY;
  if (['other', 'অন্যান্য'].includes(normalized)) return Religion.OTHER;
  return undefined;
}

function parseBloodGroup(value: string): string | undefined {
  const normalized = value.trim().toUpperCase().replace(/\s+/g, '');
  const aliases: Record<string, string> = {
    'A+': 'A_POSITIVE',
    A_POSITIVE: 'A_POSITIVE',
    'A-': 'A_NEGATIVE',
    A_NEGATIVE: 'A_NEGATIVE',
    'B+': 'B_POSITIVE',
    B_POSITIVE: 'B_POSITIVE',
    'B-': 'B_NEGATIVE',
    B_NEGATIVE: 'B_NEGATIVE',
    'O+': 'O_POSITIVE',
    O_POSITIVE: 'O_POSITIVE',
    'O-': 'O_NEGATIVE',
    O_NEGATIVE: 'O_NEGATIVE',
    'AB+': 'AB_POSITIVE',
    AB_POSITIVE: 'AB_POSITIVE',
    'AB-': 'AB_NEGATIVE',
    AB_NEGATIVE: 'AB_NEGATIVE',
  };
  return aliases[normalized];
}

function parseBoolean(value: string): boolean | undefined {
  const normalized = normalizeText(value);
  if (['true', '1', 'yes', 'y', 'হ্যাঁ', 'জীবিত'].includes(normalized)) return true;
  if (['false', '0', 'no', 'n', 'না', 'মৃত'].includes(normalized)) return false;
  return undefined;
}

function hasAddressParts(
  row: StudentImportRow,
  prefix: 'permanent' | 'present'
): boolean {
  return [
    row[`${prefix}Village`],
    row[`${prefix}PostOffice`],
    row[`${prefix}PostCode`],
    row[`${prefix}Upazila`],
    row[`${prefix}District`],
  ].some((part) => part.trim() !== '');
}

function getAddressParts(
  row: StudentImportRow,
  prefix: 'permanent' | 'present'
): UnifiedAdmissionFormValues['permanentAddressParts'] {
  if (hasAddressParts(row, prefix)) {
    return {
      village: row[`${prefix}Village`].trim(),
      postOffice: row[`${prefix}PostOffice`].trim(),
      postCode: normalizeDigits(row[`${prefix}PostCode`].trim()),
      upazila: row[`${prefix}Upazila`].trim(),
      district: row[`${prefix}District`].trim(),
    };
  }
  const parsed = parseAddressToStructured(
    prefix === 'permanent' ? row.permanentAddress : row.presentAddress
  );
  return { ...parsed, postCode: parsed.postCode ?? '' };
}

function parseAdmissionType(value: string): UnifiedAdmissionFormValues['admissionType'] | undefined {
  const normalized = value.trim().toUpperCase();
  if (normalized === 'NEW' || normalized === 'TRANSFER' || normalized === 'READMISSION') {
    return normalized;
  }
  return undefined;
}

function parseGuardianType(
  value: string
): UnifiedAdmissionFormValues['primaryGuardianType'] | undefined {
  const normalized = value.trim().toUpperCase();
  if (normalized === 'FATHER' || normalized === 'MOTHER' || normalized === 'LEGAL_GUARDIAN') {
    return normalized;
  }
  return undefined;
}

function isValidDate(value: string): boolean {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function resolveByName<T extends { name: string; nameBn?: string | null }>(
  value: string,
  records: T[]
): T | undefined {
  const normalized = normalizeText(value);
  if (!normalized) return undefined;
  return records.find(
    (record) =>
      normalizeText(record.name) === normalized ||
      normalizeText(record.nameBn ?? '') === normalized
  );
}

function getOptionalSubjectId(
  row: StudentImportRow,
  catalog: AdmissionCatalogData,
  classId: string,
  groupId: string | undefined,
  academicYearId: string,
  issues: string[]
): string {
  const availableSubjects = getOptionalSubjectsForClassGroup(
    catalog,
    classId,
    groupId,
    academicYearId
  );

  if (row.optionalClassSubjectId.trim()) {
    const found = availableSubjects.find(
      (subject) => subject.classSubjectId === row.optionalClassSubjectId.trim()
    );
    if (!found) issues.push('ঐচ্ছিক বিষয়ের ID নির্বাচিত শ্রেণিতে পাওয়া যায়নি');
    return found?.classSubjectId ?? '';
  }

  if (!row.optionalSubjectName.trim()) return '';

  const normalizedName = normalizeText(row.optionalSubjectName);
  const matches = availableSubjects.filter(
    (subject) =>
      normalizeText(subject.nameBn) === normalizedName ||
      normalizeText(subject.nameEn) === normalizedName ||
      normalizeText(subject.officialCode ?? '') === normalizedName
  );
  if (matches.length !== 1) {
    issues.push(
      matches.length === 0
        ? `ঐচ্ছিক বিষয় '${row.optionalSubjectName}' এই শ্রেণি/বিভাগে পাওয়া যায়নি`
        : `ঐচ্ছিক বিষয় '${row.optionalSubjectName}' একাধিকবার পাওয়া গেছে; subject ID দিন`
    );
  }
  return matches[0]?.classSubjectId ?? '';
}

function mapValidationIssues(
  errors: Array<{ path: PropertyKey[]; message: string }>
): string[] {
  return errors.map((error) => `${error.path.join('.') || 'তথ্য'}: ${error.message}`);
}

export function prepareStudentImportRow(
  row: StudentImportRow,
  catalog: StudentImportCatalog,
  academicYearId: string
): PreparedStudentImportRow {
  const issues: string[] = [];
  if (
    (row.parentName.trim() || row.parentPhone.trim() || row.parentRelation.trim()) &&
    !row.fatherNameEn.trim() &&
    !row.fatherNameBn.trim() &&
    !row.motherNameEn.trim() &&
    !row.motherNameBn.trim() &&
    !row.legalGuardianNameEn.trim() &&
    !row.legalGuardianNameBn.trim()
  ) {
    issues.push(
      'পুরোনো parentName/parentPhone কলাম ম্যানুয়াল ফর্মের পিতা-মাতার তথ্যের বিকল্প নয়; অভিভাবকের সঠিক বিভাগগুলো পূরণ করুন'
    );
  }
  const schoolClass = resolveByName(row.className, catalog.classes);
  const section = schoolClass
    ? catalog.sections.find(
        (item) =>
          item.classId === schoolClass.id &&
          normalizeText(item.name) === normalizeText(row.sectionName) &&
          item.isActive
      )
    : undefined;
  const group = resolveByName(row.groupName, catalog.academicGroups);

  if (!schoolClass) issues.push(`শ্রেণি '${row.className || '—'}' ডাটাবেজে নেই`);
  if (schoolClass && !section) issues.push(`শাখা '${row.sectionName || '—'}' পাওয়া যায়নি`);
  if (row.groupName.trim() && !group) issues.push(`বিভাগ '${row.groupName}' ডাটাবেজে নেই`);

  const classRules = getClassAdmissionRules(schoolClass?.numericValue ?? 6);
  const admissionType = parseAdmissionType(row.admissionType) ?? classRules.defaultAdmissionType;
  if (row.admissionType.trim() && !parseAdmissionType(row.admissionType)) {
    issues.push(`ভর্তির ধরন '${row.admissionType}' সঠিক নয়`);
  }

  const gender = parseGender(row.gender);
  const religion = parseReligion(row.religion);
  const bloodGroup = parseBloodGroup(row.bloodGroup);
  if (!gender) issues.push('লিঙ্গ (MALE/FEMALE/OTHER) সঠিকভাবে দিন');
  if (!religion) issues.push('ধর্ম সঠিকভাবে দিন');
  if (row.bloodGroup.trim() && !bloodGroup) issues.push('রক্তের গ্রুপ সঠিকভাবে দিন');

  const fatherAlive = parseBoolean(row.fatherAlive);
  const motherAlive = parseBoolean(row.motherAlive);
  const explicitSameAsPermanent = parseBoolean(row.sameAsPermanent);
  const explicitSeparateGuardian = parseBoolean(row.hasSeparateGuardian);
  if (row.fatherAlive.trim() && fatherAlive === undefined) {
    issues.push('fatherAlive ঘরে true অথবা false দিন');
  }
  if (row.motherAlive.trim() && motherAlive === undefined) {
    issues.push('motherAlive ঘরে true অথবা false দিন');
  }
  if (row.sameAsPermanent.trim() && explicitSameAsPermanent === undefined) {
    issues.push('sameAsPermanent ঘরে true অথবা false দিন');
  }
  if (row.hasSeparateGuardian.trim() && explicitSeparateGuardian === undefined) {
    issues.push('hasSeparateGuardian ঘরে true অথবা false দিন');
  }
  const resolvedFatherAlive = fatherAlive ?? true;
  const resolvedMotherAlive = motherAlive ?? true;

  const primaryGuardianType =
    parseGuardianType(row.primaryGuardianType) ??
    (resolvedFatherAlive
      ? 'FATHER'
      : resolvedMotherAlive
        ? 'MOTHER'
        : 'LEGAL_GUARDIAN');
  if (row.primaryGuardianType.trim() && !parseGuardianType(row.primaryGuardianType)) {
    issues.push('primaryGuardianType ঘরে FATHER, MOTHER অথবা LEGAL_GUARDIAN দিন');
  }

  const permanentAddressParts = getAddressParts(row, 'permanent');
  const presentAddressParts = getAddressParts(row, 'present');
  const sameAsPermanent =
    explicitSameAsPermanent ??
    (row.presentAddress.trim()
      ? row.presentAddress.trim() === row.permanentAddress.trim()
      : !hasAddressParts(row, 'present') ||
        JSON.stringify(presentAddressParts) === JSON.stringify(permanentAddressParts));

  const optionalClassSubjectId =
    classRules.requiresOptionalSubject && schoolClass
      ? getOptionalSubjectId(
          row,
          catalog,
          schoolClass.id,
          group?.id,
          academicYearId,
          issues
        )
      : '';
  const roll = normalizeDigits(row.roll.trim());
  const prevExamGpa = normalizeDigits((row.prevExamGpa || row.previousGpa).trim());
  const guardianMonthlyIncome = normalizeDigits(row.guardianMonthlyIncome.trim());
  const admissionFeePaid = normalizeDigits(row.admissionFeePaid.trim());
  const prevExamPassingYear = normalizeDigits(row.prevExamPassingYear.trim());

  if (guardianMonthlyIncome && (!/^\d+(\.\d{1,2})?$/.test(guardianMonthlyIncome) || Number(guardianMonthlyIncome) < 0)) {
    issues.push('guardianMonthlyIncome-এ সঠিক ধনাত্মক সংখ্যা দিন');
  }
  if (admissionFeePaid && (!/^\d+(\.\d{1,2})?$/.test(admissionFeePaid) || Number(admissionFeePaid) < 0)) {
    issues.push('admissionFeePaid-এ সঠিক ধনাত্মক সংখ্যা দিন');
  }
  if (!isValidDate(row.admissionDate) || !isValidDate(row.transferCertificateDate)) {
    issues.push('admissionDate এবং transferCertificateDate YYYY-MM-DD ফরম্যাটে দিন');
  }

  const values: UnifiedAdmissionFormValues = {
    targetClassId: schoolClass?.id ?? '',
    admissionType,
    preferredSection: '',
    targetGroupId: group?.id ?? '',
    optionalClassSubjectId,
    previousSchoolName: row.previousSchoolName.trim(),
    previousSchoolEiin: normalizeDigits(row.previousSchoolEiin.trim()),
    previousSchoolAddress: row.previousSchoolAddress.trim(),
    previousClass: row.previousClass.trim() || classRules.defaultPreviousClassBn,
    previousGrade: row.previousGrade.trim(),
    prevExamPassingYear,
    prevExamRoll: normalizeDigits(row.prevExamRoll.trim()),
    prevExamGpa,
    transferCertificateNo: row.transferCertificateNo.trim(),
    transferCertificateDate: row.transferCertificateDate.trim(),
    boardRegistrationNo: normalizeDigits(row.boardRegistrationNo.trim()),
    boardRegistrationSession: row.boardRegistrationSession.trim(),
    photoPreview: row.photo.trim() || null,
    studentNameBn: row.nameBn.trim(),
    studentNameEn: row.nameEn.trim(),
    dateOfBirth: row.dateOfBirth.trim(),
    birthCertificateNo: normalizeDigits(row.birthCertificateNo.trim()),
    gender: gender ?? Gender.MALE,
    religion: religion ?? Religion.ISLAM,
    bloodGroup: bloodGroup ?? '',
    nationality: row.nationality.trim() || 'বাংলাদেশি',
    studentPhone: normalizeDigits(row.studentPhone.trim()),
    fatherAlive: resolvedFatherAlive,
    fatherNameBn: row.fatherNameBn.trim(),
    fatherNameEn: row.fatherNameEn.trim(),
    fatherOccupation: row.fatherOccupation.trim(),
    fatherNid: normalizeDigits(row.fatherNid.trim()),
    fatherPhone: normalizeDigits(row.fatherPhone.trim()),
    motherAlive: resolvedMotherAlive,
    motherNameBn: row.motherNameBn.trim(),
    motherNameEn: row.motherNameEn.trim(),
    motherOccupation: row.motherOccupation.trim(),
    motherNid: normalizeDigits(row.motherNid.trim()),
    motherPhone: normalizeDigits(row.motherPhone.trim()),
    primaryGuardianType,
    guardianMonthlyIncome,
    hasSeparateGuardian:
      explicitSeparateGuardian ??
      Boolean(row.legalGuardianNameBn.trim() || row.legalGuardianNameEn.trim()),
    legalGuardianNameBn: row.legalGuardianNameBn.trim(),
    legalGuardianNameEn: row.legalGuardianNameEn.trim(),
    legalGuardianRelation: row.legalGuardianRelation.trim(),
    legalGuardianNid: normalizeDigits(row.legalGuardianNid.trim()),
    legalGuardianPhone: normalizeDigits(row.legalGuardianPhone.trim()),
    legalGuardianAddress: row.legalGuardianAddress.trim(),
    permanentAddressParts,
    sameAsPermanent,
    presentAddressParts,
    attachments: {},
    declarationAccepted: false,
    academicYearId,
    sectionId: section?.id ?? '',
    roll,
    formSerialNo: row.formSerialNo.trim(),
    admissionFeePaid,
    receiptNo: row.receiptNo.trim(),
    verifiedDocuments: {},
    remarks: row.remarks.trim(),
  };

  const validation = buildUnifiedAdmissionSchema('admin', catalog.classes).safeParse(values);
  if (!validation.success) issues.push(...mapValidationIssues(validation.error.issues));
  if (issues.length > 0 || !validation.success || !schoolClass || !section) {
    return {
      issues: [...new Set(issues)],
      className: schoolClass?.nameBn || schoolClass?.name,
      sectionName: section?.name,
    };
  }

  const payload = toAdminCreateStudentPayload(validation.data, catalog);
  return {
    issues: [],
    className: schoolClass.nameBn || schoolClass.name,
    sectionName: section.name,
    payload: {
      ...payload,
      ...(row.studentId.trim() ? { studentId: row.studentId.trim() } : {}),
      ...(row.rfidCardNo.trim() ? { rfidCardNo: row.rfidCardNo.trim() } : {}),
      ...(row.admissionDate.trim() ? { admissionDate: row.admissionDate.trim() } : {}),
    },
  };
}
