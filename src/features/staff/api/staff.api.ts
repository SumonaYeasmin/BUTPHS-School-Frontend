import { baseApi } from '@/src/lib/api/base-api';
import { env } from '@/src/lib/env';
import { setCredentials } from '@/src/store/slices/authSlice';
import type { RootState } from '@/src/store/store';
import type { CardStatus, StaffType } from '@/src/types/enums';
import type {
  Department,
  Staff,
  StaffStructure,
  StudentRFIDcard,
} from '@/src/types/entities';

export interface StaffProfileData extends Staff {
  department: Department | null;
  teacherAssignments: {
    isActive: boolean;
    id: string;
    section: { name: string } | null;
    classSubject: { subject: { name: string } };
  }[];
  sectionClassTeachers: {
    id: string;
    section: { name: string; schoolClass: { name: string } };
  }[];
}

export interface StaffWorkspace {
  departments: (Pick<Department, 'id' | 'name' | 'status'> & {
    staffTypes: StaffType[];
  })[];
  /** Post hierarchy per staff type, highest post first (rank 1). */
  designationRanks?: Partial<Record<string, { rank: number; label: string }[]>>;
  /** Deduplicated rank + DB designations per staff type. */
  designationsByType?: Partial<Record<StaffType, string[]>>;
  staffStructures: (Pick<
    StaffStructure,
    'id' | 'designation' | 'staffType' | 'departmentId' | 'isActive'
  > & {
    totalPositions?: number;
    filledPositions?: number;
    vacantPositions?: number;
  })[];
}

export interface StaffPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface StaffPageResult {
  items: Staff[];
  meta: StaffPaginationMeta;
}

export interface StaffStatistics {
  totalStaff: number;
  activeStaff: number;
  activeNonTeachers: number;
  activeTeachers: number;
  activeOfficers: number;
  activeEmployees: number;
  formerTeachers: number;
  formerStaff: number;
  mpo?: {
    activeStaff: number;
    activeTeachers: number;
    activeNonTeachers: number;
  };
}

export interface StaffQueryParams {
  staffType?: string;
  status?: string;
  isFormer?: boolean;
  isMpo?: boolean;
  departmentId?: string;
  employmentType?: string;
  /** Post rank within staffType (1 = highest); 999 = not in the hierarchy */
  designationRank?: number;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?:
    | 'displayOrder'
    | 'joiningDate'
    | 'name'
    | 'createdAt'
    | 'rank'
    | 'employeeId';
  sortOrder?: 'asc' | 'desc';
}

type Envelope<T> = { data: T };

