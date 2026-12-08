import { useMemo } from 'react';
import { buildScheduleView, type SchoolScheduleView } from '@/src/lib/classRoutine';
import { useGetSchoolScheduleQuery } from '../api/institution.api';

/**
 * Live school-wide schedule (weekly holidays, working days, class periods and
 * tiffin break) from `GET /institution/schedule`. Admins manage it at
 * `/admin/academic/school-schedule`. Until the request resolves (or if it
 * fails) the built-in defaults are returned so grids can still render.
 */
export function useSchoolSchedule(): SchoolScheduleView & {
  isLoading: boolean;
  isError: boolean;
} {
  const { data, isLoading, isError } = useGetSchoolScheduleQuery();
  return useMemo(
    () => ({ ...buildScheduleView(data), isLoading, isError }),
    [data, isLoading, isError]
  );
}
