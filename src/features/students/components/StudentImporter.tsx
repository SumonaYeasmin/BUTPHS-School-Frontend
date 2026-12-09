'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { readSheet } from 'read-excel-file/browser';
import writeXlsxFile, { type SheetData } from 'write-excel-file/browser';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Search,
  UploadCloud,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useImportStudentsMutation } from '@/src/features/students/api/students.api';
import { useGetAcademicYearsQuery } from '@/src/services/academic/year.api';
import { useGetSchoolClassesQuery } from '@/src/services/academic/class.api';
import { useGetSectionsQuery } from '@/src/services/academic/section.api';
import { useGetAcademicGroupsQuery } from '@/src/services/academic/group.api';
import { useGetClassSubjectsQuery } from '@/src/services/academic/class-subject.api';
import { formatNumber } from '@/src/lib/formatters';
import { Button, Card, Input } from '@/src/components/ui/primitives';
import {
  prepareStudentImportRow,
  STUDENT_IMPORT_HEADERS,
  type StudentImportCatalog,
  type StudentImportRow,
} from '@/src/features/students/utils/student-import';
import { errorMessage } from './admin/studentShared';

interface ValidatedRow extends StudentImportRow {
  issues: string[];
  isValid: boolean;
  payload?: Record<string, unknown>;
}

interface ImportReport {
  created: number;
  failed: number;
  total: number;
  errors: { row: number; studentName?: string; message: string }[];
}

function normalizeDigits(value: string): string {
  const bn = '০১২৩৪৫৬৭৮৯';
  return value.replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
}

function formatCellValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  return String(val).trim();
}

function parseExcelDate(val: unknown): string {
  if (typeof val === 'number' && val > 10000 && val < 80000) {
    // Excel serial date epoch starts at 1899-12-30 (accounting for the 1900 leap-year bug)
    const utcMs = Math.round((val - 25569) * 86400 * 1000);
    const date = new Date(utcMs);
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString().slice(0, 10);
    }
  }
  return formatCellValue(val);
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

function toSheetData(
  headers: string[],
  records: Record<string, string>[]
): { data: SheetData; headers: string[] } {
  const data: SheetData = [
    headers.map((h) => ({ value: h, fontWeight: 'bold' as const })),
    ...records.map((rec) => headers.map((h) => ({ value: rec[h] ?? '' }))),
  ];
  return { data, headers };
}

