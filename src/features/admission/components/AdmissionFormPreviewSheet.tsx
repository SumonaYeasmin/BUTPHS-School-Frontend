'use client';

import React from 'react';
import type { AdmissionFormPrintData } from '@/src/lib/utils/cn';
import type { AcademicGroup, ClassSubject, SchoolClass } from '@/src/types/entities';
import {
  type AdmissionCatalogData,
  getClassAdmissionRules,
  getOptionalSubjectsForClassGroup,
} from '../rules';
import type { UnifiedAdmissionFormValues } from '../schema';
import { PrintableBlankAdmissionForm } from './PrintableBlankAdmissionForm';

export interface SubmittedSheetMeta {
  applicationNumber: string;
  submittedAt: string;
  admissionTestRoll?: string;
  admissionTestDate?: string;
}

interface AdmissionFormPreviewSheetProps {
  values: UnifiedAdmissionFormValues;
  db: AdmissionCatalogData;
  mode: 'public' | 'admin';
  onJumpToStep?: (step: 1 | 2 | 3) => void;
  onEditForm?: () => void;
  submittedMeta?: SubmittedSheetMeta;
}

const FALLBACK_CLASSES: Array<Pick<SchoolClass, 'id' | 'name' | 'nameBn' | 'numericValue'>> = [
  { id: 'fallback-6', name: 'Class 6', nameBn: '৬ষ্ঠ শ্রেণি', numericValue: 6 },
  { id: 'fallback-7', name: 'Class 7', nameBn: '৭ম শ্রেণি', numericValue: 7 },
  { id: 'fallback-8', name: 'Class 8', nameBn: '৮ম শ্রেণি', numericValue: 8 },
  { id: 'fallback-9', name: 'Class 9', nameBn: '৯ম শ্রেণি', numericValue: 9 },
  { id: 'fallback-10', name: 'Class 10', nameBn: '১০ম শ্রেণি', numericValue: 10 },
];

/**
 * Builds a compact, serializable print payload for the standalone /print-certificate route
 * (used as automatic sandbox fallback when window.print() is blocked inside an iframe).
 */
export function buildAdmissionFormPrintData(
  values: UnifiedAdmissionFormValues,
  db: AdmissionCatalogData,
  mode: 'public' | 'admin',
  submittedMeta: SubmittedSheetMeta
): AdmissionFormPrintData {
  const selectedClass = db.classes.find((c) => c.id === values.targetClassId);
  const numericClass = selectedClass?.numericValue ?? 6;
  const rules = getClassAdmissionRules(numericClass);
  const group = db.academicGroups.find((g) => g.id === values.targetGroupId);
  const optionalChoices = rules.requiresOptionalSubject
    ? getOptionalSubjectsForClassGroup(db, values.targetClassId, values.targetGroupId)
    : [];
  const chosenOptional = optionalChoices.find(
    (o) => o.classSubjectId === values.optionalClassSubjectId
  );
  const sessionLabel =
    mode === 'admin'
      ? db.academicYears.find((y) => y.id === values.academicYearId)?.name || '২০২৬'
      : db.admissionContent?.academicSession || '২০২৭';

  return {
    school: db.schoolProfile ?? ({
      id: 'default',
      name: 'Bijhari Upashi Tara Prasanna High School',
      nameBn: 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়',
      nameEn: 'Bijhari Upashi Tara Prasanna High School',
      eiin: '113585',
      address: 'ডাকঘর: উপসী, উপজেলা: নড়িয়া, জেলা: শরীয়তপুর',
      createdAt: '',
      updatedAt: '',
    } as NonNullable<AdmissionCatalogData['schoolProfile']>),
    values,
    targetClassNameBn: selectedClass?.nameBn ?? '৬ষ্ঠ শ্রেণি',
    targetClassNameEn: selectedClass?.name ?? 'Class 6',
    numericClass,
    groupNameBn: group?.nameBn ?? null,
    groupNameEn: group?.name ?? null,
    optionalSubjectLabel: chosenOptional
      ? `${chosenOptional.nameBn}${chosenOptional.officialCode ? ` (${chosenOptional.officialCode})` : ''}`
      : null,
    sessionLabel,
    declarationText: db.admissionContent?.declarationText ?? null,
    submittedMeta,
  };
}

