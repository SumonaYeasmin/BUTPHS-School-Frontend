import { z } from 'zod';
import {
  BloodGroup,
  EmploymentType,
  Gender,
  Religion,
  StaffStatus,
  StaffType,
} from '@/src/types/enums';
const nidRegex = /^(?:\d{10}|\d{13}|\d{17})$/;
const strictBdPhoneRegex = /^01[3-9]\d{8}$/;

/**
 * Matches standard Bangladesh High School & Employee educational qualifications
 * (e.g. "M.Sc, B.Ed", "B.A B.ed", "M.A (English), B.Ed", "HSC", "Eight", "কামিল", "স্নাতক, বি.এড").
 * Rejects unrelated business/arbitrary tokens like BBA/MBA or gibberish.
 */
const DEGREE_TOKEN_RE =
  /^(?:PSC|PEC|JSC|JDC|Eight|Class\s*8|8\s*Pass|SSC|S\.S\.C|Dakhil|HSC|H\.S\.C|Alim|Diploma|B\.?A\.?(?:\s*\(?(?:Hons|Honors|Pass)\)?)?|B\.?Sc\.?(?:\s*\(?(?:Hons|Honors|Pass)\)?)?|B\.?Com\.?(?:\s*\(?(?:Hons|Honors|Pass)\)?)?|B\.?S\.?S\.?(?:\s*\(?(?:Hons|Honors|Pass)\)?)?|B\.?B\.?S\.?(?:\s*\(?(?:Hons|Honors|Pass)\)?)?|M\.?A\.?|M\.?Sc\.?|M\.?Com\.?|M\.?S\.?S\.?|M\.?B\.?S\.?|B\.?Ed\.?|M\.?Ed\.?|B\.?P\.?Ed\.?|M\.?P\.?Ed\.?|C\.?in\.?Ed|D\.?P\.?Ed|Fazil|Kamil|Ph\.?D|M\.?Phil|অষ্টম(?:\s*শ্রেণি)?|জেএসসি|এসএসসি|দাখিল|এইচএসসি|আলিম|ডিপ্লোমা|স্নাতক|স্নাতকোত্তর|অনার্স|মাস্টার্স|ফাজিল|কামিল|বি\.?এ|বি\.?এসসি|বি\.?কম|বি\.?এসএস|বি\.?বিএস|এম\.?এ|এম\.?এসসি|এম\.?কম|এম\.?এসএস|বি\.?এড|এম\.?এড|বি\.?পি\.?এড|ডিপিএড|পিএইচডি)(?:\s*(?:in\s+[A-Za-z&.\s]{2,35}|\([A-Za-z\u0980-\u09FF&.\s]{2,35}\)))?$/i;

const SPACE_PAIR_TOKEN_RE =
  /(?:PSC|PEC|JSC|JDC|Eight|SSC|S\.S\.C|Dakhil|HSC|H\.S\.C|Alim|Diploma|B\.?A\.?|B\.?Sc\.?|B\.?Com\.?|B\.?S\.?S\.?|B\.?B\.?S\.?|M\.?A\.?|M\.?Sc\.?|M\.?Com\.?|M\.?S\.?S\.?|M\.?B\.?S\.?|B\.?Ed\.?|M\.?Ed\.?|B\.?P\.?Ed\.?|M\.?P\.?Ed\.?|C\.?in\.?Ed|D\.?P\.?Ed|Fazil|Kamil|Ph\.?D|M\.?Phil|অষ্টম|জেএসসি|এসএসসি|দাখিল|এইচএসসি|আলিম|ডিপ্লোমা|স্নাতক|স্নাতকোত্তর|ফাজিল|কামিল|বি\.?এড?|বি\.?এসসি|বি\.?কম|বি\.?এসএস|এম\.?এড?|এম\.?এসসি|এম\.?কম|এম\.?এসএস|বি\.?পি\.?এড|ডিপিএড|পিএইচডি)/gi;

export function isValidQualificationFormat(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 150) return false;

  const segments = trimmed
    .split(/[,/&+;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0 || segments.length > 5) return false;

  return segments.every((segment) => {
    if (DEGREE_TOKEN_RE.test(segment)) return true;
    // Allow space-separated degree pairs like "B.A B.ed" or "M.A. B.ed"
    const remainder = segment.replace(SPACE_PAIR_TOKEN_RE, '').trim();
    return remainder === '';
  });
}

