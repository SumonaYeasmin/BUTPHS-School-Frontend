'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Briefcase, Camera, Phone, Trash2, Upload, User } from 'lucide-react';
import { toast } from 'sonner';
import {
  resolveStaffPhotoUrl,
  useCreateStaffMutation,
  useGetStaffWorkspaceQuery,
  useUpdateOwnTeacherProfileMutation,
  useUpdateStaffMutation,
} from '../api/staff.api';
import {
  staffCreateSchema,
  staffEditSchema,
  teacherProfileSchema,
  joinStaffAddress,
  splitStaffAddress,
  type StaffFormValues,
} from '../schemas';
import {
  Button,
  FormField,
  Input,
  Modal,
  Select,
} from '@/src/components/ui/primitives';
import {
  BloodGroup,
  EmploymentType,
  Gender,
  Religion,
  StaffStatus,
  StaffType,
} from '@/src/types/enums';
import type { Staff } from '@/src/types/entities';

function errorMessage(err: unknown, fallback: string) {
  const e = err as { data?: { message?: string }; message?: string };
  return e?.data?.message || e?.message || fallback;
}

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

const fieldInputClass =
  'rounded-xl text-sm placeholder:text-[13px] placeholder:text-muted-foreground/60 border-border/90 hover:border-primary/40 transition-colors';
const fieldSelectClass =
  'rounded-xl text-sm border-border/90 hover:border-primary/40';
/** Must match the backend staff ID prefixes (staff-id.helper.ts). */
const STAFF_ID_PREFIX: Record<StaffType, string> = {
  [StaffType.TEACHER]: 'T',
  [StaffType.OFFICER]: 'O',
  [StaffType.EMPLOYEE]: 'E',
};

const STAFF_TYPE_LABELS: Record<StaffType, string> = {
  [StaffType.TEACHER]: 'শিক্ষক',
  [StaffType.OFFICER]: 'কর্মকর্তা',
  [StaffType.EMPLOYEE]: 'কর্মচারী',
};

const CUSTOM_DESIGNATION_VALUE = '__custom__';

const DEFAULT_DESIGNATIONS_BY_TYPE: Record<StaffType, string[]> = {
  [StaffType.TEACHER]: [
    'প্রধান শিক্ষক',
    'সহকারী প্রধান শিক্ষক',
    'সিনিয়র শিক্ষক',
    'সহকারী শিক্ষক',
    'অতিথি শিক্ষক',
  ],
  [StaffType.OFFICER]: [
    'হিসাবরক্ষক',
    'প্রশাসনিক কর্মকর্তা',
    'আইটি অফিসার',
  ],
  [StaffType.EMPLOYEE]: [
    'অফিস সহকারী কাম হিসাব সহকারী',
    'অফিস সহকারী কাম কম্পিউটার অপারেটর',
    'ল্যাব সহকারী',
    'অফিস সহায়ক',
    'নিরাপত্তা প্রহরী',
    'নৈশপ্রহরী',
    'আয়া',
    'পরিচ্ছন্নতাকর্মী',
  ],
};

function isAccountantDesignation(designation?: string | null): boolean {
  const clean = (designation ?? '').trim().toLowerCase();
  return clean === 'হিসাবরক্ষক' || clean.includes('accountant');
}

function shouldDefaultCreatePortalAccount(
  staffType: StaffType,
  designation: string,
  isFormerContext: boolean
): boolean {
  if (isFormerContext) return false;
  if (staffType === StaffType.TEACHER) return true;
  if (staffType === StaffType.OFFICER) {
    return isAccountantDesignation(designation);
  }
  return false;
}

function StaffField(props: React.ComponentProps<typeof FormField>) {
  return (
    <FormField
      labelClassName="text-[15px] font-semibold"
      hintClassName="text-xs"
      errorClassName="text-xs"
      {...props}
    />
  );
}

function buildDefaultValues(
  member: Staff | null,
  defaultType: StaffType,
  defaultStatus: StaffStatus = StaffStatus.ACTIVE
): StaffFormValues {
  if (member) {
    const presentAddress = splitStaffAddress(member.presentAddress);
    const permanentAddress = splitStaffAddress(member.permanentAddress);
    return {
      name: member.name,
      designation: member.designation,
      qualification: member.qualification ?? '',
      staffType: member.staffType,
      departmentId: member.departmentId ?? '',
      staffStructureId: member.staffStructureId ?? '',
      displayOrder: String(member.displayOrder ?? 0),
      employmentType: member.employmentType,
      isMpo: member.isMpo ?? false,
      mpoIndexNo: member.mpoIndexNo ?? '',
      phone: member.phone ?? '',
      email: member.email ?? '',
      nid: member.nid ?? '',
      joiningDate: member.joiningDate?.slice(0, 10) ?? '',
      status: member.status,
      leavingDate: member.leavingDate?.slice(0, 10) ?? '',
      gender: member.gender ?? '',
      dateOfBirth: member.dateOfBirth?.slice(0, 10) ?? '',
      bloodGroup: member.bloodGroup ?? '',
      religion: member.religion ?? '',
      fatherName: member.fatherName ?? '',
      motherName: member.motherName ?? '',
      emergencyContact: member.emergencyContact ?? '',
      presentVillage: presentAddress.village,
      presentPostOffice: presentAddress.postOffice,
      presentUpazila: presentAddress.upazila,
      presentDistrict: presentAddress.district,
      permanentVillage: permanentAddress.village,
      permanentPostOffice: permanentAddress.postOffice,
      permanentUpazila: permanentAddress.upazila,
      permanentDistrict: permanentAddress.district,
    };
  }

  return {
    name: '',
    designation: '',
    qualification: '',
    staffType: defaultType,
    departmentId: '',
    staffStructureId: '',
    displayOrder: '',
    employmentType: EmploymentType.PERMANENT,
    isMpo: false,
    mpoIndexNo: '',
    phone: '',
    email: '',
    nid: '',
    joiningDate: '',
    status: defaultStatus,
    leavingDate: '',
    gender: '',
    dateOfBirth: '',
    bloodGroup: '',
    religion: '',
    fatherName: '',
    motherName: '',
    emergencyContact: '',
    presentVillage: '',
    presentPostOffice: '',
    presentUpazila: '',
    presentDistrict: '',
    permanentVillage: '',
    permanentPostOffice: '',
    permanentUpazila: '',
    permanentDistrict: '',
  };
}