export function StudentImporter({ yearId }: { yearId: string }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStudents, { isLoading }] = useImportStudentsMutation();
  const { data: years = [] } = useGetAcademicYearsQuery();
  const { data: classes = [] } = useGetSchoolClassesQuery();
  const { data: sections = [] } = useGetSectionsQuery();
  const { data: groups = [] } = useGetAcademicGroupsQuery();

  const [rows, setRows] = useState<StudentImportRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [filterTab, setFilterTab] = useState<'all' | 'valid' | 'invalid'>('all');
  const [search, setSearch] = useState('');
  const [report, setReport] = useState<ImportReport | null>(null);

  const activeYear = years.find((y) => y.id === yearId) ?? years.find((y) => y.isActive);
  const importYearId = yearId || activeYear?.id || '';
  const { data: classSubjects = [] } = useGetClassSubjectsQuery(
    importYearId ? { academicYearId: importYearId, isActive: true } : undefined,
    { skip: !importYearId }
  );
  const importCatalog = useMemo<StudentImportCatalog>(
    () => ({
      academicYears: years,
      classes,
      sections,
      academicGroups: groups,
      classSubjects,
    }),
    [years, classes, sections, groups, classSubjects]
  );

  const validatedRows = useMemo(() => {
    const seenRollKeys = new Set<string>();
    const seenUniqueValues = {
      birthCertificateNo: new Set<string>(),
      boardRegistrationNo: new Set<string>(),
      rfidCardNo: new Set<string>(),
    };

    return rows.map((row): ValidatedRow => {
      const prepared = prepareStudentImportRow(row, importCatalog, importYearId);
      const issues = [...prepared.issues];
      const rollNumber = Number(normalizeDigits(row.roll));
      const rollKey =
        prepared.className && prepared.sectionName && Number.isInteger(rollNumber)
          ? `${prepared.className.toLocaleLowerCase()}:${prepared.sectionName.toLocaleLowerCase()}:${rollNumber}`
          : '';
      if (rollKey && seenRollKeys.has(rollKey)) {
        issues.push(`একই ফাইলে রোল ${formatNumber(rollNumber, 'bn')} ডুপ্লিকেট`);
      } else if (rollKey) {
        seenRollKeys.add(rollKey);
      }

      const uniqueValues: Array<{ key: keyof typeof seenUniqueValues; value: string; label: string }> = [
        {
          key: 'birthCertificateNo',
          value: normalizeDigits(row.birthCertificateNo.trim()),
          label: 'জন্ম নিবন্ধন নম্বর',
        },
        {
          key: 'boardRegistrationNo',
          value: normalizeDigits(row.boardRegistrationNo.trim()),
          label: 'বোর্ড রেজিস্ট্রেশন নম্বর',
        },
        { key: 'rfidCardNo', value: row.rfidCardNo.trim().toLocaleLowerCase(), label: 'RFID নম্বর' },
      ];
      for (const item of uniqueValues) {
        if (!item.value) continue;
        if (seenUniqueValues[item.key].has(item.value)) {
          issues.push(`একই ফাইলে ${item.label} ডুপ্লিকেট`);
        } else {
          seenUniqueValues[item.key].add(item.value);
        }
      }

      return {
        ...row,
        className: prepared.className ?? row.className,
        sectionName: prepared.sectionName ?? row.sectionName,
        issues: [...new Set(issues)],
        isValid: issues.length === 0,
        payload: prepared.payload,
      };
    });
  }, [rows, importCatalog, importYearId]);

  const validCount = useMemo(
    () => validatedRows.filter((r) => r.isValid).length,
    [validatedRows]
  );
  const invalidCount = validatedRows.length - validCount;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return validatedRows.filter((r) => {
      if (filterTab === 'valid' && !r.isValid) return false;
      if (filterTab === 'invalid' && r.isValid) return false;
      if (!q) return true;
      return (
        r.nameEn.toLowerCase().includes(q) ||
        r.nameBn.toLowerCase().includes(q) ||
        r.className.toLowerCase().includes(q) ||
        r.fatherNameEn.toLowerCase().includes(q) ||
        r.fatherPhone.toLowerCase().includes(q) ||
        r.motherPhone.toLowerCase().includes(q) ||
        r.roll.toLowerCase().includes(q)
      );
    });
  }, [validatedRows, filterTab, search]);

  const handleDownloadTemplate = async () => {
    const textFields = new Set([
      'birthCertificateNo',
      'studentPhone',
      'boardRegistrationNo',
      'boardRoll',
      'boardRegistrationSession',
      'rfidCardNo',
      'permanentPostCode',
      'presentPostCode',
      'fatherPhone',
      'fatherNid',
      'motherPhone',
      'motherNid',
      'legalGuardianPhone',
      'legalGuardianNid',
    ]);
    const guideRows = STUDENT_IMPORT_HEADERS.map((field) => {
      let instruction = 'ম্যানুয়াল অ্যাডমিন ফর্মের নিয়ম অনুযায়ী পূরণ করুন; খালি বা ভুল হলে প্রিভিউতে ত্রুটি দেখাবে।';
      if (field === 'gender') instruction = 'আবশ্যক: MALE, FEMALE অথবা OTHER।';
      if (field === 'religion') instruction = 'আবশ্যক: ISLAM, HINDUISM, BUDDHISM, CHRISTIANITY অথবা OTHER।';
      if (field === 'nameEn' || field === 'nameBn') instruction = 'আবশ্যক: শিক্ষার্থীর নথিতে থাকা পূর্ণ নাম দিন।';
      if (field === 'dateOfBirth') instruction = 'আবশ্যক: YYYY-MM-DD ফরম্যাটে দিন।';
      if (field === 'birthCertificateNo') instruction = 'আবশ্যক: ১৭ ডিজিটের নম্বর দিন।';
      if (field === 'boardRegistrationNo') instruction = 'ঐচ্ছিক: বোর্ড রেজিস্ট্রেশন কার্ডের নম্বর (৮–১৪ ডিজিট)। ষষ্ঠ শ্রেণিতে যে নম্বর পেয়েছে সেটাই দিন।';
      if (field === 'boardRoll') instruction = 'ঐচ্ছিক: বোর্ড রেজিস্ট্রেশন কার্ডের Roll No./ID (৪–১০ ডিজিট)। এটা ক্লাস রোল নয়।';
      if (field === 'className') {
        instruction = classes.length
          ? `ডাটাবেজের শ্রেণির নাম: ${classes.map((item) => item.name).join(', ')}`
          : 'ডাটাবেজে থাকা শ্রেণির নাম হুবহু দিন।';
      }
      if (field === 'sectionName') {
        instruction = sections.length
          ? `শাখার নাম: ${Array.from(new Set(sections.map((item) => item.name))).join(', ')}`
          : 'নির্বাচিত শ্রেণির ডাটাবেজে থাকা শাখার নাম দিন।';
      }
      if (field === 'groupName') {
        instruction = groups.length
          ? `বিভাগের নাম: ${groups.map((item) => item.name).join(', ')}`
          : 'শ্রেণিতে বিভাগ প্রযোজ্য হলে ডাটাবেজের নাম দিন।';
      }
      if (field === 'optionalSubjectName') {
        instruction = '৯ম/১০ম শ্রেণিতে প্রযোজ্য ঐচ্ছিক বিষয়ের ডাটাবেজে থাকা নাম দিন।';
      }
      if (field === 'roll') instruction = 'আবশ্যক: নির্বাচিত শিক্ষাবর্ষে শ্রেণি ও শাখার অনন্য রোল।';
      if (field === 'admissionType') instruction = 'NEW, TRANSFER অথবা READMISSION; ফাঁকা থাকলে শ্রেণির ডিফল্ট প্রযোজ্য হবে।';
      if (field === 'photo') instruction = 'ঐচ্ছিক: ছবি URL দিন; স্থানীয় কম্পিউটারের path ব্যবহার করবেন না।';
      if (field === 'sameAsPermanent') instruction = 'TRUE হলে বর্তমান ঠিকানা স্থায়ী ঠিকানা থেকে নেওয়া হবে; অন্যথায় FALSE দিন।';
      if (field === 'fatherAlive' || field === 'motherAlive' || field === 'hasSeparateGuardian') {
        instruction = 'TRUE অথবা FALSE দিন।';
      }
      if (field.startsWith('permanent')) {
        instruction = 'ম্যানুয়াল ফর্মের স্থায়ী ঠিকানার একই অংশের সাথে হুবহু মিলিয়ে দিন।';
      }
      if (field.startsWith('present')) {
        instruction = 'sameAsPermanent=FALSE হলে ম্যানুয়াল ফর্মের বর্তমান ঠিকানার একই অংশ পূরণ করুন।';
      }
      if (field === 'prevExamGpa') {
        instruction = '০ থেকে ৫-এর মধ্যে প্রকৃত GPA দিন; একই মান দুই GPA field-এ পাঠানো হবে।';
      }
      if (field === 'admissionDate' || field === 'transferCertificateDate') {
        instruction = 'ঐচ্ছিক: YYYY-MM-DD ফরম্যাটে প্রকৃত তারিখ দিন।';
      }
      if (textFields.has(field)) {
        instruction += ' Excel-এ এই কলাম Text format করে তথ্য দিন, যাতে শুরুর শূন্য বা সব ডিজিট অক্ষত থাকে।';
      }
      return {
        'কলাম': field,
        'নির্দেশনা': instruction,
      };
    });

    const templateSheet = toSheetData([...STUDENT_IMPORT_HEADERS], []);
    const guideSheet = toSheetData(['কলাম', 'নির্দেশনা'], guideRows);

    await writeXlsxFile([
      {
        sheet: 'শিক্ষার্থী_তথ্য',
        data: templateSheet.data,
        columns: templateSheet.headers.map((header) => ({
          width: Math.max(header.length + 4, 18),
        })),
      },
      {
        sheet: 'নির্দেশিকা',
        data: guideSheet.data,
        columns: [{ width: 32 }, { width: 88 }],
      },
    ]).toFile('butphs-student-import-template.xlsx');
    toast.success('খালি শিক্ষার্থী আমদানি টেমপ্লেট ডাউনলোড হয়েছে।');
  };

  const handleFile = async (file: File) => {
    setRows([]);
    setFileName('');
    setReport(null);
    try {
      const isCsv = file.name.toLowerCase().endsWith('.csv');
      const rawRows: unknown[][] = isCsv
        ? parseCsvRows(await file.text())
        : await readSheet(file);

      if (!rawRows.length) {
        toast.error('ফাইলে কোনো ডাটা শিট পাওয়া যায়নি।');
        return;
      }

      const [headerRow, ...dataRows] = rawRows;
      const headers = (headerRow ?? []).map((h) => String(h ?? '').trim());
      const rawJson: Record<string, unknown>[] = dataRows
        .filter((row) => row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== ''))
        .map((row) => {
          const obj: Record<string, unknown> = {};
          headers.forEach((header, idx) => {
            if (header) obj[header] = row[idx] ?? '';
          });
          return obj;
        });

      if (!rawJson.length) {
        toast.error('ফাইলে কোনো শিক্ষার্থীর সারি পাওয়া যায়নি।');
        return;
      }

      if (rawJson.length > 500) {
        toast.error('একবারে সর্বোচ্চ ৫০০ জন শিক্ষার্থীর তথ্য আপলোড করা যাবে।');
        return;
      }

      const dateFields = new Set(['dateOfBirth', 'admissionDate', 'transferCertificateDate']);
      const mapped: StudentImportRow[] = rawJson.map((record, index) => {
        const importValues = Object.fromEntries(
          STUDENT_IMPORT_HEADERS.map((field) => [
            field,
            dateFields.has(field)
              ? parseExcelDate(record[field])
              : formatCellValue(record[field]),
          ])
        ) as Pick<StudentImportRow, (typeof STUDENT_IMPORT_HEADERS)[number]>;

        return {
          ...importValues,
          rowNumber: index + 2,
          nameEn: formatCellValue(record.nameEn ?? record['ইংরেজি নাম']),
          nameBn: formatCellValue(record.nameBn ?? record['বাংলা নাম']),
          gender: formatCellValue(record.gender ?? record['লিঙ্গ']),
          dateOfBirth: parseExcelDate(record.dateOfBirth ?? record['জন্ম তারিখ']),
          birthCertificateNo: formatCellValue(
            record.birthCertificateNo ?? record['জন্ম নিবন্ধন']
          ),
          religion: formatCellValue(record.religion ?? record['ধর্ম']),
          className: formatCellValue(record.className ?? record['শ্রেণি']),
          sectionName: formatCellValue(record.sectionName ?? record['শাখা']),
          groupName: formatCellValue(record.groupName ?? record['বিভাগ']),
          roll: formatCellValue(record.roll ?? record['রোল']),
          presentAddress: formatCellValue(record.presentAddress ?? record['বর্তমান ঠিকানা']),
          permanentAddress: formatCellValue(record.permanentAddress ?? record['স্থায়ী ঠিকানা']),
          previousGpa: formatCellValue(record.previousGpa),
          parentName: formatCellValue(record.parentName),
          parentPhone: formatCellValue(record.parentPhone),
          parentRelation: formatCellValue(record.parentRelation),
        };
      });

      setRows(mapped);
      setFileName(file.name);
      setReport(null);
      setFilterTab('all');
      toast.success(`${formatNumber(mapped.length, 'bn')}টি সারি প্রিভিউয়ের জন্য লোড হয়েছে।`);
    } catch {
      toast.error('ফাইলটি পড়া যায়নি। অনুগ্রহ করে সঠিক .xlsx, .xls অথবা .csv ফাইল আপলোড করুন।');
    }
  };

  const resetAll = () => {
    setRows([]);
    setFileName('');
    setReport(null);
    setSearch('');
    setFilterTab('all');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const commit = async () => {
    if (invalidCount > 0) {
      toast.error('সব সারির ত্রুটি সংশোধন না করা পর্যন্ত আমদানি করা যাবে না।');
      return;
    }
    const ready = validatedRows.filter((row) => row.isValid && row.payload);
    if (!ready.length) {
      toast.error('ভর্তির জন্য কোনো বৈধ সারি পাওয়া যায়নি।');
      return;
    }
    try {
      const payloadRows = ready.map((row) => ({
        ...row.payload,
        rowNumber: row.rowNumber,
      }));
      const res = await importStudents({
        academicYearId: importYearId,
        rows: payloadRows,
      }).unwrap();

      setReport(res);
      const failedRows = new Set(res.errors.map((error) => error.row));
      const remainingRows = ready
        .filter((row) => failedRows.has(row.rowNumber))
        .map(({ payload: _payload, ...row }) => row);
      setRows(remainingRows);
      if (remainingRows.length === 0) setFileName('');
      if (res.created > 0) {
        toast.success(`${formatNumber(res.created, 'bn')} জন শিক্ষার্থী সফলভাবে ভর্তি হয়েছে।`);
      }
      if (res.failed > 0) {
        toast.error(`${formatNumber(res.failed, 'bn')}টি সারিতে ব্যাকএন্ড যাচাইয়ে ত্রুটি পাওয়া গেছে।`);
      }
    } catch (err) {
      toast.error(errorMessage(err, 'বাল্ক আমদানি সম্পন্ন করা যায়নি।'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action & Template Download Card */}
      <Card className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-foreground">
                {'পূর্ণাঙ্গ অ্যাডমিশন এক্সেল বা CSV থেকে শিক্ষার্থী ভর্তি'}
              </h2>
              {activeYear && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                  {`শিক্ষাবর্ষ: ${activeYear.name}`}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {'খালি টেমপ্লেটে ম্যানুয়াল অ্যাডমিন ফর্মের শিক্ষার্থী, অভিভাবক, ঠিকানা, ভর্তি ও পূর্ববর্তী শিক্ষার তথ্যের কলাম রয়েছে। আপলোডের পর প্রতিটি সারি যাচাই করুন; কোনো নমুনা শিক্ষার্থীর তথ্য টেমপ্লেটে নেই।'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button type="button" variant="outline" onClick={handleDownloadTemplate}>
              <Download className="w-4 h-4" />
              <span>{'খালি এক্সেল টেমপ্লেট (.xlsx)'}</span>
            </Button>
            {rows.length > 0 && (
              <Button type="button" variant="ghost" onClick={resetAll}>
                <RotateCcw className="w-4 h-4" />
                <span>{'রিসেট'}</span>
              </Button>
            )}
          </div>
        </div>

        {/* Drag & Drop Upload Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void handleFile(dropped);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/50 hover:bg-surface-muted/40'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.currentTarget.value = '';
            }}
          />
          <div className="flex flex-col items-center gap-2.5">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              {fileName ? <FileSpreadsheet className="w-6 h-6" /> : <UploadCloud className="w-6 h-6" />}
            </div>
            {fileName ? (
              <>
                <p className="text-base font-semibold text-foreground">{fileName}</p>
                <p className="text-sm text-muted-foreground">
                  {`মোট ${formatNumber(rows.length, 'bn')}টি সারি লোড হয়েছে · নতুন ফাইল নির্বাচন করতে এখানে ক্লিক করুন`}
                </p>
              </>
            ) : (
              <>
                <p className="text-base font-semibold text-foreground">
                  {'এক্সেল (.xlsx, .xls) অথবা CSV ফাইল এখানে টেনে আনুন বা ক্লিক করে নির্বাচন করুন'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {'সর্বোচ্চ ৫০০ জন শিক্ষার্থীর পূর্ণাঙ্গ তথ্য একবারে আপলোড ও যাচাই করা যাবে'}
                </p>
              </>
            )}
          </div>
        </div>
      </Card>

      {/* Server Import Result Banner */}
      {report && (
        <Card className="p-5 sm:p-6 border-primary/30 bg-primary/5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-primary shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-foreground">
                  {`${formatNumber(report.created, 'bn')} জন শিক্ষার্থী সফলভাবে ডাটাবেজে ভর্তি হয়েছে`}
                </h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {`মোট প্রেরিত: ${formatNumber(report.total, 'bn')} · সফল: ${formatNumber(report.created, 'bn')} · ব্যর্থ: ${formatNumber(report.failed, 'bn')}`}
                </p>
              </div>
            </div>
            <Link href="/admin/students">
              <Button size="sm" variant="primary">
                <Users className="w-4 h-4" />
                <span>{'শিক্ষার্থী তালিকায় যান'}</span>
              </Button>
            </Link>
          </div>

          {report.errors.length > 0 && (
            <div className="rounded-xl border border-destructive/30 bg-surface p-4 space-y-2">
              <p className="text-sm font-semibold text-destructive">
                {'নিম্নোক্ত সারিসমূহ ব্যাকএন্ড যাচাইয়ে ভর্তি হয়নি:'}
              </p>
              <ul className="space-y-1 text-sm text-foreground max-h-48 overflow-y-auto">
                {report.errors.map((err, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                    <span>
                      <strong>{`সারি ${formatNumber(err.row, 'bn')}${err.studentName ? ` (${err.studentName})` : ''}:`}</strong>{' '}
                      {err.message}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      )}

      {/* Preview & Validation Section */}
      {rows.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-4 sm:p-5">
              <p className="text-sm font-medium text-muted-foreground">{'মোট আপলোডকৃত সারি'}</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-1">
                {formatNumber(validatedRows.length, 'bn')}
              </p>
            </Card>
            <Card className="p-4 sm:p-5">
              <p className="text-sm font-medium text-muted-foreground">{'ভর্তির জন্য প্রস্তুত (বৈধ)'}</p>
              <p className="text-2xl font-bold text-primary tabular-nums mt-1">
                {formatNumber(validCount, 'bn')}
              </p>
            </Card>
            <Card className="p-4 sm:p-5">
              <p className="text-sm font-medium text-muted-foreground">{'সংশোধন প্রয়োজন (ত্রুটিপূর্ণ)'}</p>
              <p className={`text-2xl font-bold tabular-nums mt-1 ${invalidCount > 0 ? 'text-destructive' : 'text-foreground'}`}>
                {formatNumber(invalidCount, 'bn')}
              </p>
            </Card>
          </div>

          <Card className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'all', label: `সকল (${formatNumber(validatedRows.length, 'bn')})` },
                    { key: 'valid', label: `বৈধ (${formatNumber(validCount, 'bn')})` },
                    { key: 'invalid', label: `ত্রুটিপূর্ণ (${formatNumber(invalidCount, 'bn')})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setFilterTab(t.key)}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition cursor-pointer ${
                      filterTab === t.key
                        ? 'bg-primary text-white border-primary'
                        : 'bg-surface text-foreground border-border hover:bg-surface-muted'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={'নাম, শ্রেণি, রোল বা মোবাইল দিয়ে খুঁজুন...'}
                  className="pl-9"
                />
              </div>
            </div>

            <div className="overflow-x-auto border border-border rounded-2xl">
              <table className="w-full text-base text-left border-collapse">
                <thead className="bg-surface-muted/70 border-b border-border text-sm font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">{'সারি'}</th>
                    <th className="px-4 py-3 whitespace-nowrap">{'শিক্ষার্থী'}</th>
                    <th className="px-4 py-3 whitespace-nowrap">{'শ্রেণি, শাখা ও রোল'}</th>
                    <th className="px-4 py-3 whitespace-nowrap">{'পিতা ও মাতা'}</th>
                    <th className="px-4 py-3 whitespace-nowrap">{'ঠিকানা ও পূর্ববর্তী স্কুল'}</th>
                    <th className="px-4 py-3 whitespace-nowrap">{'পূর্ণ তথ্য'}</th>
                    <th className="px-4 py-3 whitespace-nowrap">{'যাচাই অবস্থা'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRows.map((row) => (
                    <tr key={row.rowNumber} className="hover:bg-surface-muted/40">
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">
                        {formatNumber(row.rowNumber, 'bn')}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{row.nameBn || row.nameEn || '—'}</p>
                        {row.nameBn && row.nameEn && (
                          <p className="text-sm text-muted-foreground">{row.nameEn}</p>
                        )}
                        {(row.gender || row.bloodGroup) && (
                          <p className="text-sm text-muted-foreground">
                            {[row.gender, row.bloodGroup, row.birthCertificateNo].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {row.className || '—'} {row.sectionName ? `· ${row.sectionName}` : ''}
                        </p>
                        <p className="text-sm text-muted-foreground tabular-nums">
                          {`রোল: ${row.roll || '—'}${row.groupName ? ` · ${row.groupName}` : ''}`}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {row.fatherNameBn || row.fatherNameEn || row.fatherPhone ? (
                          <p className="text-sm text-foreground">
                            <strong>{'পিতা:'}</strong> {row.fatherNameBn || row.fatherNameEn || '—'}{' '}
                            {row.fatherPhone ? `(${row.fatherPhone})` : ''}
                          </p>
                        ) : null}
                        {row.motherNameBn || row.motherNameEn || row.motherPhone ? (
                          <p className="text-sm text-muted-foreground">
                            <strong>{'মাতা:'}</strong> {row.motherNameBn || row.motherNameEn || '—'}{' '}
                            {row.motherPhone ? `(${row.motherPhone})` : ''}
                          </p>
                        ) : null}
                        {!row.fatherNameEn && !row.fatherPhone && !row.motherNameEn && !row.motherPhone && (
                          <p className="text-sm text-foreground">
                            {row.legalGuardianNameBn || row.legalGuardianNameEn || row.parentName || '—'}{' '}
                            {row.legalGuardianPhone || row.parentPhone ? `(${row.legalGuardianPhone || row.parentPhone})` : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-foreground line-clamp-1">
                          {[
                            row.presentVillage,
                            row.presentPostOffice,
                            row.presentPostCode,
                            row.presentUpazila,
                            row.presentDistrict,
                          ]
                            .filter(Boolean)
                            .join(', ') ||
                            row.presentAddress ||
                            row.permanentAddress ||
                            '—'}
                        </p>
                        {row.previousSchoolName && (
                          <p className="text-sm text-muted-foreground line-clamp-1">{row.previousSchoolName}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <details className="max-w-sm">
                          <summary className="cursor-pointer text-sm font-medium text-primary">
                            {'সব ফিল্ড দেখুন'}
                          </summary>
                          <dl className="mt-2 grid grid-cols-1 gap-1 text-xs">
                            {[
                              ...STUDENT_IMPORT_HEADERS,
                              'previousGpa',
                              'parentName',
                              'parentPhone',
                              'parentRelation',
                              'presentAddress',
                              'permanentAddress',
                            ].map((field) => (
                              <div key={field} className="grid grid-cols-2 gap-2">
                                <dt className="font-semibold text-muted-foreground">{field}</dt>
                                <dd className="break-all text-foreground">{row[field] || '—'}</dd>
                              </div>
                            ))}
                          </dl>
                        </details>
                      </td>
                      <td className="px-4 py-3">
                        {row.isValid ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 border border-emerald-500/25">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {'প্রস্তুত'}
                          </span>
                        ) : (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-destructive/10 text-destructive border border-destructive/25">
                              <AlertCircle className="w-3.5 h-3.5" />
                              {'ত্রুটি'}
                            </span>
                            <p className="text-sm text-destructive">{row.issues.join(' · ')}</p>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <p className="text-sm text-muted-foreground">
                {invalidCount > 0
                ? `${formatNumber(invalidCount, 'bn')}টি ত্রুটিপূর্ণ সারি সংশোধন না করা পর্যন্ত কোনো শিক্ষার্থী আমদানি করা যাবে না।`
                : `সকল ${formatNumber(validCount, 'bn')}টি সারি ভর্তির জন্য প্রস্তুত।`}
              </p>
              <Button
                variant="primary"
                disabled={isLoading || validCount === 0 || invalidCount > 0}
                onClick={commit}
              >
                <UploadCloud className="w-4 h-4" />
                <span>
                  {isLoading
                    ? 'ভর্তি প্রক্রিয়া চলছে...'
                    : `বৈধ শিক্ষার্থীরা ভর্তি করুন (${formatNumber(validCount, 'bn')} জন)`}
                </span>
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
