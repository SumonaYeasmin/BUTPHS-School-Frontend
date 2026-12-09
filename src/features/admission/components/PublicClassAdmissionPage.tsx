'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Printer,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  useGetPublicAdmissionCatalogQuery,
  useSubmitAdmissionApplicationMutation,
} from '@/src/features/admission/api/admission.api';
import { getEnumMeta } from '@/src/lib/constants/enums';
import { Gender, Religion } from '@/src/types/enums';
import { formatDateLong } from '@/src/lib/formatters';
import {
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  SchoolEmblem,
} from '@/src/components/shared/Feedback';
import { Button, Card, Input, Select } from '@/src/components/ui/primitives';
import { PrintableAdmissionAdmitCard } from '@/src/components/print/PrintDocuments';
import type { AdmissionType, OnlineAdmissionApplication } from '@/src/types/proposed/future';
import {
  cn,
  printDocumentNode,
  type CertificatePrintPayload,
} from '@/src/lib/utils/cn';
import { exportNodeToA4Pdf } from '@/src/lib/utils/pdfExport';
import {
  ADMISSION_TYPE_META,
  BD_BIRTH_CERT_REGEX,
  checkDuplicateIdentity,
  cleanDecimalInput,
  cleanNumericInput,
  formatStructuredAddress,
  getClassAdmissionRules,
  shouldShowBoardRegistration,
  getOptionalSubjectsForClassGroup,
  getRequiredDocumentChecklist,
  gpaToLetterGrade,
  toBlockLetters,
} from '../rules';
import type { UnifiedAdmissionFormValues } from '../schema';
import {
  buildDefaultAdmissionValues,
  toPublicAdmissionPayload,
} from '../mappers';
import {
  AdmissionFormPreviewSheet,
  buildAdmissionFormPrintData,
} from './AdmissionFormPreviewSheet';
import {
  buildPublicMinimalAdmissionSchema,
  normalizePublicAdmissionCatalog,
  resolveAdmissionClassByKey,
} from './publicAdmissionUtils';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB

function getPrevExamYearLabel(numericClass: number): string {
  if (numericClass <= 6) return '৫ম শ্রেণি পাসের সন';
  if (numericClass === 7) return '৬ষ্ঠ শ্রেণি পাসের সন';
  if (numericClass === 8) return '৭ম শ্রেণি পাসের সন';
  if (numericClass === 9) return '৮ম শ্রেণি পাসের সন';
  return '৯ম শ্রেণি বার্ষিক পরীক্ষার সন';
}

