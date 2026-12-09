'use client';

import React from 'react';
import { Pencil } from 'lucide-react';
import { SCHOOL_LOGO_SRC, SchoolEmblem } from '@/src/components/shared/Feedback';
import { getEnumMeta } from '@/src/lib/constants/enums';
import { formatDateLong } from '@/src/lib/formatters';
import type { AdmissionFormPrintData } from '@/src/lib/utils/cn';
import type { AcademicGroup, ClassSubject, SchoolClass } from '@/src/types/entities';
import { resolvePrimaryGuardianPhone } from '../mappers';

export interface BlankAdmissionFormProps {
  selectedClass: Pick<SchoolClass, 'id' | 'name' | 'nameBn' | 'numericValue'>;
  allClasses: Array<Pick<SchoolClass, 'id' | 'name' | 'nameBn' | 'numericValue'>>;
  academicGroups: Array<Pick<AcademicGroup, 'id' | 'name' | 'nameBn'>>;
  optionalSubjects: Array<Pick<ClassSubject, 'id' | 'classId' | 'subject'>>;
  schoolNameBn: string;
  schoolNameEn: string;
  schoolAddress: string;
  eiin: string;
  schoolCode: string;
  districtCode: string;
  thanaCode: string;
  academicSession: string;
  admissionTestDate?: string | null;
  declarationText?: string | null;
  filledData?: AdmissionFormPrintData;
  isPreviewOnly?: boolean;
  onJumpToStep?: (step: 1 | 2 | 3) => void;
  onEditForm?: () => void;
}

const DEFAULT_DECLARATION =
  'আমি এই মর্মে অঙ্গীকার করছি যে, আমার সন্তান/পোষ্য বর্তমানে অন্য কোনো শিক্ষা প্রতিষ্ঠানে অধ্যয়নরত নয় এবং উপরে প্রদত্ত সকল তথ্য সম্পূর্ণ সত্য। বিদ্যালয়ে ভর্তির পর প্রতিষ্ঠানের প্রচলিত ও ভবিষ্যতে প্রণীত যাবতীয় নিয়ম-কানুন ও শৃঙ্খলা মেনে চলিতে বাধ্য থাকিব।';

const DEFAULT_GROUPS = ['বিজ্ঞান', 'মানবিক', 'ব্যবসায় শিক্ষা'];
const DEFAULT_OPTIONAL_SUBJECTS = [
  'উচ্চতর গণিত',
  'কৃষি শিক্ষা',
  'গার্হস্থ্য অর্থনীতি',
  'কম্পিউটার শিক্ষা',
];

function getPrevExamLabel(numericClass: number): string {
  if (numericClass <= 6) return 'পি.এস.সি / ৫ম শ্রেণি সমাপনী পাসের সন:';
  if (numericClass === 9) return 'জে.এস.সি / ৮ম শ্রেণি পাসের সন:';
  if (numericClass >= 10) return '৯ম শ্রেণির বার্ষিক / বোর্ড পরীক্ষার সন:';
  return 'পূর্ববর্তী বার্ষিক পরীক্ষার সন:';
}

function DottedFill({ minWidth = 'min-w-[110px]' }: { minWidth?: string }) {
  return (
    <span
      className={`inline-block border-b border-dotted border-[#27272A] ${minWidth} h-[14px] align-baseline`}
    />
  );
}

function FilledOrDotted({
  value,
  minWidth = 'min-w-[110px]',
  bold = true,
}: {
  value?: React.ReactNode;
  minWidth?: string;
  bold?: boolean;
}) {
  const str = typeof value === 'string' ? value.trim() : value;
  if (str !== undefined && str !== null && str !== '') {
    return (
      <span
        className={`inline-block border-b border-dotted border-[#52525B] px-1 ${
          bold ? 'font-semibold text-[#111111]' : 'text-[#18181B]'
        }`}
      >
        {str}
      </span>
    );
  }
  return <DottedFill minWidth={minWidth} />;
}