export const staffApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getStaffWorkspace: builder.query<StaffWorkspace, void>({
      query: () => ({ url: '/staff/options' }),
      transformResponse: (response: Envelope<StaffWorkspace>) => response.data,
      providesTags: ['Staff'],
    }),
    getStaffProfile: builder.query<StaffProfileData, string>({
      query: (id) => ({ url: `/staff/${id}` }),
      transformResponse: (response: Envelope<StaffProfileData>) => response.data,
      providesTags: ['Staff'],
    }),
    archiveStaffStructure: builder.mutation<void, string>({
      query: (id) => ({ url: `/staff/structures/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Staff', 'Institution', 'Audit'],
    }),
    getStaffPage: builder.query<StaffPageResult, StaffQueryParams | void>({
      query: (params) => ({
        url: '/staff',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: (
        response: Envelope<Staff[]> & { meta?: StaffPaginationMeta }
      ): StaffPageResult => ({
        items: response.data ?? [],
        meta: response.meta ?? {
          total: response.data?.length ?? 0,
          page: 1,
          limit: 15,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }),
      providesTags: ['Staff'],
    }),
    getStaffStatistics: builder.query<StaffStatistics, void>({
      query: () => ({ url: '/staff/statistics', method: 'GET' }),
      transformResponse: (response: Envelope<StaffStatistics>) => response.data,
      providesTags: ['Staff'],
    }),
    getStaff: builder.query<Staff[], StaffQueryParams | void>({
      query: (params) => ({
        url: '/staff',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: (response: Envelope<Staff[]>) => response.data,
      providesTags: ['Staff'],
    }),
    createStaff: builder.mutation<Staff, FormData | Partial<Staff>>({
      query: (body) => ({ url: '/staff', method: 'POST', body }),
      invalidatesTags: ['Staff', 'Institution', 'Audit'],
    }),
    updateStaff: builder.mutation<
      Staff,
      { id: string; body: FormData | Partial<Staff> }
    >({
      query: ({ id, body }) => ({ url: `/staff/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Staff', 'Institution', 'Audit'],
    }),
    updateOwnTeacherProfile: builder.mutation<Staff, FormData>({
      query: (body) => ({ url: '/staff/me', method: 'PATCH', body }),
      transformResponse: (response: Envelope<Staff>) => response.data,
      invalidatesTags: ['AuthProfile', 'Staff', 'Institution'],
      async onQueryStarted(_body, { dispatch, getState, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null);
        if (!result) return;
        const { accessToken, user } = (getState() as RootState).auth;
        const staff = result.data;
        if (accessToken && user && staff.userId === user.id && staff.status === 'ACTIVE') {
          dispatch(setCredentials({
            accessToken,
            user: { ...user, name: staff.name, designation: staff.designation },
          }));
        }
      },
    }),
    deleteStaff: builder.mutation<void, string>({
      query: (id) => ({ url: `/staff/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Staff', 'Institution', 'Audit'],
    }),
    deactivateStaff: builder.mutation<Staff, string>({
      query: (id) => ({ url: `/staff/${id}/deactivate`, method: 'PATCH' }),
      transformResponse: (response: Envelope<Staff>) => response.data,
      invalidatesTags: ['Staff', 'Institution', 'Audit'],
    }),
    createStaffPortalAccount: builder.mutation<
      Staff,
      { id: string; portalRole?: 'TEACHER' | 'ACCOUNTANT' }
    >({
      query: ({ id, portalRole }) => ({
        url: `/staff/${id}/portal-account`,
        method: 'POST',
        body: portalRole ? { portalRole } : {},
      }),
      transformResponse: (response: Envelope<Staff>) => response.data,
      invalidatesTags: ['Staff', 'Institution', 'Audit'],
    }),
    toggleStaffPortalAccess: builder.mutation<
      Staff,
      { id: string; isActive: boolean }
    >({
      query: ({ id, isActive }) => ({
        url: `/staff/${id}/portal-access`,
        method: 'PATCH',
        body: { isActive },
      }),
      transformResponse: (response: Envelope<Staff>) => response.data,
      invalidatesTags: ['Staff', 'Institution', 'Audit'],
    }),
    saveDepartment: builder.mutation<Department, Partial<Department>>({
      query: ({ id, ...body }) => ({
        url: id ? `/staff/departments/${id}` : '/staff/departments',
        method: id ? 'PATCH' : 'POST',
        body,
      }),
      invalidatesTags: ['Staff', 'Audit'],
    }),
    removeDepartment: builder.mutation<{ id: string }, { id: string }>({
      query: ({ id }) => ({ url: `/staff/departments/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Staff', 'Audit'],
    }),
    saveStaffStructure: builder.mutation<StaffStructure, Partial<StaffStructure>>({
      query: ({ id, ...body }) => ({
        url: id ? `/staff/structures/${id}` : '/staff/structures',
        method: id ? 'PATCH' : 'POST',
        body,
      }),
      invalidatesTags: ['Staff', 'Institution', 'Audit'],
    }),
  }),
});

export const {
  useGetStaffQuery,
  useGetStaffPageQuery,
  useGetStaffStatisticsQuery,
  useGetStaffWorkspaceQuery,
  useGetStaffProfileQuery,
  useArchiveStaffStructureMutation,
  useCreateStaffMutation,
  useUpdateStaffMutation,
  useUpdateOwnTeacherProfileMutation,
  useDeleteStaffMutation,
  useDeactivateStaffMutation,
  useCreateStaffPortalAccountMutation,
  useToggleStaffPortalAccessMutation,
  useSaveDepartmentMutation,
  useRemoveDepartmentMutation,
  useSaveStaffStructureMutation,
} = staffApi;

export function resolveStaffPhotoUrl(photo?: string | null): string | null {
  if (!photo) return null;
  if (photo.startsWith('http://') || photo.startsWith('https://') || photo.startsWith('data:')) {
    return photo;
  }
  if (photo.startsWith('/')) {
    return `${env.NEXT_PUBLIC_API_URL.replace(/\/$/, '')}${photo}`;
  }
  return photo;
}
