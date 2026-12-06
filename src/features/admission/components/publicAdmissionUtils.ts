import { z } from 'zod';
import type { SchoolClass, SchoolProfile } from '@/src/types/entities';
import {
  type AdmissionCatalogData,
  BD_BIRTH_CERT_REGEX,
  BD_NID_REGEX,
  BD_PHONE_REGEX,
  BOARD_REG_REGEX,
  calculateAgeYears,
  getClassAdmissionRules,
  normalizeDigits,
} from '../rules';
import { unifiedAdmissionBaseSchema } from '../schema';

const ENGLISH_NAME_REGEX = /^[A-Za-z.\-'\s]+$/;

export function normalizePublicAdmissionCatalog(
  catalogData: AdmissionCatalogData
): {
  db: AdmissionCatalogData;
  schoolProfile: SchoolProfile;
  activeClasses: SchoolClass[];
  openClasses: SchoolClass[];
  openClassIdSet: Set<string>;
} {
  const isButphsProfile = catalogData.schoolProfile?.eiin === '113585';
  const schoolProfile: SchoolProfile =
    (isButphsProfile ? catalogData.schoolProfile : null) ??
    ({
      id: 'default',
      name: 'Bijhari Upashi Tara Prasanna High School',
      nameBn: 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়',
      nameEn: 'Bijhari Upashi Tara Prasanna High School',
      eiin: '113585',
      address: 'উপসী, নড়িয়া, শরীয়তপুর',
      createdAt: '',
      updatedAt: '',
    } as SchoolProfile);

  const db: AdmissionCatalogData = {
    academicYears: catalogData.academicYears ?? [],
    classes: catalogData.classes ?? [],
    sections: catalogData.sections ?? [],
    academicGroups: catalogData.academicGroups ?? [],
    classSubjects: catalogData.classSubjects ?? [],
    admissionContent: {
      ...(catalogData.admissionContent ?? {}),
      admissionStatus: catalogData.admissionContent?.admissionStatus ?? 'CLOSED',
      schoolNameBn: isButphsProfile
        ? (catalogData.admissionContent?.schoolNameBn ?? 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়')
        : 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়',
      schoolNameEn: isButphsProfile
        ? (catalogData.admissionContent?.schoolNameEn ?? 'Bijhari Upashi Tara Prasanna High School')
        : 'Bijhari Upashi Tara Prasanna High School',
    },
    schoolProfile,
  };

  const activeClasses = [...db.classes]
    .filter((c) => c.isActive !== false)
    .sort((a, b) => a.numericValue - b.numericValue);

  const configuredOpenIds = db.admissionContent?.publicOpenClassIds ?? [];
  const validOpenClasses =
    configuredOpenIds.length > 0
      ? activeClasses.filter((c) => configuredOpenIds.includes(c.id))
      : activeClasses;
  const openClasses = validOpenClasses.length > 0 ? validOpenClasses : activeClasses;
  const openClassIdSet = new Set(openClasses.map((c) => c.id));

  return {
    db,
    schoolProfile,
    activeClasses,
    openClasses,
    openClassIdSet,
  };
}

export function getClassApplyHref(cls: Pick<SchoolClass, 'id' | 'numericValue'>): string {
  return `/admission/apply/${cls.numericValue || cls.id}`;
}

export function resolveAdmissionClassByKey(
  classes: SchoolClass[],
  classKey: string
): SchoolClass | undefined {
  const clean = decodeURIComponent(classKey).trim();
  return classes.find(
    (c) => String(c.numericValue) === clean || c.id === clean
  );
}

export function getClassCardSummaryBn(numericClass: number): {
  prevLabel: string;
  typeLabel: string;
  streamLabel: string;
} {
  if (numericClass === 6) {
    return {
      prevLabel: '৫ম শ্রেণি উত্তীর্ণ',
      typeLabel: 'নতুন ভর্তি ও পুনঃভর্তি',
      streamLabel: 'সাধারণ পাঠ্যক্রম (সকল শিক্ষার্থী)',
    };
  }
  if (numericClass === 7) {
    return {
      prevLabel: '৬ষ্ঠ শ্রেণি উত্তীর্ণ',
      typeLabel: 'নতুন ভর্তি, বদলি (TC) ও পুনঃভর্তি',
      streamLabel: 'সাধারণ পাঠ্যক্রম',
    };
  }
  if (numericClass === 8) {
    return {
      prevLabel: '৭ম শ্রেণি উত্তীর্ণ',
      typeLabel: 'নতুন ভর্তি, বদলি (TC) ও পুনঃভর্তি',
      streamLabel: 'সাধারণ পাঠ্যক্রম',
    };
  }
  if (numericClass === 9) {
    return {
      prevLabel: '৮ম শ্রেণি উত্তীর্ণ',
      typeLabel: 'নতুন ভর্তি, বদলি (TC) ও পুনঃভর্তি',
      streamLabel: 'বিজ্ঞান · মানবিক · ব্যবসায় শিক্ষা',
    };
  }
  return {
    prevLabel: '৯ম শ্রেণি উত্তীর্ণ',
    typeLabel: 'বোর্ড ছাড়পত্র (e-TC) ও পুনঃভর্তি',
    streamLabel: 'বিজ্ঞান · মানবিক · ব্যবসায় শিক্ষা',
  };
}

/**
 * Minimal 13-point public admission validation schema tailored to the selected class.
 * Validates all form fields on the single-page form; `declarationAccepted` is checked
 * separately on the Preview & Confirmation page right before final submission.
 */
export function buildPublicMinimalAdmissionSchema(
  selectedClass: SchoolClass | undefined,
  hasOptionalSubjectChoices: boolean
) {
  const numericClass = selectedClass?.numericValue ?? 6;
  const rules = getClassAdmissionRules(numericClass);

  return unifiedAdmissionBaseSchema.superRefine((data, ctx) => {
    if (!data.targetClassId.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetClassId'],
        message: 'ভর্তিচ্ছু শ্রেণি নির্বাচন করুন।',
      });
    }

    if (!rules.allowedAdmissionTypes.includes(data.admissionType)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['admissionType'],
        message: 'প্রযোজ্য ভর্তির ধরন নির্বাচন করুন।',
      });
    }

    // 01. Student Identity & Photo
    if (!data.photoPreview) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['photoPreview'],
        message: 'শিক্ষার্থীর পাসপোর্ট সাইজ ছবি যুক্ত করুন।',
      });
    }

    if (data.studentNameBn.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['studentNameBn'],
        message: 'শিক্ষার্থীর বাংলা নাম লিখুন।',
      });
    }

    if (data.studentNameEn.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['studentNameEn'],
        message: 'শিক্ষার্থীর ইংরেজি নাম লিখুন।',
      });
    } else if (!ENGLISH_NAME_REGEX.test(data.studentNameEn.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['studentNameEn'],
        message: 'ইংরেজি নামে শুধু ইংরেজি অক্ষর ব্যবহার করুন।',
      });
    }

    // 05 & 06. Date of Birth & 17-digit Birth Registration
    if (data.dateOfBirth.trim().length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dateOfBirth'],
        message: 'জন্ম তারিখ নির্বাচন করুন।',
      });
    } else {
      const age = calculateAgeYears(data.dateOfBirth);
      if (age === null || age < 6 || age > 25) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['dateOfBirth'],
          message: 'সঠিক জন্ম তারিখ প্রদান করুন।',
        });
      }
    }

    if (!BD_BIRTH_CERT_REGEX.test(data.birthCertificateNo)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['birthCertificateNo'],
        message: '১৭ ডিজিটের অনলাইন জন্ম নিবন্ধন নম্বর দিন।',
      });
    } else if (data.dateOfBirth) {
      const dobYear = data.dateOfBirth.slice(0, 4);
      const certYear = data.birthCertificateNo.slice(0, 4);
      if (dobYear !== certYear) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['birthCertificateNo'],
          message: `জন্ম নিবন্ধনের প্রথম ৪ ডিজিট (${certYear}) জন্মসালের (${dobYear}) সাথে মিলছে না।`,
        });
      }
    }

    // 02 & 03. Father & Mother Info
    if (data.fatherNameBn.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fatherNameBn'],
        message: 'পিতার বাংলা নাম লিখুন।',
      });
    }
    if (data.fatherNameEn.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fatherNameEn'],
        message: 'পিতার ইংরেজি নাম লিখুন।',
      });
    } else if (!ENGLISH_NAME_REGEX.test(data.fatherNameEn.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fatherNameEn'],
        message: 'পিতার ইংরেজি নামে শুধু ইংরেজি অক্ষর ব্যবহার করুন।',
      });
    }

    const fatherNid = normalizeDigits(data.fatherNid.trim());
    if (fatherNid && !BD_NID_REGEX.test(fatherNid)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fatherNid'],
        message: 'এনআইডি নম্বর ১০, ১৩ অথবা ১৭ ডিজিটের হতে হবে।',
      });
    }

    if (data.motherNameBn.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['motherNameBn'],
        message: 'মাতার বাংলা নাম লিখুন।',
      });
    }
    if (data.motherNameEn.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['motherNameEn'],
        message: 'মাতার ইংরেজি নাম লিখুন।',
      });
    } else if (!ENGLISH_NAME_REGEX.test(data.motherNameEn.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['motherNameEn'],
        message: 'মাতার ইংরেজি নামে শুধু ইংরেজি অক্ষর ব্যবহার করুন।',
      });
    }

    const motherNid = normalizeDigits(data.motherNid.trim());
    if (motherNid && !BD_NID_REGEX.test(motherNid)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['motherNid'],
        message: 'এনআইডি নম্বর ১০, ১৩ অথবা ১৭ ডিজিটের হতে হবে।',
      });
    }

    // 04 & Contact. Present Address & Guardian Mobile
    const addrFields: Array<{
      key: 'village' | 'postOffice' | 'upazila' | 'district';
      label: string;
    }> = [
      { key: 'village', label: 'গ্রাম / মহল্লা' },
      { key: 'postOffice', label: 'ডাকঘর (পোস্ট অফিস)' },
      { key: 'upazila', label: 'উপজেলা' },
      { key: 'district', label: 'জেলা' },
    ];

    for (const field of addrFields) {
      if (data.permanentAddressParts[field.key].trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['permanentAddressParts', field.key],
          message: `${field.label} লিখুন।`,
        });
      }
    }

    if (
      data.permanentAddressParts.postCode &&
      !/^\d{4}$/.test(normalizeDigits(data.permanentAddressParts.postCode))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['permanentAddressParts', 'postCode'],
        message: 'পোস্ট কোড ৪ ডিজিটের হতে হবে।',
      });
    }

    const guardianMobile = normalizeDigits(data.fatherPhone.trim());
    if (!BD_PHONE_REGEX.test(guardianMobile)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fatherPhone'],
        message: 'অভিভাবকের ১১ ডিজিটের সচল মোবাইল নম্বর দিন (01XXXXXXXXX)।',
      });
    }

    if (data.studentPhone.trim()) {
      const studentMobile = normalizeDigits(data.studentPhone.trim());
      if (!BD_PHONE_REGEX.test(studentMobile)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['studentPhone'],
          message: '১১ ডিজিটের সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)।',
        });
      }
    }

    // 08–13. Class-specific Group, 4th Subject & Previous School / Exam
    if (rules.requiresGroup && !data.targetGroupId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetGroupId'],
        message: 'বিভাগ নির্বাচন করুন।',
      });
    }

    if (
      rules.requiresOptionalSubject &&
      hasOptionalSubjectChoices &&
      data.targetGroupId &&
      !data.optionalClassSubjectId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['optionalClassSubjectId'],
        message: '৪র্থ (ঐচ্ছিক) বিষয় নির্বাচন করুন।',
      });
    }

    if (data.admissionType !== 'READMISSION' && data.previousSchoolName.trim().length < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['previousSchoolName'],
        message: 'পূর্বে অধ্যয়নরত বিদ্যালয়ের নাম লিখুন।',
      });
    }

    if (data.prevExamGpa.trim()) {
      const gpa = Number(normalizeDigits(data.prevExamGpa.trim()));
      if (Number.isNaN(gpa) || gpa < 0 || gpa > 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['prevExamGpa'],
          message: 'জিপিএ ০.০০ থেকে ৫.০০-এর মধ্যে দিন।',
        });
      }
    }

    if (
      data.admissionType === 'TRANSFER' &&
      numericClass >= 7 &&
      data.transferCertificateNo.trim().length < 2
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['transferCertificateNo'],
        message:
          numericClass === 10
            ? 'বোর্ড e-TC / ছাড়পত্র নম্বর দিন।'
            : 'পূর্ববর্তী বিদ্যালয়ের ছাড়পত্র (TC) নম্বর দিন।',
      });
    }

    if (rules.requiresBoardRegistration) {
      const reg = normalizeDigits(data.boardRegistrationNo.trim());
      if (!BOARD_REG_REGEX.test(reg)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['boardRegistrationNo'],
          message: '৯ম শ্রেণির সঠিক বোর্ড রেজিস্ট্রেশন নম্বর (৮–১৪ ডিজিট) দিন।',
        });
      }
    } else if (data.boardRegistrationNo.trim()) {
      const reg = normalizeDigits(data.boardRegistrationNo.trim());
      if (!BOARD_REG_REGEX.test(reg)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['boardRegistrationNo'],
          message: 'বোর্ড রেজিস্ট্রেশন নম্বর ৮–১৪ ডিজিটের হতে হবে।',
        });
      }
    }
  });
}