/**
 * Pure, print-locked A4 Official Admission Form Document.
 * Shares the exact same 13-point A4 institutional layout & Admit Card as /others/admission-form
 * so blank printable forms and online admission previews/PDFs are 100% identical.
 */
export function PrintableAdmissionFormDocument({
  data,
  onJumpToStep,
  onEditForm,
  isPreviewOnly = false,
  catalogClasses,
  academicGroups,
  optionalSubjects,
  schoolCode = '6102',
  districtCode = '30',
  thanaCode = '241',
  admissionTestDate,
}: {
  data: AdmissionFormPrintData;
  onJumpToStep?: (step: 1 | 2 | 3) => void;
  onEditForm?: () => void;
  isPreviewOnly?: boolean;
  catalogClasses?: Array<Pick<SchoolClass, 'id' | 'name' | 'nameBn' | 'numericValue'>>;
  academicGroups?: Array<Pick<AcademicGroup, 'id' | 'name' | 'nameBn'>>;
  optionalSubjects?: Array<Pick<ClassSubject, 'id' | 'classId' | 'subject'>>;
  schoolCode?: string;
  districtCode?: string;
  thanaCode?: string;
  admissionTestDate?: string | null;
}) {
  const allClasses =
    catalogClasses && catalogClasses.length > 0
      ? [...catalogClasses].sort((a, b) => a.numericValue - b.numericValue)
      : FALLBACK_CLASSES;

  const selectedClass =
    allClasses.find((c) => c.numericValue === data.numericClass) ?? {
      id: data.values.targetClassId || `class-${data.numericClass}`,
      name: data.targetClassNameEn,
      nameBn: data.targetClassNameBn,
      numericValue: data.numericClass,
    };

  const isButphs = !data.school.eiin || data.school.eiin === '113585';
  const schoolNameBn = isButphs
    ? data.school.name || 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়'
    : data.school.name;
  const schoolNameEn = isButphs
    ? data.school.nameEn || 'BIJHARI UPASHI T.P. HIGH SCHOOL'
    : data.school.nameEn || data.school.name;
  const schoolAddress =
    data.school.address || 'ডাকঘর: উপসী, উপজেলা: নড়িয়া, জেলা: শরীয়তপুর';

  return (
    <PrintableBlankAdmissionForm
      selectedClass={selectedClass}
      allClasses={allClasses}
      academicGroups={academicGroups ?? []}
      optionalSubjects={optionalSubjects ?? []}
      schoolNameBn={schoolNameBn}
      schoolNameEn={schoolNameEn}
      schoolAddress={schoolAddress}
      eiin={data.school.eiin || '113585'}
      schoolCode={schoolCode}
      districtCode={districtCode}
      thanaCode={thanaCode}
      academicSession={data.sessionLabel}
      admissionTestDate={data.submittedMeta.admissionTestDate ?? admissionTestDate}
      declarationText={data.declarationText}
      filledData={data}
      isPreviewOnly={isPreviewOnly}
      onJumpToStep={onJumpToStep}
      onEditForm={onEditForm}
    />
  );
}

/**
 * Full Official Institutional Admission Application Form Sheet.
 * Used identically in Step 4 Preview, Post-Submission Confirmation (Print & A4 PDF Download),
 * Application Status Lookup, and Standalone Print Route — guaranteeing 100% visual & data fidelity.
 */
export function AdmissionFormPreviewSheet({
  values,
  db,
  mode,
  onJumpToStep,
  onEditForm,
  submittedMeta,
}: AdmissionFormPreviewSheetProps) {
  const data = buildAdmissionFormPrintData(
    values,
    db,
    mode,
    submittedMeta ?? {
      applicationNumber: 'PREVIEW',
      submittedAt: new Date().toISOString(),
    }
  );

  return (
    <PrintableAdmissionFormDocument
      data={data}
      onJumpToStep={onJumpToStep}
      onEditForm={onEditForm}
      isPreviewOnly={!submittedMeta}
      catalogClasses={db.classes}
      academicGroups={db.academicGroups}
      optionalSubjects={db.classSubjects}
      schoolCode={db.admissionContent?.schoolCode || '6102'}
      districtCode={db.admissionContent?.districtCode || '30'}
      thanaCode={db.admissionContent?.thanaCode || '241'}
      admissionTestDate={db.admissionContent?.admissionTestDate}
    />
  );
}
