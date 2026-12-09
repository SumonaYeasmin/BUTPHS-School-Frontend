import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDefaultAdmissionValues, toAdminCreateStudentPayload } from '@/src/features/admission/mappers';
import type { AdmissionCatalogData } from '@/src/features/admission/rules';
import {
  prepareStudentImportRow,
  type StudentImportCatalog,
  type StudentImportRow,
} from '@/src/features/students/utils/student-import';
import { Gender, Religion } from '@/src/types/enums';

const catalog: AdmissionCatalogData & StudentImportCatalog = {
  academicYears: [
    {
      id: 'year-2026',
      name: '2026',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  classes: [
    {
      id: 'class-6',
      name: 'Class 6',
      nameBn: 'ষষ্ঠ শ্রেণি',
      numericValue: 6,
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  sections: [
    {
      id: 'section-a',
      classId: 'class-6',
      name: 'A',
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  academicGroups: [],
  classSubjects: [],
};

function validImportRow(): StudentImportRow {
  return {
    rowNumber: 2,
    nameEn: 'Test Student',
    nameBn: 'পরীক্ষার্থী',
    gender: Gender.FEMALE,
    dateOfBirth: '2012-01-01',
    birthCertificateNo: '20120101123456789',
    religion: Religion.ISLAM,
    bloodGroup: '',
    nationality: 'বাংলাদেশি',
    studentPhone: '',
    photo: '',
    boardRegistrationNo: '',
    boardRoll: '',
    boardRegistrationSession: '',
    rfidCardNo: '',
    admissionDate: '',
    className: 'Class 6',
    sectionName: 'A',
    groupName: '',
    optionalSubjectName: '',
    optionalClassSubjectId: '',
    roll: '12',
    admissionType: 'NEW',
    formSerialNo: '',
    admissionFeePaid: '',
    receiptNo: '',
    sameAsPermanent: 'TRUE',
    permanentVillage: 'তালতলা',
    permanentPostOffice: 'নড়িয়া',
    permanentPostCode: '8020',
    permanentUpazila: 'নড়িয়া',
    permanentDistrict: 'শরীয়তপুর',
    presentVillage: '',
    presentPostOffice: '',
    presentPostCode: '',
    presentUpazila: '',
    presentDistrict: '',
    presentAddress: '',
    permanentAddress: '',
    fatherNameEn: 'Test Father',
    fatherNameBn: 'পরীক্ষকের পিতা',
    fatherPhone: '01712345678',
    fatherNid: '12345678901234567',
    fatherOccupation: 'চাকরি',
    fatherAlive: 'TRUE',
    motherNameEn: 'Test Mother',
    motherNameBn: 'পরীক্ষকের মাতা',
    motherPhone: '01812345678',
    motherNid: '12345678901234567',
    motherOccupation: 'গৃহিণী',
    motherAlive: 'TRUE',
    primaryGuardianType: 'FATHER',
    guardianMonthlyIncome: '',
    hasSeparateGuardian: 'FALSE',
    legalGuardianNameEn: '',
    legalGuardianNameBn: '',
    legalGuardianPhone: '',
    legalGuardianNid: '',
    legalGuardianRelation: '',
    legalGuardianAddress: '',
    previousSchoolName: 'প্রাথমিক বিদ্যালয়',
    previousSchoolEiin: '',
    previousSchoolAddress: '',
    previousClass: '',
    previousGrade: '',
    prevExamPassingYear: '',
    prevExamRoll: '',
    prevExamGpa: '',
    previousGpa: '',
    parentName: '',
    parentPhone: '',
    parentRelation: '',
    transferCertificateNo: '',
    transferCertificateDate: '',
    remarks: '',
  };
}

test('bulk row maps to the same canonical payload as admin manual entry', () => {
  const values = buildDefaultAdmissionValues(catalog, 'admin');
  values.targetClassId = 'class-6';
  values.admissionType = 'NEW';
  values.academicYearId = 'year-2026';
  values.sectionId = 'section-a';
  values.roll = '12';
  values.studentNameEn = 'Test Student';
  values.studentNameBn = 'পরীক্ষার্থী';
  values.gender = Gender.FEMALE;
  values.dateOfBirth = '2012-01-01';
  values.birthCertificateNo = '20120101123456789';
  values.religion = Religion.ISLAM;
  values.nationality = 'বাংলাদেশি';
  values.fatherNameEn = 'Test Father';
  values.fatherNameBn = 'পরীক্ষকের পিতা';
  values.fatherPhone = '01712345678';
  values.fatherNid = '12345678901234567';
  values.fatherOccupation = 'চাকরি';
  values.motherNameEn = 'Test Mother';
  values.motherNameBn = 'পরীক্ষকের মাতা';
  values.motherPhone = '01812345678';
  values.motherNid = '12345678901234567';
  values.motherOccupation = 'গৃহিণী';
  values.primaryGuardianType = 'FATHER';
  values.previousSchoolName = 'প্রাথমিক বিদ্যালয়';
  values.permanentAddressParts = {
    village: 'তালতলা',
    postOffice: 'নড়িয়া',
    postCode: '8020',
    upazila: 'নড়িয়া',
    district: 'শরীয়তপুর',
  };
  values.sameAsPermanent = true;

  const manualPayload = toAdminCreateStudentPayload(values, catalog);
  const prepared = prepareStudentImportRow(validImportRow(), catalog, 'year-2026');

  assert.deepEqual(prepared.issues, []);
  assert.deepEqual(prepared.payload, manualPayload);
});

test('bulk row rejects invalid address booleans instead of silently defaulting', () => {
  const row = validImportRow();
  row.sameAsPermanent = 'sometimes';

  const prepared = prepareStudentImportRow(row, catalog, 'year-2026');

  assert.ok(prepared.issues.some((issue) => issue.includes('sameAsPermanent')));
  assert.equal(prepared.payload, undefined);
});

test('legacy generic parent fields produce a clear parity validation error', () => {
  const row = validImportRow();
  row.fatherNameBn = '';
  row.fatherNameEn = '';
  row.motherNameBn = '';
  row.motherNameEn = '';
  row.parentName = 'Legacy Guardian';
  row.parentPhone = '01712345678';

  const prepared = prepareStudentImportRow(row, catalog, 'year-2026');

  assert.ok(prepared.issues.some((issue) => issue.includes('parentName/parentPhone')));
});

test('optional subject names resolve within the selected class, group, and year', () => {
  const class9 = {
    ...catalog.classes[0],
    id: 'class-9',
    name: 'Class 9',
    nameBn: 'নবম শ্রেণি',
    numericValue: 9,
  };
  const group = {
    id: 'group-science',
    name: 'Science',
    nameBn: 'বিজ্ঞান',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const catalogWithOptionalSubject: AdmissionCatalogData & StudentImportCatalog = {
    ...catalog,
    classes: [...catalog.classes, class9],
    sections: [
      ...catalog.sections,
      {
        id: 'section-9-a',
        classId: class9.id,
        name: 'A',
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    academicGroups: [group],
    classSubjects: [
      {
        id: 'class-subject-biology',
        academicYearId: 'year-2026',
        classId: class9.id,
        subjectId: 'subject-biology',
        groupId: group.id,
        isOptional: true,
        displayOrder: 1,
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        subject: {
          id: 'subject-biology',
          name: 'Biology',
          nameBn: 'জীববিজ্ঞান',
          officialCode: 'BIO',
          displayOrder: 1,
        },
      },
    ],
  };
  const row = validImportRow();
  row.className = 'Class 9';
  row.groupName = 'Science';
  row.optionalSubjectName = 'জীববিজ্ঞান';

  const prepared = prepareStudentImportRow(row, catalogWithOptionalSubject, 'year-2026');

  assert.deepEqual(prepared.issues, []);
  assert.equal(prepared.payload?.optionalClassSubjectId, 'class-subject-biology');
});