const HAS_LETTER_RE = /[A-Za-z\u0980-\u09FF]/;

export type StaffAddressParts = {
  village: string;
  postOffice: string;
  upazila: string;
  district: string;
};

export function splitStaffAddress(address?: string | null): StaffAddressParts {
  const [village = '', postOffice = '', upazila = '', district = ''] =
    address?.split(',').map((part) => part.trim()) ?? [];
  return { village, postOffice, upazila, district };
}

export function joinStaffAddress(parts: StaffAddressParts): string {
  const values = [
    parts.village.trim(),
    parts.postOffice.trim(),
    parts.upazila.trim(),
    parts.district.trim(),
  ];
  return values.some(Boolean) ? values.join(', ') : '';
}

export function formatStaffAddress(address?: string | null): string | null {
  const parts = splitStaffAddress(address);
  const formatted = [
    parts.village,
    parts.postOffice,
    parts.upazila,
    parts.district,
  ]
    .filter(Boolean)
    .join(', ');
  return formatted || null;
}

/**
 * Enforces the 4-part comma-separated Bangladesh address format:
 * "গ্রাম, ডাকঘর, উপজেলা, জেলা"
 */
export function isValidAddressFormat(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  const parts = trimmed.split(',').map((p) => p.trim());
  if (parts.length < 4) return false;
  return parts.every((part) => part.length >= 2 && HAS_LETTER_RE.test(part));
}

const QUALIFICATION_ERROR_MSG =
  'সঠিক যোগ্যতা লিখুন (যেমন: M.Sc, B.Ed বা B.A, B.Ed বা HSC)';

const optionalEmailSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || z.string().email().safeParse(v).success, {
    message: 'সঠিক ইমেইল ঠিকানা লিখুন',
  });

const optionalPhoneSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || strictBdPhoneRegex.test(v), {
    message: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 018XXXXXXXX)',
  });

const requiredPhoneSchema = z
  .string()
  .trim()
  .min(1, 'মোবাইল নম্বর লিখুন')
  .regex(strictBdPhoneRegex, 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)');

const optionalNidSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || nidRegex.test(v), {
    message: '১০, ১৩ অথবা ১৭ সংখ্যার সঠিক এনআইডি নম্বর দিন',
  });

const optionalDateSchema = z
  .string()
  .refine((v) => v === '' || !Number.isNaN(Date.parse(v)), {
    message: 'সঠিক তারিখ নির্বাচন করুন',
  });

const genderValues = Object.values(Gender) as string[];
const religionValues = Object.values(Religion) as string[];
const bloodGroupValues = Object.values(BloodGroup) as string[];
const optionalAddressPartSchema = z.string().trim().optional().default('');

export const staffCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'পূর্ণ নাম লিখুন')
    .min(2, 'পূর্ণ নাম কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে'),
  designation: z
    .string()
    .trim()
    .min(1, 'পদবি নির্বাচন করুন')
    .min(2, 'পদবি কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(100, 'সর্বোচ্চ ১০০ অক্ষরের হতে পারবে'),
  qualification: z
    .string()
    .trim()
    .min(1, 'শিক্ষাগত যোগ্যতা উল্লেখ করুন')
    .max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে')
    .refine(isValidQualificationFormat, {
      message: QUALIFICATION_ERROR_MSG,
    }),
  staffType: z.nativeEnum(StaffType, {
    message: 'ধরন নির্বাচন করুন',
  }),
  departmentId: z.string().trim().min(1, 'বিভাগ নির্বাচন করুন'),
  staffStructureId: z.string().optional().default(''),
  displayOrder: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) >= 0), {
      message: 'প্রদর্শন ক্রম ০ বা তার বেশি পূর্ণসংখ্যা হতে হবে',
    }),
  isMpo: z.boolean().optional().default(false),
  mpoIndexNo: z
    .string()
    .trim()
    .max(30, 'সর্বোচ্চ ৩০ অক্ষরের হতে পারবে')
    .optional()
    .default(''),
  employmentType: z.nativeEnum(EmploymentType, {
    message: 'নিয়োগের ধরন নির্বাচন করুন',
  }),
  joiningDate: optionalDateSchema,
  status: z
    .nativeEnum(StaffStatus, {
      message: 'অবস্থা নির্বাচন করুন',
    })
    .optional()
    .default(StaffStatus.ACTIVE),
  leavingDate: optionalDateSchema,
  phone: requiredPhoneSchema,
  email: optionalEmailSchema,
  emergencyContact: optionalPhoneSchema,
  nid: optionalNidSchema,
  gender: z
    .string()
    .refine((v) => v === '' || genderValues.includes(v), {
      message: 'সঠিক লিঙ্গ নির্বাচন করুন',
    }),
  religion: z
    .string()
    .refine((v) => v === '' || religionValues.includes(v), {
      message: 'সঠিক ধর্ম নির্বাচন করুন',
    }),
  bloodGroup: z
    .string()
    .refine((v) => v === '' || bloodGroupValues.includes(v), {
      message: 'সঠিক রক্তের গ্রুপ নির্বাচন করুন',
    }),
  dateOfBirth: optionalDateSchema,
  fatherName: z
    .string()
    .trim()
    .max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে'),
  motherName: z
    .string()
    .trim()
    .max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে'),
  presentVillage: optionalAddressPartSchema,
  presentPostOffice: optionalAddressPartSchema,
  presentUpazila: optionalAddressPartSchema,
  presentDistrict: optionalAddressPartSchema,
  permanentVillage: optionalAddressPartSchema,
  permanentPostOffice: optionalAddressPartSchema,
  permanentUpazila: optionalAddressPartSchema,
  permanentDistrict: optionalAddressPartSchema,
});

