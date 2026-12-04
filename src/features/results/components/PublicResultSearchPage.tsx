'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from '@/src/lib/navigation';
import {
  AlertCircle,
  Award,
  Info,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useLiveSchoolProfile } from '@/src/features/institution/hooks/useSchoolProfile';
import {
  useGetPublicResultsCatalogQuery,
  useSearchPublicResultMutation,
} from '../api/public-results.api';
import { formatNumber } from '@/src/lib/formatters';
import { Button, Card, FormField, Input, Select } from '@/src/components/ui/primitives';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { PrintableMarksheet } from '@/src/components/print/PrintDocuments';
import { triggerPrint } from '@/src/lib/utils/cn';
import { ResultPublicationStatus } from '@/src/types/enums';

const BN_DIGIT_MAP: Record<string, string> = {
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

function normalizeDigits(value: string): string {
  return value.replace(/[০-৯]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch).trim();
}

export function PublicResultSearchPage() {
  const [params] = useSearchParams();
  const schoolProfile = useLiveSchoolProfile();
  const { data: catalog, isLoading, isError, refetch } = useGetPublicResultsCatalogQuery();
  const [
    searchResult,
    { data: resData, isLoading: searching, isError: searchFailed, error: searchErr, reset: resetMutation },
  ] = useSearchPublicResultMutation();

  const [examId, setExamId] = useState(params.get('examId') ?? '');
  const [classId, setClassId] = useState(params.get('classId') ?? '');
  const [roll, setRoll] = useState('');
  const [studentIdOrReg, setStudentIdOrReg] = useState('');
  const [formError, setFormError] = useState('');
  const [lastSearchContext, setLastSearchContext] = useState<{
    roll?: string;
    studentIdOrReg?: string;
    classLabel?: string;
  } | null>(null);

  const visibleExams = useMemo(() => catalog?.exams ?? [], [catalog?.exams]);
  const publishedExams = useMemo(
    () => visibleExams.filter((e) => e.resultStatus === ResultPublicationStatus.PUBLISHED),
    [visibleExams]
  );

  // Only list classes that actually have at least one exam in the database
  const examClasses = useMemo(() => {
    const classIdsWithExams = new Set(visibleExams.map((e) => e.classId));
    return [...(catalog?.classes ?? [])]
      .filter((c) => classIdsWithExams.has(c.id))
      .sort((a, b) => (a.numericValue ?? 0) - (b.numericValue ?? 0));
  }, [catalog?.classes, visibleExams]);

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (isError || !catalog) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const activeExamId = visibleExams.some((e) => e.id === examId)
    ? examId
    : publishedExams[0]?.id ?? visibleExams[0]?.id ?? '';
  const selectedExamObj = visibleExams.find((x) => x.id === activeExamId);

  const candidateClassId = classId || selectedExamObj?.classId || examClasses[0]?.id || '';
  const activeClassId = examClasses.some((c) => c.id === candidateClassId)
    ? candidateClassId
    : examClasses[0]?.id ?? '';
  const selectedClassObj = examClasses.find((c) => c.id === activeClassId);
  const selectedClassLabel = selectedClassObj?.nameBn || selectedClassObj?.name || 'নির্বাচিত শ্রেণি';

  const handleExamChange = (nextExamId: string) => {
    setExamId(nextExamId);
    const matchedExam = visibleExams.find((x) => x.id === nextExamId);
    if (matchedExam) {
      setClassId(matchedExam.classId);
    }
    setFormError('');
    resetMutation();
  };

  const handleClassChange = (nextClassId: string) => {
    setClassId(nextClassId);
    const currentMatchesClass = selectedExamObj?.classId === nextClassId;
    if (!currentMatchesClass) {
      const classExams = visibleExams.filter((x) => x.classId === nextClassId);
      const preferred =
        classExams.find((x) => x.resultStatus === ResultPublicationStatus.PUBLISHED) ??
        classExams[0];
      if (preferred) {
        setExamId(preferred.id);
      }
    }
    setFormError('');
    resetMutation();
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!activeExamId || !activeClassId) {
      setFormError('অনুগ্রহ করে পরীক্ষা ও শ্রেণি নির্বাচন করুন।');
      return;
    }

    const rawRoll = roll.trim();
    const normalizedRoll = rawRoll ? normalizeDigits(rawRoll) : '';
    const trimmedIdOrReg = studentIdOrReg.trim();

    if (!normalizedRoll && !trimmedIdOrReg) {
      setFormError('অনুগ্রহ করে রোল নম্বর অথবা শিক্ষার্থী আইডি / রেজিস্ট্রেশন নম্বর লিখুন।');
      return;
    }

    if (normalizedRoll && !/^[1-9]\d*$/.test(normalizedRoll)) {
      setFormError('সঠিক রোল নম্বর লিখুন (যেমন: ১, ২, ৩ বা 1, 2, 3)।');
      return;
    }

    if (trimmedIdOrReg && trimmedIdOrReg.length < 3) {
      setFormError('অনুগ্রহ করে সঠিক শিক্ষার্থী আইডি বা রেজিস্ট্রেশন নম্বর লিখুন।');
      return;
    }

    setLastSearchContext({
      roll: normalizedRoll || undefined,
      studentIdOrReg: trimmedIdOrReg || undefined,
      classLabel: selectedClassLabel,
    });

    await searchResult({
      examId: activeExamId,
      classId: activeClassId,
      roll: normalizedRoll || undefined,
      studentIdOrReg: trimmedIdOrReg || undefined,
    });
  };

  const handleReset = () => {
    setExamId('');
    setClassId('');
    setRoll('');
    setStudentIdOrReg('');
    setFormError('');
    setLastSearchContext(null);
    resetMutation();
  };

  const resolveNotFoundMessage = () => {
    const backendMsg = resData?.messageBn?.trim();
    if (backendMsg && backendMsg.includes('প্রক্রিয়াকরণ')) {
      return backendMsg;
    }
    if (lastSearchContext?.roll && lastSearchContext?.studentIdOrReg) {
      return `${lastSearchContext.classLabel}-এ প্রদত্ত রোল নম্বর (${formatNumber(lastSearchContext.roll, 'bn')}) অথবা শিক্ষার্থী আইডি/রেজি. নং (${lastSearchContext.studentIdOrReg}) সঠিক নয় বা কোনো শিক্ষার্থীর সাথে মেলেনি।`;
    }
    if (lastSearchContext?.roll) {
      return `${lastSearchContext.classLabel}-এ রোল নম্বর ${formatNumber(lastSearchContext.roll, 'bn')}-এ কোনো শিক্ষার্থী পাওয়া যায়নি।`;
    }
    if (lastSearchContext?.studentIdOrReg) {
      return `${lastSearchContext.classLabel}-এ প্রদত্ত শিক্ষার্থী আইডি বা রেজিস্ট্রেশন নম্বর (${lastSearchContext.studentIdOrReg}) সঠিক নয় বা কোনো শিক্ষার্থী পাওয়া যায়নি।`;
    }
    return backendMsg || 'প্রদত্ত তথ্যে কোনো শিক্ষার্থী পাওয়া যায়নি।';
  };

  const apiErrorMessage = (() => {
    if (!searchFailed) return '';
    const errObj = searchErr as { data?: { message?: string | string[] }; message?: string } | undefined;
    const msg = errObj?.data?.message ?? errObj?.message;
    if (Array.isArray(msg)) return msg.join(', ');
    return msg || 'ফলাফল অনুসন্ধানের সময় সার্ভার থেকে তথ্য আনা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
  })();

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm no-print">
        <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'হোম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <Link href="/academics" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'একাডেমিক'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <span className="text-foreground font-bold">{'অনলাইন ফলাফল'}</span>
      </nav>

      <div className="no-print">
        <PageHeader
          title={'অনলাইন ফলাফল অনুসন্ধান'}
          description={'লগইন ছাড়াই প্রকাশিত পরীক্ষার ফলাফল ও প্রিন্টযোগ্য মার্কশিট যাচাই করুন। শিক্ষার্থীর ব্যক্তিগত তথ্য (ঠিকানা, জন্ম সনদ, অভিভাবকের ফোন) সর্বদা সুরক্ষিত রাখা হয়।'}
        />
      </div>

      {visibleExams.length === 0 ? (
        <EmptyState
          title={'কোনো পরীক্ষার তথ্য এখনো পাওয়া যায়নি'}
          description={'অ্যাডমিন প্যানেল থেকে পরীক্ষা তৈরি ও ফলাফল প্রকাশ করা হলে এখানে অনুসন্ধান করতে পারবেন।'}
        />
      ) : (
        <>
          {/* Dynamic Database-Driven Search Form */}
          <Card className="p-6 no-print space-y-5">
            <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              <FormField label={'পরীক্ষা নির্বাচন করুন'} required>
                <Select
                  value={activeExamId}
                  onChange={(e) => handleExamChange(e.target.value)}
                >
                  {visibleExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={'শ্রেণি'} required>
                <Select value={activeClassId} onChange={(e) => handleClassChange(e.target.value)}>
                  {examClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameBn || c.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label={'রোল নম্বর'}>
                <Input
                  value={roll}
                  onChange={(e) => {
                    setRoll(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder={'যেমন: ১, ২, ৩ বা 1, 2'}
                  inputMode="numeric"
                />
              </FormField>

              <FormField label={'অথবা শিক্ষার্থী আইডি / রেজি. নং'}>
                <Input
                  value={studentIdOrReg}
                  onChange={(e) => {
                    setStudentIdOrReg(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="BUTPHS-2026-1001"
                />
              </FormField>

              {formError && (
                <div
                  role="alert"
                  className="sm:col-span-2 lg:col-span-4 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 flex items-center gap-2.5 text-sm text-destructive font-medium"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="sm:col-span-2 lg:col-span-4 flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-border">
                <p className="text-sm text-muted-foreground flex items-start gap-2 leading-relaxed">
                  <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    {publishedExams.length > 0
                      ? `প্রকাশিত ফলাফল: ${publishedExams.map((e) => e.name).join(' ও ')}। রোল নম্বর অথবা সঠিক শিক্ষার্থী আইডি/রেজি. নং দিয়ে খুঁজুন।`
                      : 'রোল নম্বর অথবা শিক্ষার্থী আইডি / রেজিস্ট্রেশন নম্বর প্রদান করে ফলাফল অনুসন্ধান করুন।'}
                  </span>
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <Button type="button" variant="outline" onClick={handleReset} className="whitespace-nowrap">
                    <RotateCcw className="w-4 h-4" />
                    {'রিসেট'}
                  </Button>
                  <Button type="submit" variant="primary" disabled={searching} className="whitespace-nowrap">
                    <Search className="w-4 h-4" />
                    {searching ? 'অনুসন্ধান চলছে...' : 'ফলাফল দেখুন'}
                  </Button>
                </div>
              </div>
            </form>
          </Card>

          {/* Server / Network Error Card */}
          {searchFailed && (
            <Card className="p-6 border-destructive/40 bg-destructive/5 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-foreground">
                  {'অনুসন্ধান সম্পন্ন করা যায়নি'}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">{apiErrorMessage}</p>
              </div>
            </Card>
          )}

          {/* Withheld / Not Published / Not Found States */}
          {resData && resData.status !== 'FOUND' && (
            <Card className="p-6 border-warning/40 bg-warning/5 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-warning shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-foreground">
                  {resData.status === 'WITHHELD'
                    ? 'ফলাফল স্থগিত (Withheld)'
                    : resData.status === 'NOT_PUBLISHED'
                      ? 'ফলাফল এখনো প্রকাশিত হয়নি'
                      : 'সঠিক তথ্য পাওয়া যায়নি'}
                </h3>
                <p className="text-base text-muted-foreground mt-1">
                  {resData.status === 'NOT_FOUND'
                    ? resolveNotFoundMessage()
                    : resData.messageBn}
                </p>
              </div>
            </Card>
          )}

          {/* Found Published Result Card */}
          {resData?.status === 'FOUND' && resData.student && resData.summary && resData.subjects && (
            <div className="space-y-4">
              <Card className="p-4 no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-muted/40">
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-primary shrink-0" />
                    <span className="font-bold text-foreground text-base">
                      {resData.student.nameBn || resData.student.nameEn}
                    </span>
                  </div>
                  <StatusBadge enumName="ResultStatus" value={resData.summary.resultStatus} />
                  <span className="text-muted-foreground tabular-nums">
                    {'জিপিএ:'}{' '}
                    <strong className="text-foreground">
                      {formatNumber(resData.summary.gpa ?? 0, 'bn', 2)} ({resData.summary.letterGrade})
                    </strong>
                  </span>
                  {resData.summary.meritPosition && (
                    <span className="text-muted-foreground tabular-nums">
                      {'মেধাক্রম:'}{' '}
                      <strong className="text-primary">
                        {formatNumber(resData.summary.meritPosition, 'bn')}
                      </strong>
                    </span>
                  )}
                </div>
                <Button variant="primary" size="sm" onClick={triggerPrint} className="whitespace-nowrap shrink-0">
                  <Printer className="w-4 h-4" />
                  {'মার্কশিট প্রিন্ট / পিডিএফ'}
                </Button>
              </Card>

              <PrintableMarksheet
                school={schoolProfile}
                examName={resData.exam?.name ?? ''}
                student={resData.student}
                summary={resData.summary}
                subjects={resData.subjects}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
