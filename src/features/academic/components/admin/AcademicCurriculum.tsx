'use client';

import React, { Suspense, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ListChecks } from 'lucide-react';
import { Button, Modal, SegmentedTabs } from '@/src/components/ui/primitives';
import type { AcademicYear } from '@/src/types/entities';
import { SubjectCatalogPanel } from './academic/panels/SubjectCatalogPanel';
import { ClassSubjectsPanel } from './academic/panels/ClassSubjectsPanel';
import { BooksPanel } from './academic/panels/BooksPanel';

function AcademicCurriculumInner({
  year,
  section,
}: {
  year: AcademicYear;
  section: 'curriculum' | 'books' | 'catalog';
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlTab = searchParams.get('tab');
  const initialView: 'curriculum' | 'books' =
    urlTab === 'books' || (urlTab !== 'curriculum' && section === 'books')
      ? 'books'
      : 'curriculum';
  const urlClassId = searchParams.get('classId') ?? '';

  const [activeView, setActiveView] = useState<'curriculum' | 'books'>(initialView);
  const [selectedClassId, setSelectedClassId] = useState<string>(urlClassId);
  const [catalogOpen, setCatalogOpen] = useState(section === 'catalog');

  const syncUrl = (nextTab: 'curriculum' | 'books', nextClassId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', nextTab);
    if (nextClassId) {
      params.set('classId', nextClassId);
    } else {
      params.delete('classId');
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleTabChange = (val: string) => {
    const nextTab = val === 'books' ? 'books' : 'curriculum';
    setActiveView(nextTab);
    syncUrl(nextTab, selectedClassId);
  };

  const handleClassChange = (classId: string) => {
    setSelectedClassId(classId);
    syncUrl(activeView, classId);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <SegmentedTabs
          value={activeView}
          onChange={handleTabChange}
          items={[
            {
              value: 'curriculum',
              label: 'শ্রেণির বিষয়',
            },
            {
              value: 'books',
              label: 'পাঠ্যবই',
            },
          ]}
        />

        <Button type="button" variant="outline" onClick={() => setCatalogOpen(true)}>
          <ListChecks className="w-4 h-4" />
          {'মাস্টার বিষয় তালিকা'}
        </Button>
      </div>

      {activeView === 'curriculum' ? (
        <ClassSubjectsPanel
          year={year}
          initialClassId={selectedClassId}
          onClassChange={handleClassChange}
        />
      ) : (
        <BooksPanel
          year={year}
          initialClassId={selectedClassId}
          onClassChange={handleClassChange}
        />
      )}

      <Modal
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        title={'মাস্টার বিষয় তালিকা'}
        description={'নতুন বা কাস্টম কোনো বিষয় প্রয়োজন হলে এখান থেকে যোগ বা সম্পাদনা করুন।'}
        size="xl"
      >
        <SubjectCatalogPanel />
      </Modal>
    </div>
  );
}

export function AcademicCurriculum({
  year,
  section,
}: {
  year: AcademicYear;
  section: 'curriculum' | 'books' | 'catalog';
}) {
  return (
    <Suspense fallback={null}>
      <AcademicCurriculumInner year={year} section={section} />
    </Suspense>
  );
}