export function StaffFormModal({
  open,
  onClose,
  onSaved,
  member,
  defaultType,
  lockStaffType = false,
  defaultStatus = StaffStatus.ACTIVE,
  isFormerContext = false,
  teacherProfile = false,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: (isEdit: boolean) => void | Promise<void>;
  member: (Staff & { staffStructure?: { id: string; designation: string } | null }) | null;
  defaultType: StaffType;
  lockStaffType?: boolean;
  defaultStatus?: StaffStatus;
  isFormerContext?: boolean;
  teacherProfile?: boolean;
}) {
  const [createStaff, { isLoading: creating }] = useCreateStaffMutation();
  const [updateStaff, { isLoading: updating }] = useUpdateStaffMutation();
  const [updateOwnProfile, { isLoading: savingOwnProfile }] = useUpdateOwnTeacherProfileMutation();
  const { data: workspace, isLoading: loadingWorkspace } = useGetStaffWorkspaceQuery(
    undefined,
    {
      skip: !open,
    }
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isEdit = Boolean(member);
  const schema = useMemo(
    () => teacherProfile ? teacherProfileSchema : isEdit ? staffEditSchema : staffCreateSchema,
    [isEdit, teacherProfile]
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<StaffFormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: buildDefaultValues(member, defaultType, defaultStatus),
    mode: 'onChange',
    reValidateMode: 'onChange',
  });

  const [createAccount, setCreateAccount] = useState(
    shouldDefaultCreatePortalAccount(defaultType, '', isFormerContext)
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  // Free-text designation for posts outside the standard/approved list.
  const [isCustomDesignation, setIsCustomDesignation] = useState(false);

  const watchedStatus = watch('status');
  const watchedName = watch('name');
  const watchedStaffType = watch('staffType');
  const watchedDesignation = watch('designation');
  const watchedStructureId = watch('staffStructureId');

  const isTypeLocked = !isEdit && lockStaffType;
  const activeStaffType = (
    isTypeLocked ? defaultType : watchedStaffType
  ) as StaffType;
  const isStaffTypeChanged = Boolean(
    member && activeStaffType && activeStaffType !== member.staffType
  );
  const watchedIsMpo = watch('isMpo');
  const derivedPortalRole: 'TEACHER' | 'ACCOUNTANT' =
    activeStaffType === StaffType.TEACHER ? 'TEACHER' : 'ACCOUNTANT';

  const activeTypeKey =
    (activeStaffType as StaffType) in DEFAULT_DESIGNATIONS_BY_TYPE
      ? (activeStaffType as StaffType)
      : StaffType.TEACHER;

  const structureOptions = useMemo(() => {
    return (workspace?.staffStructures ?? []).filter(
      (st) =>
        st.staffType === activeTypeKey &&
        (st.isActive || st.id === member?.staffStructureId)
    );
  }, [workspace?.staffStructures, activeTypeKey, member?.staffStructureId]);

  const departmentOptions = useMemo(() => {
    return (workspace?.departments ?? []).filter(
      (dept) =>
        dept.status === 'ACTIVE' || dept.id === member?.departmentId
    );
  }, [workspace?.departments, member?.departmentId]);

  const designationOptions = useMemo(() => {
    const merged = new Set<string>();

    // Prefer active approved designations configured in DB StaffStructure first
    for (const st of structureOptions) {
      if (st.designation?.trim()) {
        merged.add(st.designation.trim());
      }
    }

    // Standard High School designations for the selected type
    for (const d of DEFAULT_DESIGNATIONS_BY_TYPE[activeTypeKey]) {
      merged.add(d);
    }

    // Preserve existing legacy DB designation when editing an existing record
    if (
      member &&
      member.staffType === activeTypeKey &&
      member.designation?.trim()
    ) {
      merged.add(member.designation.trim());
    }

    return Array.from(merged);
  }, [activeTypeKey, structureOptions, member]);

  useEffect(() => {
    if (!open) return;
    reset(buildDefaultValues(member, defaultType, defaultStatus));
    setPhotoFile(null);
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setRemovePhoto(false);
    setIsCustomDesignation(false);
    setCreateAccount(
      shouldDefaultCreatePortalAccount(
        defaultType,
        member?.designation ?? '',
        isFormerContext
      )
    );
  }, [open, member, defaultType, defaultStatus, isFormerContext, reset]);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const handleStaffTypeChange = (nextType: StaffType) => {
    setValue('staffType', nextType, { shouldValidate: true });
    const currentDesignation = getValues('designation');
    const nextStructures = (workspace?.staffStructures ?? []).filter(
      (s) => s.staffType === nextType && (s.isActive || s.id === member?.staffStructureId)
    );

    const validForNext = new Set<string>([
      ...(DEFAULT_DESIGNATIONS_BY_TYPE[nextType] ?? []),
      ...nextStructures.map((s) => s.designation.trim()),
      ...(member && member.staffType === nextType && member.designation
        ? [member.designation.trim()]
        : []),
    ]);

    // A custom (free-text) designation is valid for any staff type.
    const nextDesignation =
      currentDesignation &&
      (isCustomDesignation || validForNext.has(currentDesignation))
        ? currentDesignation
        : '';

    if (currentDesignation && !nextDesignation) {
      setValue('designation', '', { shouldValidate: false });
    }

    const matchingStructure = nextStructures.find(
      (s) => s.designation.trim() === nextDesignation.trim()
    );
    setValue('staffStructureId', matchingStructure?.id ?? '', {
      shouldValidate: false,
    });

    if (!member) {
      setCreateAccount(
        shouldDefaultCreatePortalAccount(
          nextType,
          nextDesignation,
          isFormerContext
        )
      );
    }
  };

  const handlePhotoFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (
      !['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(
        file.type
      )
    ) {
      toast.error('শুধুমাত্র JPG, PNG অথবা WebP ছবি আপলোড করুন।');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('ছবির সাইজ ৫ মেগাবাইটের কম হতে হবে।');
      return;
    }

    if (localPreview) URL.revokeObjectURL(localPreview);
    setPhotoFile(file);
    setLocalPreview(URL.createObjectURL(file));
    setRemovePhoto(false);
  };

  const handleRemovePhoto = () => {
    if (localPreview) URL.revokeObjectURL(localPreview);
    setPhotoFile(null);
    setLocalPreview(null);
    setRemovePhoto(true);
  };

  const photoPreviewUrl =
    localPreview ?? (removePhoto ? null : resolveStaffPhotoUrl(member?.photo));

  const onSubmit = async (values: StaffFormValues) => {
    const effectiveStaffType = isTypeLocked ? defaultType : values.staffType;
    const effectiveStatus = values.status;
    const isFormer = effectiveStatus !== StaffStatus.ACTIVE;

    const body = new FormData();
    body.append('name', values.name.trim());
    body.append('designation', values.designation.trim());
    body.append('staffType', effectiveStaffType);
    body.append('departmentId', values.departmentId.trim());
    body.append('employmentType', values.employmentType);
    body.append('status', effectiveStatus);

    const optionalFields: Array<[string, string]> = [
      ['staffStructureId', values.staffStructureId.trim()],
      ['mpoIndexNo', values.isMpo ? values.mpoIndexNo.trim() : ''],
      ['qualification', values.qualification.trim()],
      ['phone', values.phone.trim()],
      ['email', values.email.trim()],
      ['nid', values.nid.trim()],
      ['joiningDate', values.joiningDate],
      ['dateOfBirth', values.dateOfBirth],
      ['gender', values.gender],
      ['bloodGroup', values.bloodGroup],
      ['religion', values.religion],
      ['fatherName', values.fatherName.trim()],
      ['motherName', values.motherName.trim()],
      ['emergencyContact', values.emergencyContact.trim()],
      [
        'presentAddress',
        joinStaffAddress({
          village: values.presentVillage,
          postOffice: values.presentPostOffice,
          upazila: values.presentUpazila,
          district: values.presentDistrict,
        }),
      ],
      [
        'permanentAddress',
        joinStaffAddress({
          village: values.permanentVillage,
          postOffice: values.permanentPostOffice,
          upazila: values.permanentUpazila,
          district: values.permanentDistrict,
        }),
      ],
    ];

    for (const [field, val] of optionalFields) {
      if (member || val) {
        body.append(field, val);
      }
    }

    body.append('isMpo', String(values.isMpo));

    if (values.displayOrder.trim()) {
      body.append('displayOrder', values.displayOrder.trim());
    }

    if (member) {
      body.append('leavingDate', isFormer ? values.leavingDate : '');
      if (removePhoto && !photoFile) {
        body.append('removePhoto', 'true');
      }
    } else if (isFormer && values.leavingDate) {
      body.append('leavingDate', values.leavingDate);
    }

    if (photoFile) {
      body.append('file', photoFile);
    }

    if (teacherProfile && member) {
      const previous = buildDefaultValues(member, defaultType, defaultStatus);
      const unchanged = (field: keyof StaffFormValues) => values[field] === previous[field];
      for (const field of [...body.keys()]) {
        if (field === 'phone' || field === 'email') {
          body.delete(field);
        } else if (field === 'presentAddress' || field === 'permanentAddress') {
          const prefix = field === 'presentAddress' ? 'present' : 'permanent';
          if (['Village', 'PostOffice', 'Upazila', 'District'].every(
            (part) => unchanged(`${prefix}${part}` as keyof StaffFormValues),
          )) body.delete(field);
        } else if (field === 'mpoIndexNo') {
          if (unchanged('isMpo') && unchanged('mpoIndexNo')) body.delete(field);
        } else if (field === 'leavingDate') {
          if (unchanged('leavingDate') || (isFormer && !values.leavingDate && !unchanged('status'))) {
            body.delete(field);
          }
        } else if (field !== 'file' && field !== 'removePhoto' && unchanged(field as keyof StaffFormValues)) {
          body.delete(field);
        }
      }
      if (!unchanged('displayOrder') && !values.displayOrder) body.set('displayOrder', '0');
      if (body.keys().next().done) {
        toast.info('সংরক্ষণ করার মতো কোনো পরিবর্তন নেই।');
        return;
      }
    }

    if (!member) {
      const shouldCreateAccount =
        !isFormerContext &&
        effectiveStatus === StaffStatus.ACTIVE &&
        createAccount;
      body.append('createAccount', String(shouldCreateAccount));
      if (shouldCreateAccount) {
        body.append('portalRole', derivedPortalRole);
      }
    }

    try {
      if (member) {
        if (teacherProfile) {
          await updateOwnProfile(body).unwrap();
        } else {
          await updateStaff({ id: member.id, body }).unwrap();
        }
        toast.success('স্টাফের তথ্য সফলভাবে হালনাগাদ হয়েছে।');
        await Promise.resolve(onSaved?.(true));
      } else {
        await createStaff(body).unwrap();
        toast.success('নতুন স্টাফ সফলভাবে যুক্ত হয়েছে।');
        await Promise.resolve(onSaved?.(false));
      }
      onClose();
    } catch (err) {
      toast.error(
        errorMessage(
          err,
          member ? 'হালনাগাদ করা যায়নি।' : 'সংরক্ষণ করা যায়নি।'
        )
      );
    }
  };

  const modalTitle = teacherProfile
    ? 'আমার প্রোফাইল সম্পাদনা'
    : member
    ? 'স্টাফ প্রোফাইল সম্পাদনা'
    : isFormerContext
      ? 'প্রাক্তন শিক্ষক যুক্ত করুন'
      : lockStaffType
        ? `নতুন ${STAFF_TYPE_LABELS[defaultType]} যুক্ত করুন`
        : 'নতুন স্টাফ যুক্ত করুন';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      description={'প্রাতিষ্ঠানিক ও ব্যক্তিগত প্রয়োজনীয় তথ্য পূরণ করুন।'}
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {/* Top Profile Photo Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-surface-muted/30 p-3.5 sm:p-4">
          <div className="flex items-center gap-3.5">
            <div className="w-24 aspect-[7/9] rounded-none border-2 border-white bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-md ring-1 ring-border">
              {photoPreviewUrl ? (
                <img
                  src={photoPreviewUrl}
                  alt={watchedName || 'Staff photo'}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Camera className="w-6 h-6 text-muted-foreground" />
              )}
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                {'প্রোফাইল ছবি (ঐচ্ছিক)'}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {'পাসপোর্ট সাইজের পেশাদার ছবি (৩৫ × ৪৫ মিমি অনুপাত); JPG, PNG বা WebP, সর্বোচ্চ ৫ মেগাবাইট'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handlePhotoFileChange}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl"
            >
              <Upload className="w-4 h-4" />
              <span>
                {photoPreviewUrl ? 'ছবি পরিবর্তন করুন' : 'ছবি আপলোড করুন'}
              </span>
            </Button>

            {photoPreviewUrl && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleRemovePhoto}
                className="rounded-xl text-destructive hover:text-destructive"
              >
                <Trash2 className="w-4 h-4" />
                <span>{'মুছুন'}</span>
              </Button>
            )}
          </div>
        </div>

        {/* Section 1: Institutional Details */}
        <section className="rounded-2xl border border-border/80 bg-surface-muted/20 p-4 space-y-3.5">
          <div className="flex items-center gap-2 text-base font-bold text-primary border-b border-border/70 pb-2">
            <Briefcase className="w-4 h-4" aria-hidden="true" />
            <h3>{'১. প্রাতিষ্ঠানিক ও চাকরি সংক্রান্ত তথ্য'}</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <StaffField
              label={'পূর্ণ নাম'}
              required
              error={errors.name?.message}
            >
              <Input
                placeholder={'স্টাফের পূর্ণ নাম লিখুন'}
                className={fieldInputClass}
                aria-invalid={Boolean(errors.name)}
                {...register('name')}
              />
            </StaffField>

            <StaffField
              label={'স্টাফ আইডি'}
              hint={
                member
                  ? 'স্বয়ংক্রিয়ভাবে তৈরি; হাতে পরিবর্তন করা যায় না।'
                  : 'সংরক্ষণের পর ধরন অনুযায়ী স্বয়ংক্রিয়ভাবে তৈরি হবে।'
              }
            >
              <div className="h-10 px-3.5 rounded-xl border border-border/80 bg-surface-muted/50 text-sm font-semibold text-foreground flex items-center select-none font-mono">
                {member?.employeeId ||
                  (member
                    ? '—'
                    : `স্বয়ংক্রিয় (যেমন: ${STAFF_ID_PREFIX[activeStaffType] ?? 'T'}001)`)}
              </div>
            </StaffField>

            <StaffField
              label={'ধরন'}
              required
              error={errors.staffType?.message}
              hint={
                isStaffTypeChanged
                  ? `ধরন পরিবর্তন করলে স্টাফ আইডি পরিবর্তন হবে: ${member?.employeeId ?? '—'} এর বদলে নতুন ${STAFF_ID_PREFIX[activeStaffType]}… আইডি দেওয়া হবে।`
                  : undefined
              }
            >
              {isTypeLocked ? (
                <div className="h-10 px-3.5 rounded-xl border border-border/80 bg-surface-muted/50 text-sm font-semibold text-foreground flex items-center select-none">
                  {STAFF_TYPE_LABELS[defaultType]}
                </div>
              ) : (
                <Controller
                  name="staffType"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onChange={(event) =>
                        handleStaffTypeChange(event.target.value as StaffType)
                      }
                      triggerClassName={fieldSelectClass}
                    >
                      <option value={StaffType.TEACHER}>{'শিক্ষক'}</option>
                      <option value={StaffType.OFFICER}>{'কর্মকর্তা'}</option>
                      <option value={StaffType.EMPLOYEE}>{'কর্মচারী'}</option>
                    </Select>
                  )}
                />
              )}
            </StaffField>

            {(structureOptions.length > 0 || teacherProfile) && (
              <StaffField
                label={'অনুমোদিত পদ (জনবল কাঠামো)'}
                hint={'অনুমোদিত পদ নির্বাচন করলে পদবি ও সংশ্লিষ্ট বিভাগ স্বয়ংক্রিয়ভাবে যুক্ত হবে।'}
                error={errors.staffStructureId?.message}
              >
                <Controller
                  name="staffStructureId"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onChange={(event) => {
                        const nextId = event.target.value;
                        field.onChange(nextId);
                        const selectedStructure = structureOptions.find(
                          (st) => st.id === nextId
                        );
                        if (selectedStructure) {
                          setIsCustomDesignation(false);
                          setValue('designation', selectedStructure.designation, {
                            shouldValidate: true,
                          });
                          if (selectedStructure.departmentId) {
                            setValue('departmentId', selectedStructure.departmentId, {
                              shouldValidate: true,
                            });
                          }
                          if (!member) {
                            setCreateAccount(
                              shouldDefaultCreatePortalAccount(
                                activeStaffType,
                                selectedStructure.designation,
                                isFormerContext
                              )
                            );
                          }
                        }
                      }}
                      triggerClassName={fieldSelectClass}
                    >
                      <option value="">{'স্বাধীন / কাস্টম পদবি (লিংক ছাড়া)'}</option>
                      {member?.staffStructure && field.value === member.staffStructure.id &&
                        !structureOptions.some(({ id }) => id === field.value) && (
                          <option value={field.value}>{member.staffStructure.designation}</option>
                        )}
                      {structureOptions.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.designation}
                          {typeof st.totalPositions === 'number'
                            ? ` (${st.filledPositions ?? 0}/${st.totalPositions})`
                            : ''}
                        </option>
                      ))}
                    </Select>
                  )}
                />
              </StaffField>
            )}

            <StaffField
              label={'পদবি'}
              required
              error={
                isCustomDesignation ? undefined : errors.designation?.message
              }
            >
              <Controller
                name="designation"
                control={control}
                render={({ field }) => (
                  <Select
                    value={
                      isCustomDesignation ? CUSTOM_DESIGNATION_VALUE : field.value
                    }
                    onChange={(event) => {
                      if (event.target.value === CUSTOM_DESIGNATION_VALUE) {
                        setIsCustomDesignation(true);
                        field.onChange('');
                        setValue('staffStructureId', '', {
                          shouldValidate: false,
                        });
                        return;
                      }
                      setIsCustomDesignation(false);
                      const nextDesignation = event.target.value;
                      field.onChange(nextDesignation);

                      const matchedStructure =
                        structureOptions.find(
                          (st) =>
                            st.id === watchedStructureId &&
                            st.designation.trim() === nextDesignation.trim()
                        ) ??
                        structureOptions.find(
                          (st) =>
                            st.designation.trim() === nextDesignation.trim() &&
                            st.isActive
                        );

                      setValue('staffStructureId', matchedStructure?.id ?? '', {
                        shouldValidate: false,
                      });
                      if (
                        matchedStructure?.departmentId &&
                        !getValues('departmentId')
                      ) {
                        setValue('departmentId', matchedStructure.departmentId, {
                          shouldValidate: true,
                        });
                      }

                      if (!member) {
                        setCreateAccount(
                          shouldDefaultCreatePortalAccount(
                            activeStaffType,
                            nextDesignation,
                            isFormerContext
                          )
                        );
                      }
                    }}
                    triggerClassName={fieldSelectClass}
                  >
                    <option value="">{'পদবি নির্বাচন করুন'}</option>
                    {designationOptions.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                    <option value={CUSTOM_DESIGNATION_VALUE}>
                      {'অন্যান্য (নিজে লিখুন)'}
                    </option>
                  </Select>
                )}
              />
            </StaffField>

            {isCustomDesignation && (
              <StaffField
                label={'কাস্টম পদবি'}
                required
                hint={'তালিকার বাইরের পদ — এই স্টাফ নিজ ধরনের তালিকার শেষে দেখাবে।'}
                error={errors.designation?.message}
              >
                <Input
                  className={fieldInputClass}
                  placeholder={'যেমন: খণ্ডকালীন প্রশিক্ষক'}
                  maxLength={100}
                  autoFocus
                  aria-invalid={Boolean(errors.designation)}
                  {...register('designation')}
                />
              </StaffField>
            )}

            <StaffField
              label={'বিভাগ'}
              required
              error={errors.departmentId?.message}
            >
              <Controller
                name="departmentId"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    aria-invalid={Boolean(errors.departmentId)}
                    onChange={(event) => field.onChange(event.target.value)}
                    triggerClassName={fieldSelectClass}
                  >
                    <option value="">
                      {loadingWorkspace ? 'বিভাগ লোড হচ্ছে...' : 'বিভাগ নির্বাচন করুন'}
                    </option>
                    {member?.department && field.value === member.department.id &&
                      !departmentOptions.some(({ id }) => id === field.value) && (
                        <option value={field.value}>{member.department.name}</option>
                      )}
                    {departmentOptions.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </Select>
                )}
              />
            </StaffField>

            <StaffField
              label={'ওয়েবসাইট প্রদর্শন ক্রম (ঐচ্ছিক)'}
              hint={'ছোট সংখ্যা আগে দেখাবে; খালি রাখলে শেষে যুক্ত হবে।'}
              error={errors.displayOrder?.message}
            >
              <Input
                type="number"
                min={0}
                step={1}
                placeholder={'স্বয়ংক্রিয়'}
                className={fieldInputClass}
                aria-invalid={Boolean(errors.displayOrder)}
                {...register('displayOrder')}
              />
            </StaffField>

            <StaffField
              label={'নিয়োগের ধরন'}
              required
              error={errors.employmentType?.message}
            >
              <Controller
                name="employmentType"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onChange={(event) => field.onChange(event.target.value)}
                    triggerClassName={fieldSelectClass}
                  >
                    <option value={EmploymentType.PERMANENT}>{'স্থায়ী'}</option>
                    <option value={EmploymentType.PROBATIONARY}>
                      {'প্রবেশন'}
                    </option>
                    <option value={EmploymentType.CONTRACTUAL}>
                      {'চুক্তিভিত্তিক'}
                    </option>
                    <option value={EmploymentType.PART_TIME}>
                      {'খণ্ডকালীন'}
                    </option>
                  </Select>
                )}
              />
            </StaffField>

            <StaffField
              label={'এমপিও (MPO)'}
              hint={'সরকারি এমপিওভুক্ত হলে টিক দিন।'}
            >
              <label className="h-10 px-3.5 rounded-xl border border-border/80 bg-surface flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-primary rounded cursor-pointer"
                  {...register('isMpo')}
                />
                <span className="text-sm font-medium text-foreground">
                  {'এমপিওভুক্ত'}
                </span>
              </label>
            </StaffField>

            {(watchedIsMpo || teacherProfile) && (
              <StaffField
                label={'এমপিও ইনডেক্স নম্বর (ঐচ্ছিক)'}
                error={errors.mpoIndexNo?.message}
              >
                <Input
                  disabled={!watchedIsMpo}
                  placeholder={'এমপিও ইনডেক্স নম্বর লিখুন'}
                  className={fieldInputClass}
                  aria-invalid={Boolean(errors.mpoIndexNo)}
                  {...register('mpoIndexNo')}
                />
              </StaffField>
            )}

            <StaffField
              label={'শিক্ষাগত যোগ্যতা'}
              required={!teacherProfile}
              error={errors.qualification?.message}
            >
              <Input
                placeholder={'যেমন: M.Sc, B.Ed অথবা স্নাতকোত্তর, বি.এড'}
                className={fieldInputClass}
                aria-invalid={Boolean(errors.qualification)}
                {...register('qualification')}
              />
            </StaffField>

            <StaffField
              label={'যোগদানের তারিখ (ঐচ্ছিক)'}
              error={errors.joiningDate?.message}
            >
              <Input
                type="date"
                className={fieldInputClass}
                aria-invalid={Boolean(errors.joiningDate)}
                {...register('joiningDate')}
              />
            </StaffField>

            <StaffField
              label={'অবস্থা (Status) (ঐচ্ছিক)'}
              hint={teacherProfile ? 'কর্মরত ছাড়া অন্য অবস্থা সংরক্ষণ করলে পোর্টাল অ্যাক্সেস বন্ধ হবে।' : undefined}
              error={errors.status?.message}
            >
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onChange={(event) => field.onChange(event.target.value)}
                    triggerClassName={fieldSelectClass}
                  >
                    {(!isFormerContext || isEdit) && (
                      <option value={StaffStatus.ACTIVE}>
                        {'কর্মরত (Active)'}
                      </option>
                    )}
                    <option value={StaffStatus.RETIRED}>
                      {'অবসরপ্রাপ্ত (Retired)'}
                    </option>
                    <option value={StaffStatus.RESIGNED}>
                      {'পদত্যাগকৃত (Resigned)'}
                    </option>
                    <option value={StaffStatus.TRANSFERRED}>
                      {'বদলিজনিত (Transferred)'}
                    </option>
                    <option value={StaffStatus.TERMINATED}>
                      {'অব্যাহতিপ্রাপ্ত (Terminated)'}
                    </option>
                  </Select>
                )}
              />
            </StaffField>

            {(watchedStatus !== StaffStatus.ACTIVE || teacherProfile) && (
              <div className="sm:col-span-2">
                <StaffField
                  label={'বিদায় / অবসরের তারিখ (ঐচ্ছিক)'}
                  hint={'খালি রাখলে আজকের তারিখ স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে।'}
                  error={errors.leavingDate?.message}
                >
                  <Input
                    type="date"
                    disabled={watchedStatus === StaffStatus.ACTIVE}
                    className={fieldInputClass}
                    aria-invalid={Boolean(errors.leavingDate)}
                    {...register('leavingDate')}
                  />
                </StaffField>
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Personal & Identity Information */}
        <section className="rounded-2xl border border-border/80 bg-surface-muted/20 p-4 space-y-3.5">
          <div className="flex items-center gap-2 text-base font-bold text-primary border-b border-border/70 pb-2">
            <User className="w-4 h-4" aria-hidden="true" />
            <h3>{'২. ব্যক্তিগত ও পরিচয় সংক্রান্ত তথ্য'}</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <StaffField
              label={'জাতীয় পরিচয়পত্র (NID) (ঐচ্ছিক)'}
              error={errors.nid?.message}
            >
              <Input
                inputMode="numeric"
                maxLength={17}
                placeholder={'১০, ১৩ বা ১৭ সংখ্যার এনআইডি'}
                className={fieldInputClass}
                aria-invalid={Boolean(errors.nid)}
                {...register('nid', {
                  onChange: (e) => {
                    e.target.value = cleanDigits(e.target.value, 17);
                  },
                })}
              />
            </StaffField>

            <StaffField
              label={'জন্ম তারিখ (ঐচ্ছিক)'}
              error={errors.dateOfBirth?.message}
            >
              <Input
                type="date"
                className={fieldInputClass}
                aria-invalid={Boolean(errors.dateOfBirth)}
                {...register('dateOfBirth')}
              />
            </StaffField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <StaffField
              label={'লিঙ্গ (ঐচ্ছিক)'}
              error={errors.gender?.message}
            >
              <Controller
                name="gender"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onChange={(event) => field.onChange(event.target.value)}
                    triggerClassName={fieldSelectClass}
                  >
                    <option value="">{'নির্বাচন করুন'}</option>
                    <option value={Gender.MALE}>{'পুরুষ'}</option>
                    <option value={Gender.FEMALE}>{'নারী'}</option>
                    <option value={Gender.OTHER}>{'অন্যান্য'}</option>
                  </Select>
                )}
              />
            </StaffField>

            <StaffField
              label={'ধর্ম (ঐচ্ছিক)'}
              error={errors.religion?.message}
            >
              <Controller
                name="religion"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onChange={(event) => field.onChange(event.target.value)}
                    triggerClassName={fieldSelectClass}
                  >
                    <option value="">{'নির্বাচন করুন'}</option>
                    <option value={Religion.ISLAM}>{'ইসলাম'}</option>
                    <option value={Religion.HINDUISM}>{'হিন্দু'}</option>
                    <option value={Religion.CHRISTIANITY}>{'খ্রিস্টান'}</option>
                    <option value={Religion.BUDDHISM}>{'বৌদ্ধ'}</option>
                    <option value={Religion.OTHER}>{'অন্যান্য'}</option>
                  </Select>
                )}
              />
            </StaffField>

            <StaffField
              label={'রক্তের গ্রুপ (ঐচ্ছিক)'}
              error={errors.bloodGroup?.message}
            >
              <Controller
                name="bloodGroup"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onChange={(event) => field.onChange(event.target.value)}
                    triggerClassName={fieldSelectClass}
                  >
                    <option value="">{'নির্বাচন করুন'}</option>
                    {Object.values(BloodGroup).map((value) => (
                      <option key={value} value={value}>
                        {value
                          .replace('_POSITIVE', '+')
                          .replace('_NEGATIVE', '−')}
                      </option>
                    ))}
                  </Select>
                )}
              />
            </StaffField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <StaffField
              label={'পিতার নাম (ঐচ্ছিক)'}
              error={errors.fatherName?.message}
            >
              <Input
                placeholder={'পিতার নাম লিখুন'}
                className={fieldInputClass}
                aria-invalid={Boolean(errors.fatherName)}
                {...register('fatherName')}
              />
            </StaffField>

            <StaffField
              label={'মাতার নাম (ঐচ্ছিক)'}
              error={errors.motherName?.message}
            >
              <Input
                placeholder={'মাতার নাম লিখুন'}
                className={fieldInputClass}
                aria-invalid={Boolean(errors.motherName)}
                {...register('motherName')}
              />
            </StaffField>
          </div>
        </section>

        {/* Section 3: Contact & Address */}
        <section className="rounded-2xl border border-border/80 bg-surface-muted/20 p-4 space-y-3.5">
          <div className="flex items-center gap-2 text-base font-bold text-primary border-b border-border/70 pb-2">
            <Phone className="w-4 h-4" aria-hidden="true" />
            <h3>{'৩. যোগাযোগ ও ঠিকানা'}</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <StaffField
              label={'মোবাইল নম্বর'}
              hint={teacherProfile ? 'নম্বর পরিবর্তনের জন্য অ্যাডমিনের সঙ্গে যোগাযোগ করুন।' : undefined}
              required={!teacherProfile}
              error={errors.phone?.message}
            >
              <Input
                type="tel"
                readOnly={teacherProfile}
                inputMode="numeric"
                maxLength={11}
                placeholder={'017XXXXXXXX'}
                className={fieldInputClass}
                aria-invalid={Boolean(errors.phone)}
                {...register('phone', {
                  onChange: (e) => {
                    e.target.value = cleanDigits(e.target.value, 11);
                  },
                })}
              />
            </StaffField>

            <StaffField
              label={'ইমেইল (ঐচ্ছিক)'}
              hint={teacherProfile ? 'ইমেইল পরিবর্তনের জন্য অ্যাডমিনের সঙ্গে যোগাযোগ করুন।' : undefined}
              error={errors.email?.message}
            >
              <Input
                type="email"
                readOnly={teacherProfile}
                placeholder={'example@school.edu.bd'}
                className={fieldInputClass}
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
            </StaffField>

            <StaffField
              label={'জরুরি যোগাযোগ নম্বর (ঐচ্ছিক)'}
              error={errors.emergencyContact?.message}
            >
              <Input
                type="tel"
                inputMode="numeric"
                maxLength={11}
                placeholder={'018XXXXXXXX'}
                className={fieldInputClass}
                aria-invalid={Boolean(errors.emergencyContact)}
                {...register('emergencyContact', {
                  onChange: (e) => {
                    e.target.value = cleanDigits(e.target.value, 11);
                  },
                })}
              />
            </StaffField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-border/80 bg-surface/50 p-3 space-y-3">
              <h4 className="text-sm font-semibold text-foreground">
                {'বর্তমান ঠিকানা (ঐচ্ছিক)'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <StaffField label={'গ্রাম / রাস্তা'}>
                  <Input
                    placeholder={'গ্রাম বা রাস্তার নাম লিখুন'}
                    className={fieldInputClass}
                    {...register('presentVillage')}
                  />
                </StaffField>
                <StaffField label={'ডাকঘর'}>
                  <Input
                    placeholder={'ডাকঘরের নাম লিখুন'}
                    className={fieldInputClass}
                    {...register('presentPostOffice')}
                  />
                </StaffField>
                <StaffField label={'উপজেলা'}>
                  <Input
                    placeholder={'উপজেলার নাম লিখুন'}
                    className={fieldInputClass}
                    {...register('presentUpazila')}
                  />
                </StaffField>
                <StaffField label={'জেলা'}>
                  <Input
                    placeholder={'জেলার নাম লিখুন'}
                    className={fieldInputClass}
                    {...register('presentDistrict')}
                  />
                </StaffField>
              </div>
            </div>

            <div className="rounded-xl border border-border/80 bg-surface/50 p-3 space-y-3">
              <h4 className="text-sm font-semibold text-foreground">
                {'স্থায়ী ঠিকানা (ঐচ্ছিক)'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <StaffField label={'গ্রাম / রাস্তা'}>
                  <Input
                    placeholder={'গ্রাম বা রাস্তার নাম লিখুন'}
                    className={fieldInputClass}
                    {...register('permanentVillage')}
                  />
                </StaffField>
                <StaffField label={'ডাকঘর'}>
                  <Input
                    placeholder={'ডাকঘরের নাম লিখুন'}
                    className={fieldInputClass}
                    {...register('permanentPostOffice')}
                  />
                </StaffField>
                <StaffField label={'উপজেলা'}>
                  <Input
                    placeholder={'উপজেলার নাম লিখুন'}
                    className={fieldInputClass}
                    {...register('permanentUpazila')}
                  />
                </StaffField>
                <StaffField label={'জেলা'}>
                  <Input
                    placeholder={'জেলার নাম লিখুন'}
                    className={fieldInputClass}
                    {...register('permanentDistrict')}
                  />
                </StaffField>
              </div>
            </div>
          </div>
        </section>

        {!member && !isFormerContext && watchedStatus === StaffStatus.ACTIVE && (
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={createAccount}
                onChange={(e) => setCreateAccount(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-primary rounded cursor-pointer"
              />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {activeStaffType === StaffType.TEACHER
                    ? 'শিক্ষক পোর্টাল লগইন অ্যাকাউন্ট তৈরি করুন (পাসওয়ার্ড ছাড়াই)'
                    : activeStaffType === StaffType.OFFICER
                      ? isAccountantDesignation(watchedDesignation)
                        ? 'হিসাবরক্ষক পোর্টাল লগইন অ্যাকাউন্ট তৈরি করুন (পাসওয়ার্ড ছাড়াই)'
                        : 'হিসাবরক্ষক পোর্টাল লগইন অ্যাকাউন্ট তৈরি করুন (ঐচ্ছিক)'
                      : 'হিসাবরক্ষক পোর্টাল লগইন অ্যাকাউন্ট তৈরি করুন (ঐচ্ছিক)'}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  {activeStaffType === StaffType.EMPLOYEE
                    ? 'শুধুমাত্র হিসাব বা ফি আদায়ে সহায়তাকারী অফিস সহকারীর পোর্টাল লগইনের প্রয়োজন হলে এটি নির্বাচন করুন।'
                    : activeStaffType === StaffType.OFFICER &&
                        !isAccountantDesignation(watchedDesignation)
                      ? 'প্রশাসনিক কর্মকর্তা বা আইটি অফিসারের জন্য সাধারণত হিসাবরক্ষক পোর্টাল লাগে না; কেবল প্রয়োজন হলেই টিক দিন।'
                      : 'অ্যাডমিন থেকে কোনো পাসওয়ার্ড দিতে হবে না। প্রথমবার ইমেইল বা মোবাইল নম্বর দিয়ে লগইনের সময় তিনি নিজেই পাসওয়ার্ড সেট করতে পারবেন।'}
                </p>
              </div>
            </label>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-border">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">
            {'বাতিল'}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={creating || updating || savingOwnProfile}
            className="rounded-xl"
          >
            {creating || updating || savingOwnProfile
              ? 'সংরক্ষণ হচ্ছে...'
              : member
                ? 'হালনাগাদ করুন'
                : 'সংরক্ষণ করুন'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