/**
 * Exact A4 Official Printable Admission Application Form (১৩-দফা) & Admission Test Admit Card.
 * Works identically for:
 * 1) Blank class-wise printable form (/others/admission-form)
 * 2) Filled online admission preview, post-submit PDF/print, and status lookup (filledData provided)
 */
export function PrintableBlankAdmissionForm({
  selectedClass,
  allClasses,
  academicGroups,
  optionalSubjects,
  schoolNameBn,
  schoolNameEn,
  schoolAddress,
  eiin,
  schoolCode,
  districtCode,
  thanaCode,
  academicSession,
  admissionTestDate,
  declarationText,
  filledData,
  isPreviewOnly = false,
  onJumpToStep,
  onEditForm,
}: BlankAdmissionFormProps) {
  const values = filledData?.values;
  const effectiveClassNum = filledData?.numericClass ?? selectedClass.numericValue;
  const effectiveClassNameBn = filledData?.targetClassNameBn ?? selectedClass.nameBn;
  const effectiveSession = filledData?.sessionLabel ?? academicSession;
  const effectiveDeclaration =
    filledData?.declarationText ?? declarationText ?? DEFAULT_DECLARATION;

  const isSecondaryGroupClass = effectiveClassNum >= 9;

  const groupLabels =
    academicGroups.length > 0
      ? academicGroups.map((g) => g.nameBn || g.name)
      : DEFAULT_GROUPS;

  const classOptionalSubjects = Array.from(
    new Set(
      optionalSubjects
        .filter((cs) => cs.classId === selectedClass.id && cs.subject)
        .map((cs) => cs.subject?.nameBn || cs.subject?.name || '')
        .filter(Boolean)
    )
  );

  const optionalLabels =
    classOptionalSubjects.length > 0
      ? classOptionalSubjects
      : DEFAULT_OPTIONAL_SUBJECTS;

  const effectiveTestDate =
    filledData?.submittedMeta?.admissionTestDate || admissionTestDate || '';
  const formattedTestDate = effectiveTestDate
    ? formatDateLong(effectiveTestDate, 'bn')
    : '';

  const presentParts = values
    ? values.sameAsPermanent
      ? values.permanentAddressParts
      : values.presentAddressParts
    : undefined;

  const religionLabel = values ? getEnumMeta('Religion', values.religion).bn : '';
  const dobLabel = values?.dateOfBirth ? formatDateLong(values.dateOfBirth, 'bn') : '';
  const guardianPhone = values ? resolvePrimaryGuardianPhone(values) : '';

  const serialDisplay =
    filledData && !isPreviewOnly ? filledData.submittedMeta.applicationNumber : '';

  const admitRollDisplay =
    filledData && !isPreviewOnly ? filledData.submittedMeta.admissionTestRoll || '' : '';

  return (
    <div className="w-full space-y-3">
      {isPreviewOnly && (onEditForm || onJumpToStep) && (
        <div className="no-print w-full max-w-[794px] mx-auto flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-sm">
          <span className="font-medium text-foreground">
            {onEditForm
              ? 'কোনো তথ্য সংশোধন করতে চাইলে ফর্মে ফিরে পরিবর্তন করুন।'
              : 'তথ্য পরিবর্তন করতে চাইলে সংশ্লিষ্ট ধাপে ফিরে যান:'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {onEditForm ? (
              <button
                type="button"
                onClick={onEditForm}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                {'তথ্য সংশোধন করুন'}
              </button>
            ) : (
              onJumpToStep &&
              ([1, 2, 3] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onJumpToStep(s)}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  {s === 1 ? 'ধাপ ১ (শ্রেণি)' : s === 2 ? 'ধাপ ২ (শিক্ষার্থী)' : 'ধাপ ৩ (অভিভাবক/ঠিকানা)'}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      <div className="w-full overflow-x-auto pb-2">
        <div
          data-certificate-print-root="true"
          className="certificate-paper bg-white text-[#111111] w-[794px] mx-auto p-3 border border-neutral-300 space-y-6"
        >
        {/* ==================== PAGE 1: ADMISSION APPLICATION FORM ==================== */}
        <div className="border-[2px] border-[#18181B] p-[4px] bg-white">
          <div className="relative overflow-hidden border border-[#52525B] px-5 py-4 bg-white">
            {/* Watermark */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0"
            >
              <img
                src={SCHOOL_LOGO_SRC}
                alt=""
                referrerPolicy="no-referrer"
                className="w-[300px] h-[300px] object-contain opacity-[0.06]"
              />
            </div>

            <div className="relative z-10 space-y-2.5 text-[12.5px] leading-[1.45]">
              {/* School Header + Photo Box */}
              <div className="border-b-[3px] border-double border-[#27272A] pb-2.5 flex items-center justify-between gap-3">
                <div className="shrink-0 w-[76px] flex items-center justify-start">
                  <SchoolEmblem size={64} className="ring-0 bg-transparent p-0" />
                </div>

                <div className="flex-1 text-center space-y-0.5">
                  <h2 className="text-[22px] font-bold tracking-tight text-[#111111] leading-tight">
                    {schoolNameBn}
                  </h2>
                  <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#27272A]">
                    {schoolNameEn}
                  </p>
                  <p className="text-[11.5px] text-[#3F3F46]">
                    {schoolAddress} · স্থাপিত: ১৮৯৮ খ্রি.
                  </p>
                  <p className="text-[11px] font-medium text-[#27272A] tabular-nums">
                    EIIN: {eiin} · বিদ্যালয় কোড: {schoolCode} · জেলা কোড: {districtCode} · থানা কোড: {thanaCode}
                  </p>
                </div>

                <div className="shrink-0 w-[86px] h-[102px] border border-[#27272A] flex flex-col items-center justify-center text-center text-[11px] text-[#52525B] bg-white overflow-hidden">
                  {values?.photoPreview ? (
                    <img
                      src={values.photoPreview}
                      alt={values.studentNameBn || 'Student photo'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <span className="font-semibold text-[#18181B]">ছবি</span>
                      <span className="text-[10px]">(পাসপোর্ট সাইজ)</span>
                    </>
                  )}
                </div>
              </div>

              {/* Form Title & Metadata Row */}
              <div className="text-center pt-0.5">
                <span className="inline-block border-b-2 border-[#18181B] px-5 pb-0.5 text-[16px] font-bold text-[#111111]">
                  ভর্তির আবেদন ফরম
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 border border-[#D4D4D8] bg-[#FAFAFA] px-3 py-1.5 text-[12px] font-medium">
                <div className="tabular-nums">
                  {filledData ? 'আবেদন নং :' : 'ক্রমিক নং :'}{' '}
                  <FilledOrDotted value={serialDisplay} minWidth="min-w-[95px]" />
                </div>
                <div className="text-center">
                  শ্রেণিঃ <strong className="font-bold text-[#111111]">{effectiveClassNameBn}</strong>
                </div>
                <div className="text-right tabular-nums">
                  শিক্ষাবর্ষঃ <strong className="font-bold text-[#111111]">{effectiveSession}</strong>
                </div>
              </div>

              {/* 01 - 13 Fields */}
              <div className="space-y-2 pt-0.5">
                {/* 01 */}
                <div className="grid grid-cols-2 gap-3 border-b border-dashed border-[#D4D4D8] pb-1.5">
                  <div>
                    <strong>০১. শিক্ষার্থীর নাম (বাংলায়):</strong>{' '}
                    <FilledOrDotted value={values?.studentNameBn} minWidth="min-w-[160px]" />
                  </div>
                  <div>
                    <strong>(ইংরেজিতে):</strong>{' '}
                    <FilledOrDotted value={values?.studentNameEn} minWidth="min-w-[230px]" />
                  </div>
                </div>

                {/* 02 */}
                <div className="space-y-1 border-b border-dashed border-[#D4D4D8] pb-1.5">
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-7">
                      <strong>০২. পিতার নাম (বাংলায়):</strong>{' '}
                      <FilledOrDotted
                        value={
                          values?.fatherNameBn
                            ? `${values.fatherNameBn}${values.fatherAlive === false ? ' (মরহুম)' : ''}`
                            : undefined
                        }
                        minWidth="min-w-[210px]"
                      />
                    </div>
                    <div className="col-span-5">
                      <strong>পেশা :</strong>{' '}
                      <FilledOrDotted value={values?.fatherOccupation} minWidth="min-w-[175px]" />
                    </div>
                  </div>
                  <div className="grid grid-cols-12 gap-2 pl-5">
                    <div className="col-span-7">
                      <strong>(ইংরেজিতে):</strong>{' '}
                      <FilledOrDotted value={values?.fatherNameEn} minWidth="min-w-[245px]" />
                    </div>
                    <div className="col-span-5 tabular-nums">
                      <strong>পিতার এনআইডি নং :</strong>{' '}
                      <FilledOrDotted value={values?.fatherNid} minWidth="min-w-[115px]" />
                    </div>
                  </div>
                </div>

                {/* 03 */}
                <div className="space-y-1 border-b border-dashed border-[#D4D4D8] pb-1.5">
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-7">
                      <strong>০৩. মাতার নাম (বাংলায়):</strong>{' '}
                      <FilledOrDotted
                        value={
                          values?.motherNameBn
                            ? `${values.motherNameBn}${values.motherAlive === false ? ' (মরহুমা)' : ''}`
                            : undefined
                        }
                        minWidth="min-w-[210px]"
                      />
                    </div>
                    <div className="col-span-5">
                      <strong>পেশা :</strong>{' '}
                      <FilledOrDotted value={values?.motherOccupation} minWidth="min-w-[175px]" />
                    </div>
                  </div>
                  <div className="grid grid-cols-12 gap-2 pl-5">
                    <div className="col-span-7">
                      <strong>(ইংরেজিতে):</strong>{' '}
                      <FilledOrDotted value={values?.motherNameEn} minWidth="min-w-[245px]" />
                    </div>
                    <div className="col-span-5 tabular-nums">
                      <strong>মাতার এনআইডি নং :</strong>{' '}
                      <FilledOrDotted value={values?.motherNid} minWidth="min-w-[115px]" />
                    </div>
                  </div>
                </div>

                {/* 04 */}
                <div className="space-y-1 border-b border-dashed border-[#D4D4D8] pb-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <strong>০৪. বর্তমান ঠিকানা:</strong>
                    <span>
                      গ্রাম: <FilledOrDotted value={presentParts?.village} minWidth="min-w-[115px]" />
                    </span>
                    <span>
                      পোস্ট অফিস:{' '}
                      <FilledOrDotted value={presentParts?.postOffice} minWidth="min-w-[105px]" />
                    </span>
                    <span className="tabular-nums">
                      পোস্ট কোড:{' '}
                      <FilledOrDotted value={presentParts?.postCode} minWidth="min-w-[60px]" />
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 pl-5">
                    <span>
                      উপজেলা: <FilledOrDotted value={presentParts?.upazila} minWidth="min-w-[145px]" />
                    </span>
                    <span>
                      জেলা: <FilledOrDotted value={presentParts?.district} minWidth="min-w-[145px]" />
                    </span>
                  </div>
                </div>

                {/* 05, 06, 07 */}
                <div className="grid grid-cols-12 gap-2 border-b border-dashed border-[#D4D4D8] pb-1.5 tabular-nums">
                  <div className="col-span-4">
                    <strong>০৫. জন্ম তারিখ:</strong>{' '}
                    <FilledOrDotted value={dobLabel} minWidth="min-w-[100px]" />
                  </div>
                  <div className="col-span-5">
                    <strong>০৬. জন্ম সনদ নং:</strong>{' '}
                    <FilledOrDotted value={values?.birthCertificateNo} minWidth="min-w-[125px]" />
                  </div>
                  <div className="col-span-3">
                    <strong>০৭. ধর্ম:</strong>{' '}
                    <FilledOrDotted value={religionLabel} minWidth="min-w-[80px]" />
                  </div>
                </div>

                {/* 08 */}
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-dashed border-[#D4D4D8] pb-1.5 tabular-nums">
                  <strong>০৮. {getPrevExamLabel(effectiveClassNum)}</strong>
                  <FilledOrDotted value={values?.prevExamPassingYear} minWidth="min-w-[60px]" />
                  <span>
                    <strong>রোল নম্বরঃ</strong>{' '}
                    <FilledOrDotted value={values?.prevExamRoll} minWidth="min-w-[75px]" />
                  </span>
                  <span>
                    <strong>রেজিঃ নং:</strong>{' '}
                    <FilledOrDotted value={values?.boardRegistrationNo} minWidth="min-w-[85px]" />
                  </span>
                  <span>
                    <strong>বোর্ড রোল/আইডি:</strong>{' '}
                    <FilledOrDotted value={values?.boardRoll} minWidth="min-w-[70px]" />
                  </span>
                  <span>
                    <strong>প্রাপ্ত জি.পি.এ:</strong>{' '}
                    <FilledOrDotted value={values?.prevExamGpa} minWidth="min-w-[50px]" />
                  </span>
                </div>

                {/* 09 */}
                <div className="space-y-1 border-b border-dashed border-[#D4D4D8] pb-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <strong>০৯. পূর্বে অধ্যয়নরত বিদ্যালয়ের নাম:</strong>
                    <FilledOrDotted value={values?.previousSchoolName} minWidth="min-w-[250px]" />
                    <span>
                      <strong>শ্রেণি:</strong>{' '}
                      <FilledOrDotted value={values?.previousClass} minWidth="min-w-[65px]" />
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pl-5 tabular-nums">
                    <span>
                      <strong>শিক্ষাবর্ষ:</strong>{' '}
                      <FilledOrDotted
                        value={values?.boardRegistrationSession}
                        minWidth="min-w-[60px]"
                      />
                    </span>
                    <span>
                      <strong>প্রাপ্ত গ্রেড:</strong>{' '}
                      <FilledOrDotted value={values?.previousGrade} minWidth="min-w-[50px]" />
                    </span>
                    <span>
                      <strong>জি.পি.এ:</strong>{' '}
                      <FilledOrDotted value={values?.prevExamGpa} minWidth="min-w-[50px]" />
                    </span>
                    <span>
                      <strong>ঠিকানা:</strong>{' '}
                      <FilledOrDotted
                        value={values?.previousSchoolAddress}
                        minWidth="min-w-[175px]"
                      />
                    </span>
                  </div>
                </div>

                {/* 10 */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#D4D4D8] pb-1.5">
                  <div>
                    <strong>১০. নতুন ভর্তি / পুনঃ ভর্তি:</strong>{' '}
                    <span className={values?.admissionType === 'NEW' ? 'ml-2 font-bold' : 'ml-2'}>
                      {values?.admissionType === 'NEW' ? '☑' : '☐'} নতুন ভর্তি
                    </span>
                    <span
                      className={
                        values?.admissionType === 'READMISSION' ? 'ml-3 font-bold' : 'ml-3'
                      }
                    >
                      {values?.admissionType === 'READMISSION' ? '☑' : '☐'} পুনঃ ভর্তি
                    </span>
                    <span
                      className={values?.admissionType === 'TRANSFER' ? 'ml-3 font-bold' : 'ml-3'}
                    >
                      {values?.admissionType === 'TRANSFER' ? '☑' : '☐'} বদলি (TC)
                    </span>
                  </div>
                  <span className="text-[11.5px] text-[#3F3F46]">হ্যাঁ / না (টিক চিহ্ন দিন)</span>
                </div>

                {/* 11 */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#D4D4D8] pb-1.5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <strong>১১. শ্রেণি ও শাখা:</strong>
                    {allClasses.map((cls) => {
                      const isSelected = filledData
                        ? cls.numericValue === effectiveClassNum
                        : cls.id === selectedClass.id;
                      return (
                        <span
                          key={cls.id}
                          className={isSelected ? 'font-bold text-[#111111]' : 'text-[#52525B]'}
                        >
                          {isSelected ? '☑' : '☐'} {cls.nameBn}
                        </span>
                      );
                    })}
                  </div>
                  <div>
                    <span>
                      শাখা:{' '}
                      {values?.preferredSection ? (
                        <strong className="font-bold">{values.preferredSection}</strong>
                      ) : (
                        'ক / খ / গ / ঘ'
                      )}
                    </span>
                    <span className="ml-3">
                      রোল নং:{' '}
                      <FilledOrDotted value={values?.roll} minWidth="min-w-[50px]" />
                    </span>
                  </div>
                </div>

                {/* 12 */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-dashed border-[#D4D4D8] pb-1.5">
                  <strong>১২. ৯ম / ১০ম শ্রেণির যে শাখায় ভর্তি হতে ইচ্ছুক:</strong>
                  {isSecondaryGroupClass ? (
                    groupLabels.map((label, idx) => {
                      const checked =
                        filledData?.groupNameBn &&
                        (label.includes(filledData.groupNameBn) ||
                          filledData.groupNameBn.includes(label));
                      return (
                        <span key={idx} className={checked ? 'font-bold text-[#111111]' : ''}>
                          {checked ? '☑' : '☐'} {label}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-[#52525B] italic">
                      (প্রযোজ্য নয় — {effectiveClassNameBn}-এ বিভাগ বিভাজন নেই)
                    </span>
                  )}
                </div>

                {/* 13 */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-dashed border-[#D4D4D8] pb-1.5">
                  <strong>১৩. ৪র্থ বিষয় (৯ম / ১০ম শ্রেণি):</strong>
                  {isSecondaryGroupClass ? (
                    optionalLabels.map((label, idx) => {
                      const checked =
                        filledData?.optionalSubjectLabel &&
                        filledData.optionalSubjectLabel.includes(label);
                      return (
                        <span key={idx} className={checked ? 'font-bold text-[#111111]' : ''}>
                          {checked ? '☑' : '☐'} {label}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-[#52525B] italic">
                      (প্রযোজ্য নয় — {effectiveClassNameBn}-এ ৪র্থ বিষয় নেই)
                    </span>
                  )}
                </div>
              </div>

              {/* Undertaking */}
              <div className="border border-[#D4D4D8] bg-[#FAFAFA] px-3 py-2 space-y-1">
                <p className="font-bold text-[#111111]">অঙ্গীকার নামা:</p>
                <p className="text-[11.5px] text-[#27272A] leading-[1.5] text-justify">
                  {effectiveDeclaration}
                </p>
              </div>

              {/* Guardian & Student Signatures */}
              <div className="grid grid-cols-2 gap-8 pt-6 px-2 text-[12px]">
                <div className="space-y-1">
                  <div className="border-t border-[#27272A] pt-1 font-semibold text-center">
                    অভিভাবকের স্বাক্ষর
                  </div>
                  <div className="tabular-nums">
                    মোবাইল নং :{' '}
                    <FilledOrDotted value={guardianPhone} minWidth="min-w-[165px]" />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="border-t border-[#27272A] pt-1 font-semibold text-center">
                    শিক্ষার্থীর স্বাক্ষর ও তারিখ
                  </div>
                  <div className="tabular-nums">
                    মোবাইল নং :{' '}
                    <FilledOrDotted value={values?.studentPhone} minWidth="min-w-[165px]" />
                  </div>
                </div>
              </div>

              {/* Office Use Section */}
              <div className="border-t border-dashed border-[#52525B] pt-2.5 mt-1 space-y-5">
                <p className="text-center text-[12px] font-medium">
                  আবেদনকারীকে <strong className="font-bold">{effectiveSession}</strong> শিক্ষাবর্ষে{' '}
                  <strong className="font-bold">{effectiveClassNameBn}</strong> শ্রেণিতে ভর্তি করা হইল।
                </p>
                <div className="grid grid-cols-2 gap-16 px-6 pt-3 text-center text-[12px]">
                  <div className="border-t border-[#27272A] pt-1 font-semibold">
                    শ্রেণি শিক্ষকের স্বাক্ষর
                  </div>
                  <div className="border-t border-[#27272A] pt-1 font-semibold">
                    প্রধান শিক্ষকের স্বাক্ষর
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ==================== PAGE 2: ADMISSION TEST ADMIT CARD ==================== */}
        <div className="break-before-page pt-2">
          <div className="border-t border-dashed border-[#71717A] mb-3 relative no-print">
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-white px-2 text-[10px] text-[#71717A]">
              ✂ এখান থেকে কেটে আলাদা করুন (ভর্তি পরীক্ষার প্রবেশপত্র)
            </span>
          </div>

          <div className="border-[2px] border-[#18181B] p-[4px] bg-white">
            <div className="relative overflow-hidden border border-[#52525B] px-5 py-4 bg-white">
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0"
              >
                <img
                  src={SCHOOL_LOGO_SRC}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-[180px] h-[180px] object-contain opacity-[0.06]"
                />
              </div>

              <div className="relative z-10 space-y-3 text-[12.5px]">
                <div className="flex items-center justify-between gap-3 border-b-2 border-[#27272A] pb-2.5">
                  <div className="shrink-0 w-[68px]">
                    <SchoolEmblem size={56} className="ring-0 bg-transparent p-0" />
                  </div>
                  <div className="flex-1 text-center space-y-0.5">
                    <h3 className="text-[18px] font-bold text-[#111111] leading-tight">
                      {schoolNameBn}
                    </h3>
                    <p className="text-[11px] text-[#3F3F46]">{schoolAddress}</p>
                    <p className="inline-block mt-1 px-4 py-0.5 border border-[#18181B] text-[13px] font-bold text-[#111111]">
                      ভর্তি পরীক্ষার প্রবেশ পত্র
                    </p>
                  </div>
                  <div className="shrink-0 w-[78px] h-[92px] border border-[#27272A] flex flex-col items-center justify-center text-center text-[11px] text-[#52525B] bg-white overflow-hidden">
                    {values?.photoPreview ? (
                      <img
                        src={values.photoPreview}
                        alt={values.studentNameBn || 'Student photo'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <span className="font-semibold text-[#18181B]">ছবি</span>
                        <span className="text-[9.5px]">(সত্যায়িত)</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 border border-[#D4D4D8] bg-[#FAFAFA] px-3 py-1.5 text-[12px]">
                  <div>
                    শ্রেণিঃ <strong className="font-bold">{effectiveClassNameBn}</strong>
                  </div>
                  <div className="text-center tabular-nums">
                    শিক্ষাবর্ষঃ <strong className="font-bold">{effectiveSession}</strong>
                  </div>
                  <div className="text-right tabular-nums">
                    ভর্তি পরীক্ষার রোল নং:{' '}
                    <FilledOrDotted value={admitRollDisplay} minWidth="min-w-[75px]" />
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div>
                    <strong>শিক্ষার্থীর নাম :</strong>{' '}
                    <FilledOrDotted
                      value={
                        values?.studentNameBn
                          ? `${values.studentNameBn}${
                              values.studentNameEn ? ` (${values.studentNameEn})` : ''
                            }`
                          : undefined
                      }
                      minWidth="min-w-[430px]"
                    />
                  </div>
                  <div>
                    <strong>পিতার নাম :</strong>{' '}
                    <FilledOrDotted value={values?.fatherNameBn} minWidth="min-w-[445px]" />
                  </div>
                  <div>
                    <strong>ভর্তি পরীক্ষার তারিখঃ</strong>{' '}
                    {formattedTestDate ? (
                      <strong className="font-bold text-[#111111]">{formattedTestDate}</strong>
                    ) : (
                      <DottedFill minWidth="min-w-[260px]" />
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-8 px-4">
                  <div className="text-center text-[12px] w-[220px]">
                    <div className="border-t border-[#27272A] pt-1 font-bold text-[#111111]">
                      প্রধান শিক্ষক
                    </div>
                    <p className="text-[11px] text-[#3F3F46]">{schoolNameBn}</p>
                    <p className="text-[10.5px] text-[#52525B]">উপসী, নড়িয়া, শরীয়তপুর।</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
