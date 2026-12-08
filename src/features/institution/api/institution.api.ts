import { baseApi } from '@/src/lib/api/base-api';
import type { SchoolScheduleSettings } from '@/src/lib/classRoutine';
import type { SchoolProfile } from '@/src/types/entities';
import type { WeekDay } from '@/src/types/enums';

export interface UpdateSchoolSchedulePayload {
  weeklyHolidays: WeekDay[];
  periods: Array<{ period: number; startTime: string; endTime: string }>;
  breakAfterPeriod: number | null;
  breakStartTime: string | null;
  breakEndTime: string | null;
}

export const institutionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getInstitutionProfile: builder.query<SchoolProfile | null, void>({
      query: () => ({
        url: '/institution/profile',
        method: 'GET',
      }),
      transformResponse: (res: { data: SchoolProfile | null }) => res.data,
      providesTags: ['Institution'],
    }),
    updateSchoolProfile: builder.mutation<SchoolProfile, Partial<SchoolProfile>>({
      query: (body) => ({
        url: '/admin/institution/profile',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Institution', 'Audit'],
    }),

    /** Weekly holidays, working days, period timings and tiffin break (public). */
    getSchoolSchedule: builder.query<SchoolScheduleSettings, void>({
      query: () => ({
        url: '/institution/schedule',
        method: 'GET',
      }),
      transformResponse: (res: { data: SchoolScheduleSettings }) => res.data,
      providesTags: ['Institution'],
    }),
    updateSchoolSchedule: builder.mutation<
      { schedule: SchoolScheduleSettings; syncedSlots: number },
      UpdateSchoolSchedulePayload
    >({
      query: (body) => ({
        url: '/institution/schedule',
        method: 'PUT',
        body,
      }),
      transformResponse: (res: {
        data: { schedule: SchoolScheduleSettings; syncedSlots: number };
      }) => res.data,
      // Routine slot times of the active year are re-synced on the server.
      invalidatesTags: ['Institution', 'Academic', 'Audit'],
    }),
  }),
});

export const {
  useGetInstitutionProfileQuery,
  useUpdateSchoolProfileMutation,
  useGetSchoolScheduleQuery,
  useUpdateSchoolScheduleMutation,
} = institutionApi;
