'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookMarked,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Layers,
  RotateCcw,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useGetPublicWebsiteAcademicsQuery } from '@/src/store/api';
import { formatNumber } from '@/src/lib/formatters';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { Button, Card, Input } from '@/src/components/ui/primitives';
import { BookType } from '@/src/types/enums';
import type {
  AcademicGroup,
  Book,
  ClassSubject,
  SchoolClass,
  Subject,
} from '@/src/types/entities';

const BOOK_TYPE_LABELS_BN: Record<BookType, string> = {
  [BookType.TEXTBOOK]: 'মূল পাঠ্যবই',
  [BookType.SUPPLEMENTARY]: 'সহায়ক পাঠ',
  [BookType.GRAMMAR]: 'ব্যাকরণ ও নির্মিতি',
  [BookType.REFERENCE]: 'রেফারেন্স',
};

function getGroupVisual(group: AcademicGroup) {
  const text = `${group.name} ${group.nameBn ?? ''}`.toLowerCase();
  if (text.includes('science') || text.includes('বিজ্ঞান')) {
    return {
      icon: FlaskConical,
      badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
    };
  }
  if (
    text.includes('commerce') ||
    text.includes('business') ||
    text.includes('ব্যবসায়') ||
    text.includes('ব্যবসায়')
  ) {
    return {
      icon: TrendingUp,
      badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    };
  }
  if (text.includes('humanities') || text.includes('arts') || text.includes('মানবিক')) {
    return {
      icon: BookOpen,
      badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    };
  }
  return {
    icon: Layers,
    badgeClass: 'bg-primary/10 text-primary border-primary/25',
  };
}

interface ClassTableRow {
  cs: ClassSubject;
  subject: Subject;
  group: AcademicGroup | null;
  books: Book[];
}

interface ClassTableGroup {
  key: 'common' | 'groupMandatory' | 'optional';
  title: string;
  badgeText: string;
  badgeTone: 'primary' | 'info' | 'warning';
  rows: ClassTableRow[];
}