export const staffEditSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'পূর্ণ নাম লিখুন')
    .min(2, 'পূর্ণ নাম কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে'),
  designation: z
    .string()
    .trim()
    .min(1, 'পদবি নির্বাচন করুন')
    .min(2, 'পদবি কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(100, 'সর্বোচ্চ ১০০ অক্ষরের হতে পারবে'),
  qualification: z
    .string()
    .trim()
    .min(1, 'শিক্ষাগত যোগ্যতা উল্লেখ করুন')
    .max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে')
    .refine(isValidQualificationFormat, {
      message: QUALIFICATION_ERROR_MSG,
    }),
  staffType: z.nativeEnum(StaffType, {
    message: 'ধরন নির্বাচন করুন',
  }),
  departmentId: z.string().trim().min(1, 'বিভাগ নির্বাচন করুন'),
  staffStructureId: z.string().optional().default(''),
  displayOrder: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) >= 0), {
      message: 'প্রদর্শন ক্রম ০ বা তার বেশি পূর্ণসংখ্যা হতে হবে',
    }),
  isMpo: z.boolean().optional().default(false),
  mpoIndexNo: z
    .string()
    .trim()
    .max(30, 'সর্বোচ্চ ৩০ অক্ষরের হতে পারবে')
    .optional()
    .default(''),
  employmentType: z.nativeEnum(EmploymentType, {
    message: 'নিয়োগের ধরন নির্বাচন করুন',
  }),
  joiningDate: optionalDateSchema,
  status: z
    .nativeEnum(StaffStatus, {
      message: 'অবস্থা নির্বাচন করুন',
    })
    .optional()
    .default(StaffStatus.ACTIVE),
  leavingDate: optionalDateSchema,
  phone: requiredPhoneSchema,
  email: optionalEmailSchema,
  emergencyContact: optionalPhoneSchema,
  nid: optionalNidSchema,
  gender: z
    .string()
    .refine((v) => v === '' || genderValues.includes(v), {
      message: 'সঠিক লিঙ্গ নির্বাচন করুন',
    }),
  religion: z
    .string()
    .refine((v) => v === '' || religionValues.includes(v), {
      message: 'সঠিক ধর্ম নির্বাচন করুন',
    }),
  bloodGroup: z
    .string()
    .refine((v) => v === '' || bloodGroupValues.includes(v), {
      message: 'সঠিক রক্তের গ্রুপ নির্বাচন করুন',
    }),
  dateOfBirth: optionalDateSchema,
  fatherName: z.string().trim().max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে'),
  motherName: z.string().trim().max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে'),
  presentVillage: optionalAddressPartSchema,
  presentPostOffice: optionalAddressPartSchema,
  presentUpazila: optionalAddressPartSchema,
  presentDistrict: optionalAddressPartSchema,
  permanentVillage: optionalAddressPartSchema,
  permanentPostOffice: optionalAddressPartSchema,
  permanentUpazila: optionalAddressPartSchema,
  permanentDistrict: optionalAddressPartSchema,
});

export const staffSchema = staffCreateSchema;

export type StaffFormValues = z.infer<typeof staffCreateSchema>;
