import { Suspense } from 'react';
import {
  TeacherMarksEntryPage,
} from '@/src/views/teacher/TeacherPages';
import { LoadingSkeleton } from '@/src/components/shared/Feedback';

export default function Page() {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <TeacherMarksEntryPage />
    </Suspense>
  );
}
