import { z } from 'zod';
import {
  BloodGroup,
  EmploymentType,
  Gender,
  Religion,
  StaffStatus,
  StaffType,
} from '@/src/types/enums';
import { bdPhoneRegex } from '@/src/lib/validations/regex';

const nidRegex = /^(?:\d{10}|\d{13}|\d{17})$/;

const optionalEmailSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || z.string().email().safeParse(v).success, {
    message: 'সঠিক ইমেইল ঠিকানা লিখুন',
  });

const optionalPhoneSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || bdPhoneRegex.test(v), {
    message: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 018XXXXXXXX)',
  });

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

export const staffCreateSchema = z.object({
  employeeId: z.string().trim().max(50, 'সর্বোচ্চ ৫০ অক্ষরের হতে পারবে'),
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
    .min(2, 'শিক্ষাগত যোগ্যতা কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে'),
  staffType: z.nativeEnum(StaffType, {
    message: 'ধরন নির্বাচন করুন',
  }),
  employmentType: z.nativeEnum(EmploymentType, {
    message: 'নিয়োগের ধরন নির্বাচন করুন',
  }),
  joiningDate: z
    .string()
    .min(1, 'যোগদানের তারিখ নির্বাচন করুন')
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: 'সঠিক যোগদানের তারিখ দিন',
    }),
  status: z.nativeEnum(StaffStatus, {
    message: 'অবস্থা নির্বাচন করুন',
  }),
  leavingDate: optionalDateSchema,
  phone: z
    .string()
    .trim()
    .min(1, 'মোবাইল নম্বর লিখুন')
    .regex(bdPhoneRegex, 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)'),
  email: optionalEmailSchema,
  emergencyContact: optionalPhoneSchema,
  nid: z
    .string()
    .trim()
    .min(1, 'জাতীয় পরিচয়পত্র (NID) নম্বর দিন')
    .regex(nidRegex, '১০, ১৩ অথবা ১৭ সংখ্যার সঠিক এনআইডি নম্বর দিন'),
  gender: z
    .string()
    .min(1, 'লিঙ্গ নির্বাচন করুন')
    .refine((v) => genderValues.includes(v), {
      message: 'সঠিক লিঙ্গ নির্বাচন করুন',
    }),
  religion: z
    .string()
    .min(1, 'ধর্ম নির্বাচন করুন')
    .refine((v) => religionValues.includes(v), {
      message: 'সঠিক ধর্ম নির্বাচন করুন',
    }),
  bloodGroup: z
    .string()
    .refine((v) => v === '' || bloodGroupValues.includes(v), {
      message: 'সঠিক রক্তের গ্রুপ নির্বাচন করুন',
    }),
  dateOfBirth: z
    .string()
    .min(1, 'জন্ম তারিখ নির্বাচন করুন')
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: 'সঠিক জন্ম তারিখ দিন',
    }),
  fatherName: z
    .string()
    .trim()
    .min(1, 'পিতার নাম লিখুন')
    .min(2, 'পিতার নাম কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে'),
  motherName: z
    .string()
    .trim()
    .min(1, 'মাতার নাম লিখুন')
    .min(2, 'মাতার নাম কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে'),
  presentAddress: z
    .string()
    .trim()
    .min(1, 'বর্তমান ঠিকানা লিখুন')
    .min(3, 'বর্তমান ঠিকানা কমপক্ষে ৩ অক্ষরের হতে হবে'),
  permanentAddress: z
    .string()
    .trim()
    .min(1, 'স্থায়ী ঠিকানা লিখুন')
    .min(3, 'স্থায়ী ঠিকানা কমপক্ষে ৩ অক্ষরের হতে হবে'),
});

export const staffEditSchema = z.object({
  employeeId: z.string().trim().max(50, 'সর্বোচ্চ ৫০ অক্ষরের হতে পারবে'),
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
  qualification: z.string().trim().max(150, 'সর্বোচ্চ ১৫০ অক্ষরের হতে পারবে'),
  staffType: z.nativeEnum(StaffType, {
    message: 'ধরন নির্বাচন করুন',
  }),
  employmentType: z.nativeEnum(EmploymentType, {
    message: 'নিয়োগের ধরন নির্বাচন করুন',
  }),
  joiningDate: optionalDateSchema,
  status: z.nativeEnum(StaffStatus, {
    message: 'অবস্থা নির্বাচন করুন',
  }),
  leavingDate: optionalDateSchema,
  phone: optionalPhoneSchema,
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
  presentAddress: z.string().trim(),
  permanentAddress: z.string().trim(),
});

export const staffSchema = staffCreateSchema;

export type StaffFormValues = z.infer<typeof staffCreateSchema>;