function SectionHeadingRow({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="space-y-1">
      <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
        {title}
      </h2>
      {subtitle && (
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}

const sheetInputClass =
  'h-10 sm:h-11 text-sm sm:text-[15px] placeholder:text-xs sm:placeholder:text-[13px] placeholder:text-muted-foreground/55 placeholder:font-normal placeholder:normal-case placeholder:tracking-normal';

const sheetSelectTriggerClass =
  'h-10 sm:h-11 text-sm sm:text-[15px] font-normal';

function SheetField({
  label,
  required,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('flex flex-col space-y-1.5 sm:space-y-2 min-w-0', className)}>
      <label className="block text-sm sm:text-base font-semibold text-foreground leading-snug">
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </label>
      {children}
      {hint && !error && (
        <p className="text-xs text-muted-foreground leading-snug">{hint}</p>
      )}
      {error && (
        <p className="text-xs sm:text-[13px] text-destructive font-medium leading-snug">
          {error}
        </p>
      )}
    </div>
  );
}

interface PublicClassAdmissionPageProps {
  classKey: string;
}

export function PublicClassAdmissionPage({ classKey }: PublicClassAdmissionPageProps) {
  const { data: catalogData, isLoading, isError, refetch } = useGetPublicAdmissionCatalogQuery();

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto p-6">
        <LoadingSkeleton />
      </div>
    );
  }

  if (isError || !catalogData) {
    return (
      <div className="max-w-[1440px] mx-auto p-6">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const { db, schoolProfile, activeClasses, openClassIdSet } =
    normalizePublicAdmissionCatalog(catalogData);
  const admissionContent = db.admissionContent ?? {};
  const cycleStatus = admissionContent.admissionStatus ?? 'CLOSED';
  const selectedClass = resolveAdmissionClassByKey(activeClasses, classKey);

  if (cycleStatus !== 'OPEN' || !selectedClass || !openClassIdSet.has(selectedClass.id)) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6">
        <PageHeader
          title="অনলাইন ভর্তি আবেদন"
          description={[admissionContent.schoolNameBn, admissionContent.academicSession]
            .filter(Boolean)
            .join(' · ')}
        />
        <Card className="p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-bold text-foreground">
            {cycleStatus !== 'OPEN'
              ? 'বর্তমানে অনলাইন ভর্তি আবেদন বন্ধ রয়েছে'
              : !selectedClass
                ? 'নির্বাচিত শ্রেণিটি খুঁজে পাওয়া যায়নি'
                : `${selectedClass.nameBn}-এ বর্তমানে অনলাইন আবেদন বন্ধ রয়েছে`}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            অনুগ্রহ করে শ্রেণি নির্বাচন পেজে ফিরে গিয়ে বর্তমানে উন্মুক্ত শ্রেণি থেকে আবেদন করুন।
          </p>
          <div className="pt-2">
            <Link href="/admission/apply">
              <Button variant="primary">
                <ArrowLeft className="w-4 h-4" />
                {'শ্রেণি নির্বাচন পেজে ফিরে যান'}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <ClassSpecificAdmissionFlow
      key={selectedClass.id}
      db={db}
      schoolProfile={schoolProfile}
      selectedClass={selectedClass}
    />
  );
}

function ClassSpecificAdmissionFlow({
  db,
  schoolProfile,
  selectedClass,
}: {
  db: ReturnType<typeof normalizePublicAdmissionCatalog>['db'];
  schoolProfile: ReturnType<typeof normalizePublicAdmissionCatalog>['schoolProfile'];
  selectedClass: NonNullable<ReturnType<typeof resolveAdmissionClassByKey>>;
}) {
  const [stage, setStage] = useState<'form' | 'preview'>('form');
  const [showMobileA4Preview, setShowMobileA4Preview] = useState(false);
  const [submittedApp, setSubmittedApp] = useState<OnlineAdmissionApplication | null>(null);
  const [docTab, setDocTab] = useState<'form' | 'admit'>('form');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [declarationError, setDeclarationError] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const photoBoxBtnRef = useRef<HTMLButtonElement | null>(null);
  const submittedDocRef = useRef<HTMLDivElement | null>(null);

  const [submitPublicApp, { isLoading: submitting }] = useSubmitAdmissionApplicationMutation();

  const admissionContent = db.admissionContent ?? {};
  const numericClass = selectedClass.numericValue;
  const rules = useMemo(() => getClassAdmissionRules(numericClass), [numericClass]);

  const baseDefaults = useMemo(() => {
    const base = buildDefaultAdmissionValues(db, 'public');
    const defaultGroup = rules.requiresGroup ? db.academicGroups[0]?.id || '' : '';
    const defaultOptionals =
      rules.requiresOptionalSubject && defaultGroup
        ? getOptionalSubjectsForClassGroup(db, selectedClass.id, defaultGroup, base.academicYearId)
        : [];

    return {
      ...base,
      targetClassId: selectedClass.id,
      admissionType: rules.defaultAdmissionType,
      previousClass: rules.defaultPreviousClassBn,
      targetGroupId: defaultGroup,
      optionalClassSubjectId: defaultOptionals[0]?.classSubjectId ?? '',
      boardRegistrationSession: numericClass === 10 ? '2025-26' : '',
      fatherAlive: true,
      motherAlive: true,
      primaryGuardianType: 'FATHER' as const,
      sameAsPermanent: true,
      declarationAccepted: false,
    };
  }, [db, selectedClass.id, numericClass, rules]);

  const initialOptionalChoices = useMemo(() => {
    if (!rules.requiresOptionalSubject) return [];
    return getOptionalSubjectsForClassGroup(
      db,
      selectedClass.id,
      baseDefaults.targetGroupId || null,
      baseDefaults.academicYearId
    );
  }, [
    db,
    rules.requiresOptionalSubject,
    selectedClass.id,
    baseDefaults.targetGroupId,
    baseDefaults.academicYearId,
  ]);

  const [hasOptionalChoices, setHasOptionalChoices] = useState<boolean>(
    initialOptionalChoices.length > 0
  );

  const schema = useMemo(
    () => buildPublicMinimalAdmissionSchema(selectedClass, hasOptionalChoices),
    [selectedClass, hasOptionalChoices]
  );

  const form = useForm<UnifiedAdmissionFormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: baseDefaults,
    mode: 'onBlur',
  });

  const {
    register,
    watch,
    setValue,
    trigger,
    getValues,
    formState: { errors },
  } = form;

  const values = watch();
  const targetGroupId = watch('targetGroupId');
  const admissionType = watch('admissionType');
  const photoPreview = watch('photoPreview');
  const dateOfBirth = watch('dateOfBirth');
  const birthCertificateNo = watch('birthCertificateNo');
  const boardRegistrationNo = watch('boardRegistrationNo');
  const prevExamGpa = watch('prevExamGpa');
  const declarationAccepted = watch('declarationAccepted');

  const optionalSubjects = useMemo(() => {
    if (!rules.requiresOptionalSubject) return [];
    return getOptionalSubjectsForClassGroup(
      db,
      selectedClass.id,
      targetGroupId || null,
      baseDefaults.academicYearId
    );
  }, [db, rules.requiresOptionalSubject, selectedClass.id, targetGroupId, baseDefaults.academicYearId]);

  useEffect(() => {
    setHasOptionalChoices(optionalSubjects.length > 0);
    if (rules.requiresOptionalSubject && optionalSubjects.length > 0) {
      const currentOpt = getValues('optionalClassSubjectId');
      const stillValid = optionalSubjects.some((o) => o.classSubjectId === currentOpt);
      if (!stillValid) {
        setValue('optionalClassSubjectId', optionalSubjects[0].classSubjectId, {
          shouldValidate: false,
        });
      }
    }
  }, [optionalSubjects, rules.requiresOptionalSubject, getValues, setValue]);

  useEffect(() => {
    const onPopState = () => {
      if (stage === 'preview') {
        setStage('form');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [stage]);

  const duplicates = useMemo(
    () =>
      checkDuplicateIdentity(db, {
        birthCertificateNo,
        boardRegistrationNo,
      }),
    [db, birthCertificateNo, boardRegistrationNo]
  );

  const dobYear = dateOfBirth ? dateOfBirth.slice(0, 4) : '';
  const certYear = birthCertificateNo.length >= 4 ? birthCertificateNo.slice(0, 4) : '';
  const bdrisMatch =
    Boolean(dobYear) && BD_BIRTH_CERT_REGEX.test(birthCertificateNo) && dobYear === certYear;

  const showBoardRegFields = shouldShowBoardRegistration(
    numericClass,
    admissionType,
  );
  const showTcField = admissionType === 'TRANSFER' && numericClass >= 7;
  const derivedGrade = gpaToLetterGrade(prevExamGpa);

  const schoolNameBn =
    admissionContent.schoolNameBn || 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়';
  const schoolNameEn =
    admissionContent.schoolNameEn || 'BIJHARI UPASHI T.P. HIGH SCHOOL';
  const schoolAddress =
    admissionContent.schoolAddress || schoolProfile.address || 'উপসী, নড়িয়া, শরীয়তপুর';
  const eiin = admissionContent.eiin || schoolProfile.eiin || '113585';
  const academicSession = admissionContent.academicSession || '২০২৭';

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('শুধুমাত্র JPG, PNG অথবা WebP ফরম্যাটের ছবি আপলোড করুন।');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error('ছবির আকার সর্বোচ্চ ২ মেগাবাইট (2MB) হতে পারবে।');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setValue('photoPreview', reader.result, { shouldValidate: true });
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleAdmissionTypeChange = (nextType: AdmissionType) => {
    setValue('admissionType', nextType, { shouldValidate: true });
    if (nextType === 'READMISSION' && !getValues('previousSchoolName').trim()) {
      setValue('previousSchoolName', schoolNameBn, { shouldValidate: true });
    }
    if (nextType !== 'TRANSFER') {
      setValue('transferCertificateNo', '');
    }
  };

  const handleProceedToPreview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (duplicates.birthCertConflict) {
      toast.error(duplicates.birthCertConflict);
      return;
    }
    if (duplicates.boardRegConflict) {
      toast.error(duplicates.boardRegConflict);
      return;
    }

    const valid = await trigger(undefined, { shouldFocus: true });
    if (!valid) {
      if (!getValues('photoPreview')) {
        photoBoxBtnRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        photoBoxBtnRef.current?.focus();
      }
      toast.error('চিহ্নিত আবশ্যক ঘরগুলো সঠিকভাবে পূরণ করুন।');
      return;
    }

    const addr = getValues('permanentAddressParts');
    setValue('presentAddressParts', { ...addr });
    setValue('sameAsPermanent', true);

    setDeclarationError(null);
    setStage('preview');
    if (typeof window !== 'undefined') {
      window.history.pushState({ admissionPreview: true }, '');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleReturnToEdit = () => {
    setStage('form');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleFinalSubmit = async () => {
    if (!getValues('declarationAccepted')) {
      const msg = 'আবেদন জমা দেওয়ার পূর্বে অঙ্গীকারনামায় টিক চিহ্ন দিন।';
      setDeclarationError(msg);
      toast.error(msg);
      return;
    }
    setDeclarationError(null);

    try {
      const currentValues = getValues();
      const payload = toPublicAdmissionPayload(
        {
          ...currentValues,
          sameAsPermanent: true,
          presentAddressParts: { ...currentValues.permanentAddressParts },
        },
        db
      );
      const created = await submitPublicApp(payload).unwrap();
      toast.success(`আবেদন সফলভাবে গৃহীত হয়েছে। আবেদন নম্বর: ${created.applicationNumber}`);
      setSubmittedApp(created);
      setDocTab('form');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err: unknown) {
      const apiMsg =
        (err as { data?: { message?: string | string[] } })?.data?.message;
      const msg = Array.isArray(apiMsg)
        ? apiMsg[0]
        : apiMsg || 'আবেদন জমা দিতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।';
      toast.error(msg);
    }
  };

  // ==================== STAGE 4: POST-SUBMIT RECEIPT & PRINTABLE A4 COPY ====================
  if (submittedApp) {
    const grp = db.academicGroups.find((g) => g.id === submittedApp.targetGroupId);
    const submittedValues = buildDefaultAdmissionValues(db, 'public', undefined, submittedApp);
    const submittedMeta = {
      applicationNumber: submittedApp.applicationNumber,
      submittedAt: submittedApp.submittedAt,
      admissionTestRoll: submittedApp.admissionTestRoll,
      admissionTestDate:
        submittedApp.admissionTestDate ?? admissionContent.admissionTestDate ?? undefined,
    };
    const docTitle =
      docTab === 'form'
        ? `BUTPHS-Admission-Form-${submittedApp.applicationNumber}`
        : `BUTPHS-Admit-Card-${submittedApp.applicationNumber}`;

    const fallbackPayload: CertificatePrintPayload =
      docTab === 'form'
        ? {
            kind: 'ADMISSION_FORM',
            data: buildAdmissionFormPrintData(submittedValues, db, 'public', submittedMeta),
          }
        : {
            kind: 'ADMIT_CARD',
            school: schoolProfile,
            application: {
              ...submittedApp,
              admissionTestDate:
                submittedApp.admissionTestDate ??
                admissionContent.admissionTestDate ??
                undefined,
            },
            targetClassName: selectedClass.nameBn ?? '',
            groupName: grp ? grp.nameBn : null,
          };

    const handlePrint = () => {
      printDocumentNode(submittedDocRef.current, docTitle, fallbackPayload);
    };

    const handleDownloadPdf = async () => {
      if (downloadingPdf) return;
      setDownloadingPdf(true);
      try {
        const ok = await exportNodeToA4Pdf(submittedDocRef.current, docTitle);
        if (ok) {
          toast.success('A4 পিডিএফ (PDF) সফলভাবে ডাউনলোড হয়েছে।');
        }
      } catch {
        toast.error(
          'পিডিএফ তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে প্রিন্ট বাটন থেকে Save as PDF ব্যবহার করুন।'
        );
      } finally {
        setDownloadingPdf(false);
      }
    };

    return (
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <PageHeader
          title="অনলাইন ভর্তি আবেদন গৃহীত হয়েছে"
          description={`আবেদন নম্বর: ${submittedApp.applicationNumber} · আবেদনপত্র ও প্রবেশপত্র প্রিন্ট বা PDF ডাউনলোড করে সংরক্ষণ করুন।`}
        />

        <div className="p-4 sm:p-5 rounded-2xl border border-primary/30 bg-primary/5 no-print space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-base font-bold text-primary flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>অনলাইন ভর্তি আবেদন সফলভাবে জমা হয়েছে</span>
              </p>
              <p className="text-sm text-muted-foreground">
                আবেদন নম্বর সংরক্ষণ করুন:{' '}
                <strong className="font-mono text-foreground">
                  {submittedApp.applicationNumber}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" onClick={handlePrint}>
                <Printer className="w-4 h-4" />
                {'প্রিন্ট করুন'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={downloadingPdf}
                onClick={handleDownloadPdf}
              >
                {downloadingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {downloadingPdf ? 'PDF তৈরি হচ্ছে...' : 'PDF ডাউনলোড'}
              </Button>
              <Link href="/admission/status">
                <Button variant="outline" size="sm">
                  {'অবস্থা যাচাই'}
                </Button>
              </Link>
              <Link href="/admission/apply">
                <Button variant="ghost" size="sm">
                  {'নতুন আবেদন'}
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex flex-col sm:inline-flex sm:flex-row border border-border rounded-xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-border bg-surface text-sm">
            <button
              type="button"
              onClick={() => setDocTab('form')}
              className={`px-3.5 py-2 font-medium transition-colors cursor-pointer text-left sm:text-center ${
                docTab === 'form'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-surface-muted/60'
              }`}
            >
              পূর্ণাঙ্গ আবেদনপত্র
            </button>
            <button
              type="button"
              onClick={() => setDocTab('admit')}
              className={`px-3.5 py-2 font-medium transition-colors cursor-pointer text-left sm:text-center ${
                docTab === 'admit'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-surface-muted/60'
              }`}
            >
              ভর্তি পরীক্ষার প্রবেশপত্র
            </button>
          </div>
        </div>

        <div
          ref={submittedDocRef}
          className="rounded-2xl border border-border bg-surface-muted/40 p-3 sm:p-6 overflow-hidden"
        >
          {docTab === 'form' ? (
            <AdmissionFormPreviewSheet
              values={submittedValues}
              db={db}
              mode="public"
              submittedMeta={submittedMeta}
            />
          ) : (
            <div className="w-full overflow-x-auto">
              <PrintableAdmissionAdmitCard
                school={schoolProfile}
                application={{
                  ...submittedApp,
                  admissionTestDate:
                    submittedApp.admissionTestDate ??
                    admissionContent.admissionTestDate ??
                    undefined,
                }}
                targetClassName={selectedClass.nameBn ?? ''}
                groupName={grp ? grp.nameBn : null}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== STAGE 3: DEDICATED PREVIEW & CONFIRMATION PAGE ====================
  if (stage === 'preview') {
    const checklist = getRequiredDocumentChecklist(numericClass, admissionType, false);
    const selectedGroupObj = db.academicGroups.find((g) => g.id === values.targetGroupId);
    const selectedOptionalObj = optionalSubjects.find(
      (o) => o.classSubjectId === values.optionalClassSubjectId
    );
    const formattedAddress = formatStructuredAddress(values.permanentAddressParts);

    return (
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReturnToEdit}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>ফর্মে ফিরে সংশোধন করুন</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold">
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-3 py-1 text-secondary">
              <Check className="w-3.5 h-3.5" />
              <span>{selectedClass.nameBn}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-3 py-1 text-secondary">
              <Check className="w-3.5 h-3.5" />
              <span>ফরম পূরণ</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3.5 py-1 text-primary-foreground">
              <span>তথ্য যাচাই ও চূড়ান্ত জমা</span>
            </span>
          </div>
        </div>

        <PageHeader
          title={`আবেদনের তথ্য যাচাই — ${selectedClass.nameBn}`}
          description="চূড়ান্ত জমা দেওয়ার পূর্বে প্রদত্ত সকল তথ্য ভালোভাবে মিলিয়ে নিন।"
          actions={
            <Button variant="outline" size="sm" onClick={handleReturnToEdit}>
              <Pencil className="w-4 h-4" />
              {'তথ্য সংশোধন করুন'}
            </Button>
          }
        />

        {/* Mobile-First Responsive Summary Card (100% readable on phones without horizontal scrolling) */}
        <Card className="md:hidden p-4 sm:p-5 space-y-4 divide-y divide-border/80">
          <div className="flex items-center gap-3.5 pb-1">
            {values.photoPreview && (
              <img
                src={values.photoPreview}
                alt={values.studentNameBn}
                className="w-16 h-20 rounded-xl object-cover border border-border shrink-0"
              />
            )}
            <div className="min-w-0 space-y-0.5">
              <span className="inline-block rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                {selectedClass.nameBn} · {ADMISSION_TYPE_META[admissionType].bn}
              </span>
              <h3 className="text-base font-bold text-foreground truncate">
                {values.studentNameBn}
              </h3>
              <p className="text-xs font-medium text-muted-foreground truncate">
                {values.studentNameEn}
              </p>
            </div>
          </div>

          <dl className="pt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">জন্ম তারিখ ও নিবন্ধন নং</dt>
              <dd className="font-medium text-foreground tabular-nums">
                {values.dateOfBirth ? formatDateLong(values.dateOfBirth, 'bn') : '—'} ·{' '}
                {values.birthCertificateNo}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">লিঙ্গ ও ধর্ম</dt>
              <dd className="font-medium text-foreground">
                {getEnumMeta('Gender', values.gender).bn} ·{' '}
                {getEnumMeta('Religion', values.religion).bn}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">পিতার নাম</dt>
              <dd className="font-medium text-foreground">
                {values.fatherNameBn} ({values.fatherNameEn})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">মাতার নাম</dt>
              <dd className="font-medium text-foreground">
                {values.motherNameBn} ({values.motherNameEn})
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted-foreground">বর্তমান ঠিকানা</dt>
              <dd className="font-medium text-foreground">{formattedAddress || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">অভিভাবকের মোবাইল নম্বর</dt>
              <dd className="font-medium text-foreground font-mono tabular-nums">
                {values.fatherPhone}
              </dd>
            </div>
            {rules.requiresGroup && (
              <div>
                <dt className="text-xs text-muted-foreground">বিভাগ ও ৪র্থ বিষয়</dt>
                <dd className="font-medium text-foreground">
                  {selectedGroupObj?.nameBn || '—'}
                  {selectedOptionalObj ? ` · ${selectedOptionalObj.nameBn}` : ''}
                </dd>
              </div>
            )}
            {values.previousSchoolName && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">পূর্ববর্তী বিদ্যালয়</dt>
                <dd className="font-medium text-foreground">{values.previousSchoolName}</dd>
              </div>
            )}
          </dl>

          <div className="pt-3">
            <button
              type="button"
              onClick={() => setShowMobileA4Preview((v) => !v)}
              className="w-full inline-flex items-center justify-between rounded-xl border border-border bg-surface-muted/40 px-3.5 py-2.5 text-xs font-semibold text-foreground cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-primary" />
                <span>পূর্ণাঙ্গ মুদ্রিত ফরম প্রিভিউ দেখুন</span>
              </span>
              <ChevronDown
                className={cn(
                  'w-4 h-4 text-muted-foreground transition-transform',
                  showMobileA4Preview && 'rotate-180'
                )}
              />
            </button>
          </div>
        </Card>

        {/* Full Official A4 Preview (Always visible on md+, toggleable on mobile) */}
        <div
          className={cn(
            'rounded-2xl border border-border bg-surface-muted/35 p-3 sm:p-6 overflow-hidden',
            !showMobileA4Preview && 'hidden md:block'
          )}
        >
          <AdmissionFormPreviewSheet
            values={{
              ...values,
              sameAsPermanent: true,
              presentAddressParts: { ...values.permanentAddressParts },
            }}
            db={db}
            mode="public"
            onEditForm={handleReturnToEdit}
          />
        </div>

        <Card className="p-5 sm:p-6 space-y-5 divide-y divide-border/80">
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-foreground">
              চূড়ান্ত ভর্তির সময় বিদ্যালয় অফিসে জমাদানের আবশ্যক কাগজপত্র:
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-foreground/90">
              {checklist.map((item) => (
                <li key={item.key} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                  <span>{item.labelBn}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-5 space-y-3">
            <p className="text-base font-bold text-foreground">অঙ্গীকারনামা</p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {admissionContent.declarationText ||
                'আমি এই মর্মে অঙ্গীকার করছি যে, উপরে প্রদত্ত সকল তথ্য জন্ম নিবন্ধন ও জাতীয় পরিচয়পত্র অনুযায়ী সম্পূর্ণ সত্য ও নির্ভুল। ভর্তির পর প্রতিষ্ঠানের প্রচলিত ও ভবিষ্যতে প্রণীত যাবতীয় নিয়ম-কানুন ও শৃঙ্খলা মেনে চলতে বাধ্য থাকব।'}
            </p>

            <label className="flex items-start gap-3 pt-1 text-sm sm:text-base font-semibold text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={declarationAccepted}
                onChange={(e) => {
                  setValue('declarationAccepted', e.target.checked);
                  if (e.target.checked) setDeclarationError(null);
                }}
                className="w-4 h-4 mt-1 rounded accent-primary shrink-0"
              />
              <span>
                আমি প্রদত্ত সকল তথ্য যাচাই করেছি এবং উপরের অঙ্গীকারনামায় সম্মতি প্রদান করছি।
              </span>
            </label>

            {declarationError && (
              <p className="text-sm font-medium text-destructive">{declarationError}</p>
            )}
          </div>
        </Card>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={handleReturnToEdit}
            className="w-full sm:w-auto"
          >
            <ArrowLeft className="w-4 h-4" />
            {'ফর্মে ফিরে সংশোধন করুন'}
          </Button>

          <Button
            type="button"
            variant="primary"
            disabled={submitting}
            onClick={handleFinalSubmit}
            className="w-full sm:w-auto sm:min-w-[240px]"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>আবেদন জমা হচ্ছে...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>চূড়ান্ত আবেদন জমা দিন</span>
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  // ==================== STAGE 2: SINGLE UNIFIED INSTITUTIONAL FORM SHEET ====================
  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-4">
      {/* Top Navigation & Stage Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <Link
          href="/admission/apply"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>শ্রেণি পরিবর্তন করুন</span>
        </Link>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold">
          <Link
            href="/admission/apply"
            className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-2.5 sm:px-3 py-1 text-secondary hover:bg-secondary/15"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{selectedClass.nameBn}</span>
          </Link>
          <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-primary-foreground">
            <span>আবেদন ফরম পূরণ</span>
          </span>
          <span className="hidden sm:inline-flex items-center rounded-full bg-surface-muted px-3 py-1 text-muted-foreground">
            <span>তথ্য যাচাই ও জমা</span>
          </span>
        </div>
      </div>

      {/* Unified Admission Application Form Sheet */}
      <form
        onSubmit={handleProceedToPreview}
        noValidate
        className="rounded-2xl border border-border bg-surface shadow-xs overflow-hidden"
      >
        {/* Official Form Header + Passport Photo Frame */}
        <div className="border-b-2 border-border bg-gradient-to-b from-primary/[0.03] to-transparent px-4 sm:px-8 py-5 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
              <div className="shrink-0 pt-0.5 sm:pt-0">
                <SchoolEmblem size={56} className="ring-0 bg-transparent p-0" />
              </div>

              <div className="min-w-0 space-y-1">
                <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground leading-snug">
                  {schoolNameBn}
                </h1>
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {schoolNameEn}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground tabular-nums">
                  {schoolAddress} · EIIN: {eiin}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1.5">
                  <span className="inline-flex items-center rounded-lg bg-primary px-2.5 py-1 text-xs sm:text-sm font-bold text-primary-foreground">
                    ভর্তির আবেদন ফরম
                  </span>
                  <span className="inline-flex items-center rounded-lg border border-border bg-surface px-2.5 py-1 text-xs sm:text-sm font-semibold text-foreground">
                    শ্রেণি: <strong className="ml-1 text-primary">{selectedClass.nameBn}</strong>
                  </span>
                  <span className="inline-flex items-center rounded-lg border border-border bg-surface px-2.5 py-1 text-xs sm:text-sm font-semibold text-foreground tabular-nums">
                    শিক্ষাবর্ষ: <strong className="ml-1">{academicSession}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Passport Photo Upload Box */}
            <div className="flex sm:flex-col items-center gap-3.5 sm:gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/60 shrink-0">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handlePhotoUpload}
              />
              <button
                ref={photoBoxBtnRef}
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className={cn(
                  'group relative w-[92px] h-[110px] sm:w-[98px] sm:h-[116px] rounded-xl border-2 border-dashed overflow-hidden flex flex-col items-center justify-center text-center transition-colors cursor-pointer bg-surface shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  errors.photoPreview
                    ? 'border-destructive bg-destructive/[0.03]'
                    : photoPreview
                      ? 'border-primary/40 border-solid'
                      : 'border-border hover:border-primary/60 hover:bg-surface-muted/40'
                )}
                aria-label="শিক্ষার্থীর পাসপোর্ট সাইজ ছবি আপলোড করুন"
              >
                {photoPreview ? (
                  <>
                    <img
                      src={photoPreview}
                      alt="শিক্ষার্থীর ছবি"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-black/65 py-1 text-[10px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                      পরিবর্তন করুন
                    </span>
                  </>
                ) : (
                  <div className="px-2 space-y-1 text-muted-foreground group-hover:text-primary transition-colors">
                    <Camera className="w-5 h-5 mx-auto" />
                    <p className="text-[11px] font-semibold leading-tight text-foreground">
                      শিক্ষার্থীর ছবি <span className="text-destructive">*</span>
                    </p>
                    <p className="text-[10px] leading-tight">পাসপোর্ট সাইজ</p>
                  </div>
                )}
              </button>

              <div className="flex flex-col sm:items-center gap-1 min-w-0">
                {photoPreview ? (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="font-semibold text-primary hover:underline cursor-pointer inline-flex items-center gap-1"
                    >
                      <Upload className="w-3 h-3" />
                      <span>পরিবর্তন</span>
                    </button>
                    <span className="text-border">·</span>
                    <button
                      type="button"
                      onClick={() => setValue('photoPreview', null, { shouldValidate: true })}
                      className="font-medium text-destructive hover:underline cursor-pointer inline-flex items-center gap-0.5"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>মুছুন</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1 sm:text-center">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="sm:hidden inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-primary"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>ছবি নির্বাচন করুন</span>
                    </button>
                    <p className="text-[11px] text-muted-foreground">
                      JPG / PNG · সর্বোচ্চ ২MB
                    </p>
                  </div>
                )}
                {errors.photoPreview && (
                  <p className="text-xs font-medium text-destructive sm:text-center max-w-[160px]">
                    {errors.photoPreview.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Unified Continuous Form Body */}
        <div className="divide-y divide-border/80 px-4 sm:px-8">
          {/* SECTION 1: Student Information */}
          <div className="py-6 space-y-4 sm:space-y-5">
            <SectionHeadingRow
              title="শিক্ষার্থীর তথ্য"
              subtitle="অনলাইন জন্ম নিবন্ধন সনদ অনুযায়ী নাম, জন্ম তারিখ ও নিবন্ধন নম্বর পূরণ করুন।"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-start">
              <SheetField
                label="শিক্ষার্থীর নাম (বাংলায়)"
                required
                error={errors.studentNameBn?.message}
              >
                <Input
                  placeholder="বাংলায় পূর্ণ নাম লিখুন"
                  className={sheetInputClass}
                  {...register('studentNameBn')}
                />
              </SheetField>

              <SheetField
                label="শিক্ষার্থীর নাম (ইংরেজিতে)"
                required
                error={errors.studentNameEn?.message}
              >
                <Input
                  placeholder="ইংরেজি বড় হাতের অক্ষরে নাম লিখুন"
                  className={cn(sheetInputClass, 'uppercase tracking-wide')}
                  {...register('studentNameEn', {
                    onChange: (e) => {
                      e.target.value = toBlockLetters(e.target.value);
                    },
                  })}
                />
              </SheetField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-start">
              <SheetField
                label="জন্ম তারিখ"
                required
                error={errors.dateOfBirth?.message}
              >
                <Input
                  type="date"
                  className={sheetInputClass}
                  {...register('dateOfBirth')}
                />
              </SheetField>

              <SheetField
                label="জন্ম নিবন্ধন নম্বর"
                required
                error={duplicates.birthCertConflict || errors.birthCertificateNo?.message}
                hint={bdrisMatch ? '১৭ ডিজিট ও জন্মসাল মিলেছে' : '১৭ ডিজিটের অনলাইন নম্বর'}
              >
                <Input
                  inputMode="numeric"
                  maxLength={17}
                  placeholder="১৭ ডিজিটের নম্বর"
                  className={cn(sheetInputClass, 'tabular-nums font-mono')}
                  {...register('birthCertificateNo', {
                    onChange: (e) => {
                      e.target.value = cleanNumericInput(e.target.value, 17);
                    },
                  })}
                />
              </SheetField>

              <SheetField
                label="লিঙ্গ"
                required
                error={errors.gender?.message}
              >
                <Select
                  className="block"
                  triggerClassName={sheetSelectTriggerClass}
                  {...register('gender')}
                >
                  <option value={Gender.MALE}>{getEnumMeta('Gender', Gender.MALE).bn}</option>
                  <option value={Gender.FEMALE}>{getEnumMeta('Gender', Gender.FEMALE).bn}</option>
                </Select>
              </SheetField>

              <SheetField
                label="ধর্ম"
                required
                error={errors.religion?.message}
              >
                <Select
                  className="block"
                  triggerClassName={sheetSelectTriggerClass}
                  {...register('religion')}
                >
                  {Object.values(Religion).map((rel) => (
                    <option key={rel} value={rel}>
                      {getEnumMeta('Religion', rel).bn}
                    </option>
                  ))}
                </Select>
              </SheetField>
            </div>
          </div>

          {/* SECTION 2: Parents Information */}
          <div className="py-6 space-y-5">
            <SectionHeadingRow
              title="পিতা ও মাতার তথ্য"
              subtitle="জাতীয় পরিচয়পত্র (NID) ও জন্ম নিবন্ধন সনদ অনুযায়ী পিতা-মাতার তথ্য পূরণ করুন।"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-start">
              <SheetField
                label="পিতার নাম (বাংলায়)"
                required
                error={errors.fatherNameBn?.message}
              >
                <Input
                  placeholder="পিতার পূর্ণ নাম লিখুন"
                  className={sheetInputClass}
                  {...register('fatherNameBn')}
                />
              </SheetField>

              <SheetField
                label="পিতার নাম (ইংরেজিতে)"
                required
                error={errors.fatherNameEn?.message}
              >
                <Input
                  placeholder="ইংরেজি বড় হাতের অক্ষরে নাম লিখুন"
                  className={cn(sheetInputClass, 'uppercase tracking-wide')}
                  {...register('fatherNameEn', {
                    onChange: (e) => {
                      e.target.value = toBlockLetters(e.target.value);
                    },
                  })}
                />
              </SheetField>

              <SheetField
                label="পিতার পেশা"
                error={errors.fatherOccupation?.message}
              >
                <Input
                  placeholder="পেশা লিখুন (ঐচ্ছিক)"
                  className={sheetInputClass}
                  {...register('fatherOccupation')}
                />
              </SheetField>

              <SheetField
                label="পিতার এনআইডি (NID) নম্বর"
                error={errors.fatherNid?.message}
              >
                <Input
                  inputMode="numeric"
                  maxLength={17}
                  placeholder="১০ / ১৩ / ১৭ ডিজিট (ঐচ্ছিক)"
                  className={cn(sheetInputClass, 'tabular-nums font-mono')}
                  {...register('fatherNid', {
                    onChange: (e) => {
                      e.target.value = cleanNumericInput(e.target.value, 17);
                    },
                  })}
                />
              </SheetField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-start pt-5 border-t border-dashed border-border/80">
              <SheetField
                label="মাতার নাম (বাংলায়)"
                required
                error={errors.motherNameBn?.message}
              >
                <Input
                  placeholder="মাতার পূর্ণ নাম লিখুন"
                  className={sheetInputClass}
                  {...register('motherNameBn')}
                />
              </SheetField>

              <SheetField
                label="মাতার নাম (ইংরেজিতে)"
                required
                error={errors.motherNameEn?.message}
              >
                <Input
                  placeholder="ইংরেজি বড় হাতের অক্ষরে নাম লিখুন"
                  className={cn(sheetInputClass, 'uppercase tracking-wide')}
                  {...register('motherNameEn', {
                    onChange: (e) => {
                      e.target.value = toBlockLetters(e.target.value);
                    },
                  })}
                />
              </SheetField>

              <SheetField
                label="মাতার পেশা"
                error={errors.motherOccupation?.message}
              >
                <Input
                  placeholder="পেশা লিখুন (ঐচ্ছিক)"
                  className={sheetInputClass}
                  {...register('motherOccupation')}
                />
              </SheetField>

              <SheetField
                label="মাতার এনআইডি (NID) নম্বর"
                error={errors.motherNid?.message}
              >
                <Input
                  inputMode="numeric"
                  maxLength={17}
                  placeholder="১০ / ১৩ / ১৭ ডিজিট (ঐচ্ছিক)"
                  className={cn(sheetInputClass, 'tabular-nums font-mono')}
                  {...register('motherNid', {
                    onChange: (e) => {
                      e.target.value = cleanNumericInput(e.target.value, 17);
                    },
                  })}
                />
              </SheetField>
            </div>
          </div>

          {/* SECTION 3: Present Address & Mobile Contact */}
          <div className="py-6 space-y-4 sm:space-y-5">
            <SectionHeadingRow
              title="বর্তমান ঠিকানা ও যোগাযোগ"
              subtitle="ভর্তি সংক্রান্ত যোগাযোগ ও এসএমএস প্রাপ্তির জন্য অভিভাবকের সচল মোবাইল নম্বর দিন।"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 items-start">
              <SheetField
                label="গ্রাম / মহল্লা"
                required
                error={errors.permanentAddressParts?.village?.message}
              >
                <Input
                  placeholder="গ্রাম বা মহল্লার নাম"
                  className={sheetInputClass}
                  {...register('permanentAddressParts.village')}
                />
              </SheetField>

              <SheetField
                label="ডাকঘর"
                required
                error={errors.permanentAddressParts?.postOffice?.message}
              >
                <Input
                  placeholder="ডাকঘরের নাম"
                  className={sheetInputClass}
                  {...register('permanentAddressParts.postOffice')}
                />
              </SheetField>

              <SheetField
                label="পোস্ট কোড"
                error={errors.permanentAddressParts?.postCode?.message}
              >
                <Input
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="৪ ডিজিট (ঐচ্ছিক)"
                  className={cn(sheetInputClass, 'tabular-nums')}
                  {...register('permanentAddressParts.postCode', {
                    onChange: (e) => {
                      e.target.value = cleanNumericInput(e.target.value, 4);
                    },
                  })}
                />
              </SheetField>

              <SheetField
                label="উপজেলা"
                required
                error={errors.permanentAddressParts?.upazila?.message}
              >
                <Input
                  placeholder="উপজেলার নাম"
                  className={sheetInputClass}
                  {...register('permanentAddressParts.upazila')}
                />
              </SheetField>

              <SheetField
                label="জেলা"
                required
                error={errors.permanentAddressParts?.district?.message}
              >
                <Input
                  placeholder="জেলার নাম"
                  className={sheetInputClass}
                  {...register('permanentAddressParts.district')}
                />
              </SheetField>

              <SheetField
                label="অভিভাবকের মোবাইল নম্বর"
                required
                error={errors.fatherPhone?.message}
              >
                <Input
                  inputMode="tel"
                  maxLength={11}
                  placeholder="১১ ডিজিট মোবাইল নম্বর"
                  className={cn(sheetInputClass, 'tabular-nums font-mono')}
                  {...register('fatherPhone', {
                    onChange: (e) => {
                      e.target.value = cleanNumericInput(e.target.value, 11);
                    },
                  })}
                />
              </SheetField>
            </div>

            {rules.showStudentPhone && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 items-start">
                <SheetField
                  label="শিক্ষার্থীর মোবাইল নম্বর"
                  error={errors.studentPhone?.message}
                >
                  <Input
                    inputMode="tel"
                    maxLength={11}
                    placeholder="১১ ডিজিট নম্বর (ঐচ্ছিক)"
                    className={cn(sheetInputClass, 'tabular-nums font-mono')}
                    {...register('studentPhone', {
                      onChange: (e) => {
                        e.target.value = cleanNumericInput(e.target.value, 11);
                      },
                    })}
                  />
                </SheetField>
              </div>
            )}
          </div>

          {/* SECTION 4: Admission Type, Group (Class 9-10) & Previous Education */}
          <div className="py-6 space-y-4 sm:space-y-5">
            <SectionHeadingRow
              title={
                rules.requiresGroup
                  ? 'ভর্তি, বিভাগ ও পূর্ববর্তী শিক্ষাগত তথ্য'
                  : 'ভর্তি ও পূর্ববর্তী শিক্ষাগত তথ্য'
              }
              subtitle={rules.policyNoteBn}
            />

            <SheetField
              label="ভর্তির ধরন"
              required
              error={errors.admissionType?.message}
            >
              <div className="flex flex-wrap gap-2.5 pt-0.5">
                {rules.allowedAdmissionTypes.map((typeKey) => {
                  const active = admissionType === typeKey;
                  return (
                    <button
                      key={typeKey}
                      type="button"
                      onClick={() => handleAdmissionTypeChange(typeKey)}
                      className={cn(
                        'inline-flex h-10 sm:h-11 items-center gap-2 rounded-2xl border px-4 text-sm sm:text-[15px] font-semibold transition-colors cursor-pointer',
                        active
                          ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                          : 'border-border bg-surface text-foreground hover:bg-surface-muted/60'
                      )}
                    >
                      <span
                        className={cn(
                          'size-3.5 rounded-full border flex items-center justify-center shrink-0',
                          active ? 'border-white' : 'border-muted-foreground'
                        )}
                      >
                        {active && <span className="size-1.5 rounded-full bg-white" />}
                      </span>
                      <span>{ADMISSION_TYPE_META[typeKey].bn}</span>
                    </button>
                  );
                })}
              </div>
            </SheetField>

            {rules.requiresGroup && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-start">
                <SheetField
                  label="বিভাগ"
                  required
                  error={errors.targetGroupId?.message}
                >
                  <Select
                    value={targetGroupId}
                    className="block"
                    triggerClassName={sheetSelectTriggerClass}
                    onChange={(e) => {
                      const nextGroup = e.target.value;
                      setValue('targetGroupId', nextGroup, { shouldValidate: true });
                      const nextOpts = getOptionalSubjectsForClassGroup(
                        db,
                        selectedClass.id,
                        nextGroup,
                        baseDefaults.academicYearId
                      );
                      setValue('optionalClassSubjectId', nextOpts[0]?.classSubjectId ?? '', {
                        shouldValidate: true,
                      });
                    }}
                  >
                    <option value="">বিভাগ নির্বাচন করুন</option>
                    {db.academicGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nameBn || g.name}
                      </option>
                    ))}
                  </Select>
                </SheetField>

                {rules.requiresOptionalSubject && optionalSubjects.length > 0 && (
                  <SheetField
                    label="৪র্থ (ঐচ্ছিক) বিষয়"
                    required
                    error={errors.optionalClassSubjectId?.message}
                  >
                    <Select
                      className="block"
                      triggerClassName={sheetSelectTriggerClass}
                      {...register('optionalClassSubjectId')}
                    >
                      <option value="">৪র্থ বিষয় নির্বাচন করুন</option>
                      {optionalSubjects.map((opt) => (
                        <option key={opt.classSubjectId} value={opt.classSubjectId}>
                          {opt.nameBn}
                          {opt.officialCode ? ` (${opt.officialCode})` : ''}
                        </option>
                      ))}
                    </Select>
                  </SheetField>
                )}
              </div>
            )}

            {admissionType !== 'READMISSION' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-start">
                <SheetField
                  label="পূর্ববর্তী বিদ্যালয়ের নাম"
                  required
                  error={errors.previousSchoolName?.message}
                >
                  <Input
                    placeholder="পূর্ববর্তী বিদ্যালয়ের পূর্ণ নাম"
                    className={sheetInputClass}
                    {...register('previousSchoolName')}
                  />
                </SheetField>

                <SheetField
                  label="পূর্ববর্তী বিদ্যালয়ের ঠিকানা"
                  error={errors.previousSchoolAddress?.message}
                >
                  <Input
                    placeholder="উপজেলা, জেলা (ঐচ্ছিক)"
                    className={sheetInputClass}
                    {...register('previousSchoolAddress')}
                  />
                </SheetField>
              </div>
            )}

            <div
              className={cn(
                'grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-start',
                rules.showPreviousGpa && 'lg:grid-cols-3'
              )}
            >
              <SheetField
                label={getPrevExamYearLabel(numericClass)}
                error={errors.prevExamPassingYear?.message}
              >
                <Input
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="পাসের সন"
                  className={cn(sheetInputClass, 'tabular-nums')}
                  {...register('prevExamPassingYear', {
                    onChange: (e) => {
                      e.target.value = cleanNumericInput(e.target.value, 4);
                    },
                  })}
                />
              </SheetField>

              <SheetField
                label="পূর্ববর্তী রোল নম্বর"
                error={errors.prevExamRoll?.message}
              >
                <Input
                  placeholder="রোল নম্বর (ঐচ্ছিক)"
                  className={cn(sheetInputClass, 'tabular-nums')}
                  {...register('prevExamRoll')}
                />
              </SheetField>

              {rules.showPreviousGpa && (
                <SheetField
                  label="প্রাপ্ত জিপিএ (GPA)"
                  error={errors.prevExamGpa?.message}
                  hint={derivedGrade ? `সমতুল্য গ্রেড: ${derivedGrade}` : undefined}
                >
                  <Input
                    inputMode="decimal"
                    placeholder="০.০০ – ৫.০০ (ঐচ্ছিক)"
                    className={cn(sheetInputClass, 'tabular-nums')}
                    {...register('prevExamGpa', {
                      onChange: (e) => {
                        e.target.value = cleanDecimalInput(e.target.value, 4);
                      },
                    })}
                  />
                </SheetField>
              )}
            </div>

            {(showTcField || showBoardRegFields) && (
              <div
                className={cn(
                  'grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-start',
                  showTcField && showBoardRegFields && 'lg:grid-cols-3'
                )}
              >
                {showTcField && (
                  <SheetField
                    label={numericClass === 10 ? 'বোর্ড e-TC নম্বর' : 'ছাড়পত্র (TC) নম্বর'}
                    required
                    error={errors.transferCertificateNo?.message}
                  >
                    <Input
                      placeholder="ছাড়পত্র নম্বর লিখুন"
                      className={sheetInputClass}
                      {...register('transferCertificateNo')}
                    />
                  </SheetField>
                )}

                {showBoardRegFields && (
                  <>
                    <SheetField
                      label="বোর্ড রেজিস্ট্রেশন নম্বর"
                      required={rules.requiresBoardRegistration}
                      error={duplicates.boardRegConflict || errors.boardRegistrationNo?.message}
                    >
                      <Input
                        inputMode="numeric"
                        maxLength={14}
                        placeholder="৮–১৪ ডিজিট রেজিস্ট্রেশন নম্বর"
                        className={cn(sheetInputClass, 'tabular-nums font-mono')}
                        {...register('boardRegistrationNo', {
                          onChange: (e) => {
                            e.target.value = cleanNumericInput(e.target.value, 14);
                          },
                        })}
                      />
                    </SheetField>

                    <SheetField
                      label="বোর্ড রোল / আইডি"
                      error={errors.boardRoll?.message}
                    >
                      <Input
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="কার্ডের Roll No./ID"
                        className={cn(sheetInputClass, 'tabular-nums font-mono')}
                        {...register('boardRoll', {
                          onChange: (e) => {
                            e.target.value = cleanNumericInput(e.target.value, 10);
                          },
                        })}
                      />
                    </SheetField>

                    <SheetField
                      label="রেজিস্ট্রেশন শিক্ষাবর্ষ"
                      error={errors.boardRegistrationSession?.message}
                    >
                      <Input
                        placeholder="শিক্ষাবর্ষ (ঐচ্ছিক)"
                        className={sheetInputClass}
                        {...register('boardRegistrationSession')}
                      />
                    </SheetField>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sheet Footer Action Bar */}
        <div className="border-t border-border bg-surface-muted/35 px-4 sm:px-8 py-4 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <Link href="/admission/apply" className="w-full sm:w-auto">
            <Button type="button" variant="outline" className="w-full sm:w-auto">
              <ArrowLeft className="w-4 h-4" />
              {'শ্রেণি পরিবর্তন করুন'}
            </Button>
          </Link>

          <Button type="submit" variant="primary" className="w-full sm:w-auto sm:min-w-[220px]">
            <Eye className="w-4 h-4" />
            <span>প্রিভিউ ও যাচাই করুন</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
