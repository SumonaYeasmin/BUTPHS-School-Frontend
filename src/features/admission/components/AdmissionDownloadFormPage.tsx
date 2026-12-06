'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Download, Loader2, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useGetPublicAdmissionCatalogQuery } from '@/src/features/admission/api/admission.api';
import { ErrorState, LoadingSkeleton, PageHeader } from '@/src/components/shared/Feedback';
import { Button } from '@/src/components/ui/primitives';
import { triggerPrint } from '@/src/lib/utils/cn';
import { exportNodeToA4Pdf } from '@/src/lib/utils/pdfExport';
import { PrintableBlankAdmissionForm } from './PrintableBlankAdmissionForm';
import type { SchoolClass } from '@/src/types/entities';

const FALLBACK_CLASSES: Array<Pick<SchoolClass, 'id' | 'name' | 'nameBn' | 'numericValue'>> = [
  { id: 'fallback-6', name: 'Class 6', nameBn: '৬ষ্ঠ শ্রেণি', numericValue: 6 },
  { id: 'fallback-7', name: 'Class 7', nameBn: '৭ম শ্রেণি', numericValue: 7 },
  { id: 'fallback-8', name: 'Class 8', nameBn: '৮ম শ্রেণি', numericValue: 8 },
  { id: 'fallback-9', name: 'Class 9', nameBn: '৯ম শ্রেণি', numericValue: 9 },
  { id: 'fallback-10', name: 'Class 10', nameBn: '১০ম শ্রেণি', numericValue: 10 },
];

export function AdmissionDownloadFormPage() {
  const { data: catalog, isLoading, isError, refetch } = useGetPublicAdmissionCatalogQuery();
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  const classes = useMemo(() => {
    const live = catalog?.classes ?? [];
    return live.length > 0
      ? [...live].sort((a, b) => a.numericValue - b.numericValue)
      : FALLBACK_CLASSES;
  }, [catalog?.classes]);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? classes[0],
    [classes, selectedClassId]
  );

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto p-6">
        <LoadingSkeleton />
      </div>
    );
  }

  if (isError || !catalog) {
    return (
      <div className="max-w-[1440px] mx-auto p-6">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const adm = catalog.admissionContent ?? {};
  const isButphsProfile = catalog.schoolProfile?.eiin === '113585';
  const schoolNameBn = isButphsProfile
    ? adm.schoolNameBn || 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়'
    : 'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়';
  const schoolNameEn = isButphsProfile
    ? adm.schoolNameEn || 'BIJHARI UPASHI T.P. HIGH SCHOOL'
    : 'BIJHARI UPASHI T.P. HIGH SCHOOL';
  const schoolAddress = isButphsProfile
    ? adm.schoolAddress || 'ডাকঘর: উপসী, উপজেলা: নড়িয়া, জেলা: শরীয়তপুর'
    : 'ডাকঘর: উপসী, উপজেলা: নড়িয়া, জেলা: শরীয়তপুর';
  const eiin = isButphsProfile ? adm.eiin || '113585' : '113585';
  const schoolCode = isButphsProfile ? adm.schoolCode || '6102' : '6102';
  const districtCode = adm.districtCode || '30';
  const thanaCode = adm.thanaCode || '241';
  const academicSession = adm.academicSession || '২০২৭';

  const handleDownloadPdf = async () => {
    if (!sheetRef.current || downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const ok = await exportNodeToA4Pdf(
        sheetRef.current,
        `BUTPHS-Admission-Form-Class-${selectedClass.numericValue}.pdf`
      );
      if (ok) {
        toast.success(`${selectedClass.nameBn}-এর ভর্তি ফরম PDF ডাউনলোড হয়েছে`);
      } else {
        toast.error('PDF তৈরি করা যায়নি। অনুগ্রহ করে প্রিন্ট বাটন ব্যবহার করুন।');
      }
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <PageHeader
          title="ভর্তির আবেদন ফরম ও ভর্তি পরীক্ষার প্রবেশপত্র"
          description="বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়ের মূল মুদ্রিত ফরমের হুবহু A4 ডিজিটাল সংস্করণ। শ্রেণি নির্বাচন করে সরাসরি প্রিন্ট বা PDF ডাউনলোড করুন।"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
          >
            {downloadingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {'ফরম ডাউনলোড'}
          </Button>
          <Button variant="primary" onClick={triggerPrint}>
            <Printer className="w-4 h-4" /> {'প্রিন্ট করুন (A4)'}
          </Button>
          <Link href={`/admission/apply/${selectedClass.numericValue}`}>
            <Button variant="ghost">
              {`${selectedClass.nameBn}-এ অনলাইন আবেদন`} <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Class-wise selector */}
      <div className="no-print flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
        <span className="text-sm font-semibold text-foreground mr-1">
          শ্রেণি নির্বাচন করুন:
        </span>
        {classes.map((cls) => {
          const active = cls.id === selectedClass.id;
          return (
            <button
              key={cls.id}
              type="button"
              onClick={() => setSelectedClassId(cls.id)}
              className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-muted/60 text-foreground hover:bg-muted'
              }`}
            >
              {cls.nameBn}
            </button>
          );
        })}
      </div>

      <div ref={sheetRef}>
        <PrintableBlankAdmissionForm
          selectedClass={selectedClass}
          allClasses={classes}
          academicGroups={catalog.academicGroups ?? []}
          optionalSubjects={catalog.classSubjects ?? []}
          schoolNameBn={schoolNameBn}
          schoolNameEn={schoolNameEn}
          schoolAddress={schoolAddress}
          eiin={eiin}
          schoolCode={schoolCode}
          districtCode={districtCode}
          thanaCode={thanaCode}
          academicSession={academicSession}
          admissionTestDate={adm.admissionTestDate}
          declarationText={adm.declarationText}
        />
      </div>
    </div>
  );
}
