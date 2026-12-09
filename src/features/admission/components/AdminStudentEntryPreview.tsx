'use client';

import React from 'react';
import { formatDateLong } from '@/src/lib/formatters';
import { getEnumMeta } from '@/src/lib/constants/enums';
import type { AdmissionCatalogData } from '../rules';
import {
  ADMISSION_TYPE_META,
  getClassAdmissionRules,
  getOptionalSubjectsForClassGroup,
  getRequiredDocumentChecklist,
} from '../rules';
import type { UnifiedAdmissionFormValues } from '../schema';

interface AdminStudentEntryPreviewProps {
  values: UnifiedAdmissionFormValues;
  db: AdmissionCatalogData;
  showDocumentChecklist?: boolean;
}

interface PreviewFieldValue {
  label: string;
  value?: string | number | null;
}

function PreviewField({ label, value }: PreviewFieldValue) {
  const displayValue =
    value === undefined || value === null || String(value).trim() === ''
      ? '—'
      : String(value);

  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-foreground">
        {displayValue}
      </dd>
    </div>
  );
}

function PreviewSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border/80 bg-surface p-4 sm:p-5">
      <h3 className="mb-4 border-b border-border/70 pb-3 text-base font-bold text-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

function PreviewGrid({ fields }: { fields: PreviewFieldValue[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
      {fields.map((field) => (
        <PreviewField key={field.label} {...field} />
      ))}
    </dl>
  );
}

function AddressFields({
  address,
}: {
  address: UnifiedAdmissionFormValues['permanentAddressParts'];
}) {
  return (
    <PreviewGrid
      fields={[
        { label: 'গ্রাম / মহল্লা / বাসা', value: address.village },
        { label: 'ডাকঘর', value: address.postOffice },
        { label: 'পোস্ট কোড', value: address.postCode },
        { label: 'উপজেলা / থানা', value: address.upazila },
        { label: 'জেলা', value: address.district },
      ]}
    />
  );
}

const GENDER_LABELS: Record<string, string> = {
  MALE: 'ছেলে',
  FEMALE: 'মেয়ে',
  OTHER: 'অন্যান্য',
};

const GUARDIAN_TYPE_LABELS: Record<string, string> = {
  FATHER: 'পিতা',
  MOTHER: 'মাতা',
  LEGAL_GUARDIAN: 'আইনগত অভিভাবক',
};

export function AdminStudentEntryPreview({
  values,
  db,
  showDocumentChecklist = false,
}: AdminStudentEntryPreviewProps) {
  const selectedClass = db.classes.find((item) => item.id === values.targetClassId);
  const numericClass = selectedClass?.numericValue ?? 6;
  const classRules = getClassAdmissionRules(numericClass);
  const selectedYear = db.academicYears.find((item) => item.id === values.academicYearId);
  const selectedSection = db.sections.find((item) => item.id === values.sectionId);
  const selectedGroup = db.academicGroups.find((item) => item.id === values.targetGroupId);
  const optionalSubject = getOptionalSubjectsForClassGroup(
    db,
    values.targetClassId,
    values.targetGroupId,
    values.academicYearId
  ).find((item) => item.classSubjectId === values.optionalClassSubjectId);
  const presentAddress = values.sameAsPermanent
    ? values.permanentAddressParts
    : values.presentAddressParts;
  const checklist = showDocumentChecklist
    ? getRequiredDocumentChecklist(
        numericClass,
        values.admissionType,
        !values.fatherAlive || !values.motherAlive
      )
    : [];
  const verifiedDocuments = values.verifiedDocuments || {};

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
        <h2 className="text-lg font-bold text-foreground">
          ভর্তি নিশ্চিত করার আগে শিক্ষার্থী রেকর্ড যাচাই করুন
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          এই তথ্যগুলো নিশ্চিত করার পরেই শিক্ষার্থী ও ভর্তি রেকর্ড তৈরি হবে।
        </p>
      </div>

      <PreviewSection title="শিক্ষার্থীর তথ্য">
        <div className="flex flex-col gap-5 sm:flex-row">
          {values.photoPreview && (
            <img
              src={values.photoPreview}
              alt="শিক্ষার্থীর ছবি"
              className="h-28 w-24 shrink-0 rounded-xl border border-border object-cover"
            />
          )}
          <PreviewGrid
            fields={[
              { label: 'বাংলা নাম', value: values.studentNameBn },
              { label: 'ইংরেজি নাম', value: values.studentNameEn },
              {
                label: 'জন্মতারিখ',
                value: formatDateLong(values.dateOfBirth, 'bn'),
              },
              { label: 'লিঙ্গ', value: GENDER_LABELS[values.gender] ?? values.gender },
              {
                label: 'ধর্ম',
                value: getEnumMeta('Religion', values.religion).bn,
              },
              { label: 'জাতীয়তা', value: values.nationality },
              {
                label: 'রক্তের গ্রুপ',
                value: values.bloodGroup
                  ? getEnumMeta('BloodGroup', values.bloodGroup).bn
                  : '',
              },
              { label: 'জন্ম নিবন্ধন নম্বর', value: values.birthCertificateNo },
              { label: 'শিক্ষার্থীর মোবাইল', value: values.studentPhone },
            ]}
          />
        </div>
      </PreviewSection>

      <PreviewSection title="পিতা-মাতা ও অভিভাবকের তথ্য">
        <div className="space-y-5">
          <div>
            <h4 className="mb-3 text-sm font-bold text-foreground">পিতার তথ্য</h4>
            <PreviewGrid
              fields={[
                { label: 'অবস্থা', value: values.fatherAlive ? 'জীবিত' : 'প্রয়াত' },
                { label: 'বাংলা নাম', value: values.fatherNameBn },
                { label: 'ইংরেজি নাম', value: values.fatherNameEn },
                { label: 'পেশা', value: values.fatherAlive ? values.fatherOccupation : 'প্রয়াত' },
                { label: 'জাতীয় পরিচয়পত্র', value: values.fatherNid },
                { label: 'মোবাইল', value: values.fatherPhone },
              ]}
            />
          </div>
          <div>
            <h4 className="mb-3 text-sm font-bold text-foreground">মাতার তথ্য</h4>
            <PreviewGrid
              fields={[
                { label: 'অবস্থা', value: values.motherAlive ? 'জীবিত' : 'প্রয়াত' },
                { label: 'বাংলা নাম', value: values.motherNameBn },
                { label: 'ইংরেজি নাম', value: values.motherNameEn },
                { label: 'পেশা', value: values.motherAlive ? values.motherOccupation : 'প্রয়াত' },
                { label: 'জাতীয় পরিচয়পত্র', value: values.motherNid },
                { label: 'মোবাইল', value: values.motherPhone },
              ]}
            />
          </div>
          <div>
            <h4 className="mb-3 text-sm font-bold text-foreground">প্রধান অভিভাবক</h4>
            <PreviewGrid
              fields={[
                {
                  label: 'অভিভাবকের ধরন',
                  value: GUARDIAN_TYPE_LABELS[values.primaryGuardianType],
                },
                { label: 'মাসিক আয়', value: values.guardianMonthlyIncome },
                {
                  label: 'আলাদা আইনগত অভিভাবক',
                  value: values.hasSeparateGuardian ? 'হ্যাঁ' : 'না',
                },
                ...(values.hasSeparateGuardian || values.primaryGuardianType === 'LEGAL_GUARDIAN'
                  ? [
                      { label: 'বাংলা নাম', value: values.legalGuardianNameBn },
                      { label: 'ইংরেজি নাম', value: values.legalGuardianNameEn },
                      { label: 'সম্পর্ক', value: values.legalGuardianRelation },
                      { label: 'মোবাইল', value: values.legalGuardianPhone },
                      { label: 'জাতীয় পরিচয়পত্র', value: values.legalGuardianNid },
                      { label: 'ঠিকানা', value: values.legalGuardianAddress },
                    ]
                  : []),
              ]}
            />
          </div>
        </div>
      </PreviewSection>

      <PreviewSection title="ঠিকানা">
        <div className="space-y-5">
          <div>
            <h4 className="mb-3 text-sm font-bold text-foreground">স্থায়ী ঠিকানা</h4>
            <AddressFields address={values.permanentAddressParts} />
          </div>
          <div className="border-t border-border/70 pt-5">
            <h4 className="mb-3 text-sm font-bold text-foreground">
              বর্তমান ঠিকানা{values.sameAsPermanent ? ' (স্থায়ী ঠিকানার অনুরূপ)' : ''}
            </h4>
            <AddressFields address={presentAddress} />
          </div>
        </div>
      </PreviewSection>

      <PreviewSection title="পূর্ববর্তী শিক্ষাপ্রতিষ্ঠান ও একাডেমিক তথ্য">
        <PreviewGrid
          fields={[
            { label: 'পূর্ববর্তী বিদ্যালয়', value: values.previousSchoolName },
            { label: 'EIIN', value: values.previousSchoolEiin },
            { label: 'বিদ্যালয়ের ঠিকানা', value: values.previousSchoolAddress },
            { label: 'পূর্ববর্তী শ্রেণি', value: values.previousClass },
            { label: 'পূর্ববর্তী ফলাফল / গ্রেড', value: values.previousGrade },
            { label: 'পাসের বছর', value: values.prevExamPassingYear },
            { label: 'পরীক্ষার রোল', value: values.prevExamRoll },
            { label: 'GPA', value: values.prevExamGpa },
            { label: 'ছাড়পত্র নম্বর', value: values.transferCertificateNo },
            { label: 'ছাড়পত্রের তারিখ', value: values.transferCertificateDate },
            { label: 'বোর্ড রেজিস্ট্রেশন নম্বর', value: values.boardRegistrationNo },
            { label: 'বোর্ড রোল / আইডি', value: values.boardRoll },
            { label: 'বোর্ড রেজিস্ট্রেশন সেশন', value: values.boardRegistrationSession },
          ]}
        />
      </PreviewSection>

      <PreviewSection title="ভর্তি ও শ্রেণি বরাদ্দ">
        <PreviewGrid
          fields={[
            {
              label: 'ভর্তির ধরন',
              value: ADMISSION_TYPE_META[values.admissionType].bn,
            },
            { label: 'শিক্ষাবর্ষ', value: selectedYear?.name },
            {
              label: 'শ্রেণি',
              value: selectedClass?.nameBn || selectedClass?.name,
            },
            { label: 'শাখা', value: selectedSection?.name },
            {
              label: 'বিভাগ',
              value: classRules.requiresGroup
                ? selectedGroup?.nameBn || selectedGroup?.name
                : '',
            },
            {
              label: 'ঐচ্ছিক বিষয়',
              value: classRules.requiresOptionalSubject ? optionalSubject?.nameBn : '',
            },
            { label: 'শ্রেণি রোল', value: values.roll },
            { label: 'ফরম নম্বর', value: values.formSerialNo },
            { label: 'ভর্তি ফি', value: values.admissionFeePaid },
            { label: 'রসিদ নম্বর', value: values.receiptNo },
            { label: 'অফিস মন্তব্য', value: values.remarks },
          ]}
        />
      </PreviewSection>

      {showDocumentChecklist && (
        <PreviewSection title="আবেদনের কাগজপত্র যাচাই">
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {checklist.map((item) => (
              <li
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/70 px-3 py-2 text-sm"
              >
                <span>{item.labelBn}</span>
                <span className="shrink-0 font-semibold">
                  {verifiedDocuments[item.key] ? 'যাচাই হয়েছে' : 'যাচাই হয়নি'}
                </span>
              </li>
            ))}
          </ul>
        </PreviewSection>
      )}
    </div>
  );
}