export function PublicSubjectsPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteAcademicsQuery();
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [groupFilter, setGroupFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});

  const activeAcademicYear = useMemo(() => {
    const years = db?.academicYears ?? [];
    return years.find((y) => y.isActive) ?? years[0] ?? null;
  }, [db?.academicYears]);

  const classes = useMemo<SchoolClass[]>(() => {
    return (db?.classes ?? [])
      .filter((c) => c.isActive)
      .slice()
      .sort((a, b) => a.numericValue - b.numericValue);
  }, [db?.classes]);

  const groups = useMemo<AcademicGroup[]>(() => {
    return (db?.academicGroups ?? []).filter((g) => g.isActive);
  }, [db?.academicGroups]);

  const subjects = useMemo<Subject[]>(() => {
    return (db?.subjects ?? [])
      .filter((s) => s.isActive)
      .slice()
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [db?.subjects]);

  const activeBooks = useMemo<Book[]>(() => {
    return (db?.books ?? [])
      .filter((b) => b.isActive)
      .slice()
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [db?.books]);

  const activeClassSubjects = useMemo<ClassSubject[]>(() => {
    const all = (db?.classSubjects ?? []).filter((cs) => cs.isActive);
    if (!activeAcademicYear) return all.slice().sort((a, b) => a.displayOrder - b.displayOrder);
    const forYear = all.filter((cs) => cs.academicYearId === activeAcademicYear.id);
    const source = forYear.length > 0 ? forYear : all;
    return source.slice().sort((a, b) => a.displayOrder - b.displayOrder);
  }, [db?.classSubjects, activeAcademicYear]);

  const classById = useMemo(() => {
    const map = new Map<string, SchoolClass>();
    for (const cls of classes) map.set(cls.id, cls);
    return map;
  }, [classes]);

  const groupById = useMemo(() => {
    const map = new Map<string, AcademicGroup>();
    for (const grp of groups) map.set(grp.id, grp);
    return map;
  }, [groups]);

  const subjectById = useMemo(() => {
    const map = new Map<string, Subject>();
    for (const sub of subjects) map.set(sub.id, sub);
    return map;
  }, [subjects]);

  const booksByClassSubject = useMemo(() => {
    const map = new Map<string, Book[]>();
    for (const book of activeBooks) {
      const key = `${book.classId}:${book.subjectId}`;
      const existing = map.get(key) ?? [];
      existing.push(book);
      map.set(key, existing);
    }
    return map;
  }, [activeBooks]);

  const booksBySubjectId = useMemo(() => {
    const map = new Map<string, Book[]>();
    for (const book of activeBooks) {
      const existing = map.get(book.subjectId) ?? [];
      existing.push(book);
      map.set(book.subjectId, existing);
    }
    return map;
  }, [activeBooks]);

  const subjectCountByClassId = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const cs of activeClassSubjects) {
      const set = map.get(cs.classId) ?? new Set<string>();
      set.add(cs.subjectId);
      map.set(cs.classId, set);
    }
    return map;
  }, [activeClassSubjects]);

  const classHasStreamSplit = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const cs of activeClassSubjects) {
      if (cs.groupId) map.set(cs.classId, true);
    }
    return map;
  }, [activeClassSubjects]);

  const matchesSearch = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (subject: Subject, cs?: ClassSubject) => {
      if (!q) return true;

      const textMatch =
        subject.name.toLowerCase().includes(q) ||
        (subject.nameBn?.toLowerCase().includes(q) ?? false) ||
        (cs?.subjectCode?.toLowerCase().includes(q) ?? false);
      if (textMatch) return true;

      const booksToCheck = cs
        ? booksByClassSubject.get(`${cs.classId}:${subject.id}`) ?? []
        : booksBySubjectId.get(subject.id) ?? [];

      return booksToCheck.some(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          (b.bookCode?.toLowerCase().includes(q) ?? false)
      );
    };
  }, [search, booksByClassSubject, booksBySubjectId]);

  const selectedClass = useMemo(
    () => (selectedClassId === 'ALL' ? null : classById.get(selectedClassId) ?? null),
    [selectedClassId, classById]
  );

  const selectedClassSupportsStreams = selectedClass
    ? Boolean(classHasStreamSplit.get(selectedClass.id))
    : false;

  const selectedClassUsesBoardCode = selectedClass ? Boolean(selectedClass.hasBoardCode) : false;

  // Per-class structured table groups
  const selectedClassTableGroups = useMemo<ClassTableGroup[]>(() => {
    if (!selectedClass) return [];

    const classRows = activeClassSubjects.filter((cs) => cs.classId === selectedClass.id);
    const commonRows: ClassTableRow[] = [];
    const groupMandatoryRows: ClassTableRow[] = [];
    const optionalRows: ClassTableRow[] = [];

    for (const cs of classRows) {
      const subject = subjectById.get(cs.subjectId);
      if (!subject) continue;
      if (!matchesSearch(subject, cs)) continue;

      if (groupFilter && selectedClassSupportsStreams) {
        if (cs.groupId !== null && cs.groupId !== groupFilter) continue;
      }

      const row: ClassTableRow = {
        cs,
        subject,
        group: cs.groupId ? groupById.get(cs.groupId) ?? null : null,
        books: booksByClassSubject.get(`${cs.classId}:${cs.subjectId}`) ?? [],
      };

      if (cs.isOptional) {
        optionalRows.push(row);
      } else if (cs.groupId) {
        groupMandatoryRows.push(row);
      } else {
        commonRows.push(row);
      }
    }

    const result: ClassTableGroup[] = [];
    if (commonRows.length > 0) {
      result.push({
        key: 'common',
        title: 'সাধারণ বাধ্যতামূলক বিষয়সমূহ',
        badgeText: 'বাধ্যতামূলক',
        badgeTone: 'primary',
        rows: commonRows,
      });
    }
    if (groupMandatoryRows.length > 0) {
      result.push({
        key: 'groupMandatory',
        title: 'বিভাগভিত্তিক আবশ্যিক বিষয়সমূহ',
        badgeText: 'বিভাগভিত্তিক',
        badgeTone: 'info',
        rows: groupMandatoryRows,
      });
    }
    if (optionalRows.length > 0) {
      result.push({
        key: 'optional',
        title: 'ঐচ্ছিক / ৪র্থ বিষয়সমূহ',
        badgeText: 'ঐচ্ছিক / ৪র্থ',
        badgeTone: 'warning',
        rows: optionalRows,
      });
    }

    return result;
  }, [
    selectedClass,
    activeClassSubjects,
    subjectById,
    groupById,
    booksByClassSubject,
    matchesSearch,
    groupFilter,
    selectedClassSupportsStreams,
  ]);

  const selectedClassSummary = useMemo(() => {
    if (!selectedClass) return { totalSubjects: 0, totalBooks: 0 };
    const allRows = selectedClassTableGroups.flatMap((g) => g.rows);
    const uniqueSubIds = new Set(allRows.map((r) => r.subject.id));
    const uniqueBookIds = new Set<string>();
    for (const r of allRows) {
      for (const b of r.books) uniqueBookIds.add(b.id);
    }
    return {
      totalSubjects: uniqueSubIds.size,
      totalBooks: uniqueBookIds.size,
    };
  }, [selectedClass, selectedClassTableGroups]);

  // All-classes directory rows (pure Subject + NCTB Books)
  const allClassesRows = useMemo(() => {
    return subjects
      .map((subject) => {
        const mappings = activeClassSubjects.filter((cs) => cs.subjectId === subject.id);
        const mappedClassIds = new Set(mappings.map((m) => m.classId));
        const rawBooks = (booksBySubjectId.get(subject.id) ?? []).filter(
          (b) => mappedClassIds.size === 0 || mappedClassIds.has(b.classId)
        );
        const uniqueBookNames = new Map<string, Book>();
        for (const book of rawBooks) {
          if (!uniqueBookNames.has(book.name)) uniqueBookNames.set(book.name, book);
        }

        const q = search.trim().toLowerCase();
        if (q) {
          const nameMatched =
            subject.name.toLowerCase().includes(q) ||
            (subject.nameBn?.toLowerCase().includes(q) ?? false);
          const bookMatched = Array.from(uniqueBookNames.values()).some(
            (b) =>
              b.name.toLowerCase().includes(q) ||
              (b.bookCode?.toLowerCase().includes(q) ?? false)
          );
          if (!nameMatched && !bookMatched) return null;
        }

        return {
          subject,
          books: Array.from(uniqueBookNames.values()),
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);
  }, [subjects, activeClassSubjects, search, booksBySubjectId]);

  const handleClassTabClick = (classId: string) => {
    setSelectedClassId(classId);
    if (classId === 'ALL' || !classHasStreamSplit.get(classId)) {
      setGroupFilter('');
    }
  };

  const hasActiveFilter = selectedClassId !== 'ALL' || Boolean(groupFilter) || Boolean(search);

  const handleResetFilters = () => {
    setSelectedClassId('ALL');
    setGroupFilter('');
    setSearch('');
  };

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <LoadingSkeleton rows={8} />
      </div>
    );
  }
  if (isError || !db) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  let runningRowNumber = 0;
  const classTableColSpan =
    3 + (selectedClassUsesBoardCode ? 1 : 0) + (selectedClassSupportsStreams ? 1 : 0);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'হোম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <Link href="/academics" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'একাডেমিক'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <span className="text-foreground font-bold">{'কারিকুলাম ও বিভাগ'}</span>
      </nav>

      <PageHeader
        titleBn="কারিকুলাম ও বিভাগ কাঠামো"
        titleEn="Curriculum & Academic Streams"
        subtitleBn="জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB) অনুমোদিত শ্রেণিভিত্তিক বিষয়, বিভাগ ও নির্ধারিত পাঠ্যবইয়ের পূর্ণাঙ্গ তালিকা।"
        subtitleEn="Complete NCTB-aligned structure of classes, academic streams, subjects, and textbooks."
        actions={
          activeAcademicYear ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-primary/10 border border-primary/20 text-primary text-sm font-semibold font-bn">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {'চলমান শিক্ষাবর্ষ:'} {activeAcademicYear.name}
              </span>
            </div>
          ) : null
        }
      />

      {/* Balanced 12-Column Editorial Split: Left Class Navigator + Right Curriculum Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sticky Class Navigation Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-24">
          <Card className="p-4 space-y-3">
            <div className="pb-2 border-b border-border">
              <h2 className="text-base font-bold text-foreground font-bn">{'শ্রেণি নির্বাচন'}</h2>
              <p className="text-sm text-muted-foreground font-bn mt-0.5">
                {'বিষয় ও পাঠ্যবই দেখতে শ্রেণি বেছে নিন'}
              </p>
            </div>

            <nav aria-label="শ্রেণি তালিকা" className="space-y-1.5">
              <button
                type="button"
                onClick={() => handleClassTabClick('ALL')}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors font-bn border ${
                  selectedClassId === 'ALL'
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-surface hover:bg-surface-muted text-foreground border-transparent'
                }`}
              >
                <span>{'সকল শ্রেণি'}</span>
                <span
                  className={`px-2 py-0.5 rounded text-sm tabular-nums ${
                    selectedClassId === 'ALL'
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-surface-muted text-muted-foreground'
                  }`}
                >
                  {formatNumber(subjects.length, 'bn')}
                </span>
              </button>

              {classes.map((cls) => {
                const count = subjectCountByClassId.get(cls.id)?.size ?? 0;
                const active = selectedClassId === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => handleClassTabClick(cls.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors font-bn border ${
                      active
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-surface hover:bg-surface-muted text-foreground border-transparent'
                    }`}
                  >
                    <span>{cls.nameBn ?? cls.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-sm tabular-nums ${
                        active
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : 'bg-surface-muted text-muted-foreground'
                      }`}
                    >
                      {formatNumber(count, 'bn')}
                    </span>
                  </button>
                );
              })}
            </nav>
          </Card>
        </aside>

        {/* Right Main Curriculum Panel (~1020px width for crisp readable table proportions) */}
        <div className="lg:col-span-9 space-y-5 min-w-0">
          {/* Mobile/Tablet Horizontal Class Tabs */}
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => handleClassTabClick('ALL')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 font-bn border ${
                selectedClassId === 'ALL'
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-surface text-foreground border-border hover:bg-surface-muted'
              }`}
            >
              <span>{'সকল শ্রেণি'}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-sm tabular-nums ${
                  selectedClassId === 'ALL'
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : 'bg-surface-muted text-muted-foreground'
                }`}
              >
                {formatNumber(subjects.length, 'bn')}
              </span>
            </button>

            {classes.map((cls) => {
              const count = subjectCountByClassId.get(cls.id)?.size ?? 0;
              const active = selectedClassId === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => handleClassTabClick(cls.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 font-bn border ${
                    active
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-surface text-foreground border-border hover:bg-surface-muted'
                  }`}
                >
                  <span>{cls.nameBn ?? cls.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-sm tabular-nums ${
                      active
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-surface-muted text-muted-foreground'
                    }`}
                  >
                    {formatNumber(count, 'bn')}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Bar & Contextual Class 9–10 Academic Stream Selector */}
          <Card className="p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    selectedClassUsesBoardCode
                      ? 'বিষয়ের নাম, বোর্ড কোড বা পাঠ্যবইয়ের নাম খুঁজুন...'
                      : 'বিষয় বা পাঠ্যবইয়ের নাম খুঁজুন...'
                  }
                  className="pl-9 font-bn"
                />
              </div>

              {hasActiveFilter && (
                <Button variant="outline" onClick={handleResetFilters} className="font-bn shrink-0">
                  <RotateCcw className="w-4 h-4" />
                  {'রিসেট'}
                </Button>
              )}
            </div>

            {/* Stream Pills appear ONLY when Class 9 or Class 10 is active */}
            {selectedClassSupportsStreams && groups.length > 0 && (
              <div className="pt-3 border-t border-border/70 flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground font-bn mr-1">
                  {'বিভাগ:'}
                </span>
                <button
                  type="button"
                  onClick={() => setGroupFilter('')}
                  className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors font-bn border ${
                    groupFilter === ''
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-surface-muted/70 text-foreground border-border hover:bg-surface-muted'
                  }`}
                >
                  {'সকল বিভাগ'}
                </button>

                {groups.map((grp) => {
                  const visual = getGroupVisual(grp);
                  const Icon = visual.icon;
                  const active = groupFilter === grp.id;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => setGroupFilter(active ? '' : grp.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors font-bn border ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-surface-muted/70 text-foreground border-border hover:bg-surface-muted'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{grp.nameBn ?? grp.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Main Curriculum Table Area */}
          {selectedClass ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-1">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg sm:text-xl font-bold text-foreground font-bn">
                      {selectedClass.nameBn ?? selectedClass.name} {'— কারিকুলাম ও পাঠ্যবই তালিকা'}
                    </h2>
                    {groupFilter && groupById.get(groupFilter) && (
                      <StatusBadge
                        value={groupFilter}
                        customLabel={`${groupById.get(groupFilter)?.nameBn ?? ''} বিভাগ`}
                        customTone="primary"
                        className="text-sm px-2.5 py-0.5"
                      />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground font-bn mt-0.5">
                    {selectedClassUsesBoardCode
                      ? 'নির্বাচিত শ্রেণির বিষয়, বোর্ড বিষয় কোড এবং NCTB নির্ধারিত পাঠ্যপুস্তকসমূহ।'
                      : 'নির্বাচিত শ্রেণির সকল বিষয় এবং NCTB নির্ধারিত পাঠ্যপুস্তকসমূহ।'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 text-sm font-semibold font-bn">
                  <span className="px-3 py-1 rounded-md bg-surface border border-border text-foreground tabular-nums">
                    {'মোট বিষয়:'} {formatNumber(selectedClassSummary.totalSubjects, 'bn')}{'টি'}
                  </span>
                  <span className="px-3 py-1 rounded-md bg-surface border border-border text-primary tabular-nums">
                    {'নির্ধারিত বই:'} {formatNumber(selectedClassSummary.totalBooks, 'bn')}{'টি'}
                  </span>
                </div>
              </div>

              {selectedClassSummary.totalSubjects === 0 ? (
                <EmptyState
                  title="কোনো বিষয় পাওয়া যায়নি"
                  description="অনুসন্ধান বা ফিল্টারের সাথে মিলে যাওয়া কোনো বিষয় এই শ্রেণিতে পাওয়া যায়নি।"
                  action={
                    hasActiveFilter ? (
                      <Button variant="outline" onClick={handleResetFilters} className="font-bn">
                        {'ফিল্টার পরিষ্কার করুন'}
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <>
                  {/* Desktop Clean Grouped Curriculum Table */}
                  <Card className="hidden md:block overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-border bg-surface-muted/70 text-sm font-semibold text-foreground font-bn">
                            <th className="py-3 px-3 lg:py-3.5 lg:px-4 w-12 lg:w-14 text-center">{'ক্র.'}</th>
                            <th
                              className={`py-3 px-3 lg:py-3.5 lg:px-4 ${
                                selectedClassSupportsStreams ? 'w-[26%] lg:w-[28%]' : 'w-[38%]'
                              }`}
                            >
                              {'বিষয়ের নাম'}
                            </th>
                            {selectedClassUsesBoardCode && (
                              <th className="py-3 px-3 lg:py-3.5 lg:px-4 w-24 lg:w-28 text-center whitespace-nowrap">
                                {'বিষয় কোড'}
                              </th>
                            )}
                            {selectedClassSupportsStreams && (
                              <th className="py-3 px-3 lg:py-3.5 lg:px-4 w-36 lg:w-44">{'বিভাগ'}</th>
                            )}
                            <th className="py-3 px-3 lg:py-3.5 lg:px-4">{'নির্ধারিত পাঠ্যবই (NCTB)'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/70">
                          {selectedClassTableGroups.map((section) => (
                            <React.Fragment key={section.key}>
                              <tr className="bg-surface-muted/40">
                                <td colSpan={classTableColSpan} className="py-2.5 px-3 lg:px-4">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-sm font-bold text-foreground font-bn">
                                      {section.title}
                                    </span>
                                    <StatusBadge
                                      value={section.badgeText}
                                      customLabel={`${section.badgeText} (${formatNumber(section.rows.length, 'bn')}টি)`}
                                      customTone={section.badgeTone}
                                      className="text-sm px-2.5 py-0.5"
                                    />
                                  </div>
                                </td>
                              </tr>
                              {section.rows.map((row) => {
                                runningRowNumber += 1;
                                return (
                                  <tr
                                    key={row.cs.id}
                                    className="hover:bg-surface-muted/25 transition-colors align-top"
                                  >
                                    <td className="py-3 px-3 lg:py-3.5 lg:px-4 text-center text-sm font-semibold text-muted-foreground tabular-nums font-bn">
                                      {formatNumber(runningRowNumber, 'bn')}
                                    </td>
                                    <td className="py-3 px-3 lg:py-3.5 lg:px-4">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-bold text-sm lg:text-base text-foreground font-bn">
                                          {row.subject.nameBn ?? row.subject.name}
                                        </span>
                                        {row.cs.isOptional && !selectedClassSupportsStreams && (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-warning/10 border border-warning/30 text-warning text-sm font-medium font-bn">
                                            {'ঐচ্ছিক / ৪র্থ'}
                                          </span>
                                        )}
                                      </div>
                                      {row.subject.nameBn && row.subject.name !== row.subject.nameBn && (
                                        <div className="text-sm text-muted-foreground mt-0.5">
                                          {row.subject.name}
                                        </div>
                                      )}
                                    </td>

                                    {selectedClassUsesBoardCode && (
                                      <td className="py-3 px-3 lg:py-3.5 lg:px-4 text-center">
                                        {row.cs.subjectCode ? (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-muted border border-border text-sm font-mono font-semibold text-foreground whitespace-nowrap">
                                            {row.cs.subjectCode}
                                          </span>
                                        ) : (
                                          <span className="text-sm text-muted-foreground">{'—'}</span>
                                        )}
                                      </td>
                                    )}

                                    {selectedClassSupportsStreams && (
                                      <td className="py-3 px-3 lg:py-3.5 lg:px-4">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          {row.group ? (
                                            <span
                                              className={`inline-flex items-center px-2.5 py-0.5 rounded border text-sm font-medium font-bn ${getGroupVisual(row.group).badgeClass}`}
                                            >
                                              {row.group.nameBn ?? row.group.name}
                                            </span>
                                          ) : (
                                            <span className="text-sm font-medium text-muted-foreground font-bn">
                                              {'কমন (সব বিভাগ)'}
                                            </span>
                                          )}
                                          {row.cs.isOptional && (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-warning/10 border border-warning/30 text-warning text-sm font-medium font-bn">
                                              {'৪র্থ বিষয়'}
                                            </span>
                                          )}
                                        </div>
                                      </td>
                                    )}

                                    <td className="py-3 px-3 lg:py-3.5 lg:px-4">
                                      {row.books.length > 0 ? (
                                        <ul className="space-y-1">
                                          {row.books.map((book) => (
                                            <li
                                              key={book.id}
                                              className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-bn"
                                            >
                                              <BookMarked className="w-3.5 h-3.5 text-primary shrink-0" />
                                              <span className="font-medium text-foreground">
                                                {book.name}
                                                {selectedClassUsesBoardCode && book.bookCode
                                                  ? ` (${book.bookCode})`
                                                  : ''}
                                              </span>
                                              {book.type !== BookType.TEXTBOOK && (
                                                <span className="text-muted-foreground">
                                                  {`· ${BOOK_TYPE_LABELS_BN[book.type] ?? book.type}`}
                                                </span>
                                              )}
                                            </li>
                                          ))}
                                        </ul>
                                      ) : (
                                        <span className="text-sm text-muted-foreground font-bn">
                                          {'তালিকাভুক্ত বই নেই'}
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </React.Fragment>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>

                  {/* Mobile Clean Divided List */}
                  <Card className="md:hidden overflow-hidden divide-y divide-border">
                    {selectedClassTableGroups.map((section) => (
                      <div key={section.key}>
                        <div className="bg-surface-muted/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-border">
                          <span className="text-sm font-bold text-foreground font-bn">
                            {section.title}
                          </span>
                          <StatusBadge
                            value={section.badgeText}
                            customLabel={`${formatNumber(section.rows.length, 'bn')}টি`}
                            customTone={section.badgeTone}
                            className="text-sm px-2 py-0.5"
                          />
                        </div>
                        <div className="divide-y divide-border/70">
                          {section.rows.map((row) => (
                            <div key={row.cs.id} className="p-4 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h3 className="text-base font-bold text-foreground font-bn">
                                    {row.subject.nameBn ?? row.subject.name}
                                  </h3>
                                  {row.subject.nameBn && row.subject.name !== row.subject.nameBn && (
                                    <p className="text-sm text-muted-foreground">{row.subject.name}</p>
                                  )}
                                </div>
                                {selectedClassUsesBoardCode && row.cs.subjectCode && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-muted border border-border text-sm font-mono font-semibold text-foreground shrink-0">
                                    {row.cs.subjectCode}
                                  </span>
                                )}
                              </div>

                              {((selectedClassSupportsStreams && row.group) || row.cs.isOptional) && (
                                <div className="flex flex-wrap gap-1.5">
                                  {selectedClassSupportsStreams && row.group && (
                                    <span
                                      className={`inline-flex items-center px-2 py-0.5 rounded border text-sm font-medium font-bn ${getGroupVisual(row.group).badgeClass}`}
                                    >
                                      {row.group.nameBn ?? row.group.name}
                                    </span>
                                  )}
                                  {row.cs.isOptional && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-warning/10 border border-warning/30 text-warning text-sm font-medium font-bn">
                                      {'ঐচ্ছিক / ৪র্থ বিষয়'}
                                    </span>
                                  )}
                                </div>
                              )}

                              {row.books.length > 0 && (
                                <ul className="space-y-1 pt-1">
                                  {row.books.map((book) => (
                                    <li
                                      key={book.id}
                                      className="flex items-center gap-1.5 text-sm text-foreground font-bn"
                                    >
                                      <BookMarked className="w-3.5 h-3.5 text-primary shrink-0" />
                                      <span>
                                        {book.name}
                                        {selectedClassUsesBoardCode && book.bookCode
                                          ? ` (${book.bookCode})`
                                          : ''}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </Card>
                </>
              )}
            </div>
          ) : allClassesRows.length === 0 ? (
            <EmptyState
              title="কোনো বিষয় পাওয়া যায়নি"
              description="অনুসন্ধান বা ফিল্টার পরিবর্তন করে পুনরায় চেষ্টা করুন।"
              action={
                hasActiveFilter ? (
                  <Button variant="outline" onClick={handleResetFilters} className="font-bn">
                    {'ফিল্টার পরিষ্কার করুন'}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground font-bn">
                <span>
                  {'সকল শ্রেণির সমন্বিত তালিকা — মোট'}{' '}
                  <strong className="text-foreground tabular-nums">
                    {formatNumber(allClassesRows.length, 'bn')}
                  </strong>
                  {'টি বিষয় প্রদর্শিত হচ্ছে। শ্রেণিভিত্তিক বিস্তারিত দেখতে বাম পাশ থেকে শ্রেণি বেছে নিন।'}
                </span>
              </div>

              {/* Desktop Clean 3-Column Master Curriculum Table inside col-span-9 */}
              <Card className="hidden md:block overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted/70 text-sm font-semibold text-foreground font-bn">
                        <th className="py-3 px-3 lg:py-3.5 lg:px-4 w-12 lg:w-14 text-center">{'ক্র.'}</th>
                        <th className="py-3 px-3 lg:py-3.5 lg:px-4 w-[38%]">{'বিষয়ের নাম'}</th>
                        <th className="py-3 px-3 lg:py-3.5 lg:px-4">{'নির্ধারিত পাঠ্যবই (NCTB)'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {allClassesRows.map((row, index) => {
                        const isExpanded = Boolean(expandedSubjects[row.subject.id]);
                        const visibleBooks = isExpanded ? row.books : row.books.slice(0, 3);
                        const hiddenBookCount = row.books.length - visibleBooks.length;

                        return (
                          <tr
                            key={row.subject.id}
                            className="hover:bg-surface-muted/25 transition-colors align-top"
                          >
                            <td className="py-3 px-3 lg:py-3.5 lg:px-4 text-center text-sm font-semibold text-muted-foreground tabular-nums font-bn">
                              {formatNumber(index + 1, 'bn')}
                            </td>
                            <td className="py-3 px-3 lg:py-3.5 lg:px-4">
                              <div className="font-bold text-sm lg:text-base text-foreground font-bn">
                                {row.subject.nameBn ?? row.subject.name}
                              </div>
                              {row.subject.nameBn && row.subject.name !== row.subject.nameBn && (
                                <div className="text-sm text-muted-foreground mt-0.5">
                                  {row.subject.name}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 lg:py-3.5 lg:px-4">
                              {row.books.length > 0 ? (
                                <div className="space-y-1">
                                  <ul className="space-y-1">
                                    {visibleBooks.map((book) => (
                                      <li
                                        key={book.id}
                                        className="flex items-center gap-1.5 text-sm text-foreground font-bn"
                                      >
                                        <BookMarked className="w-3.5 h-3.5 text-primary shrink-0" />
                                        <span>{book.name}</span>
                                      </li>
                                    ))}
                                  </ul>
                                  {hiddenBookCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedSubjects((prev) => ({
                                          ...prev,
                                          [row.subject.id]: true,
                                        }))
                                      }
                                      className="inline-flex items-center text-sm font-semibold text-primary hover:underline font-bn mt-1"
                                    >
                                      +{formatNumber(hiddenBookCount, 'bn')}{'টি আরও বই দেখুন'}
                                    </button>
                                  )}
                                  {isExpanded && row.books.length > 3 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedSubjects((prev) => ({
                                          ...prev,
                                          [row.subject.id]: false,
                                        }))
                                      }
                                      className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground font-bn mt-1"
                                    >
                                      {'সংক্ষিপ্ত করুন'}
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-sm text-muted-foreground font-bn">
                                  {'তালিকাভুক্ত বই নেই'}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Mobile Clean Divided Subject List */}
              <Card className="md:hidden overflow-hidden divide-y divide-border/70">
                {allClassesRows.map((row, index) => (
                  <div key={row.subject.id} className="p-4 space-y-2">
                    <div>
                      <h3 className="text-base font-bold text-foreground font-bn">
                        {formatNumber(index + 1, 'bn')}{'. '}
                        {row.subject.nameBn ?? row.subject.name}
                      </h3>
                      {row.subject.nameBn && row.subject.name !== row.subject.nameBn && (
                        <p className="text-sm text-muted-foreground mt-0.5">{row.subject.name}</p>
                      )}
                    </div>

                    {row.books.length > 0 && (
                      <ul className="space-y-1 pt-1">
                        {row.books.map((book) => (
                          <li
                            key={book.id}
                            className="flex items-center gap-1.5 text-sm text-foreground font-bn"
                          >
                            <BookMarked className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>{book.name}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
