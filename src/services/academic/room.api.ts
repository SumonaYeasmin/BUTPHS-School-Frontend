import { schoolApi } from '@/src/store/api';
import type { SchoolRoom } from '@/src/types/entities';
import type { RoomType } from '@/src/types/enums';

export interface CreateRoomPayload {
  roomNumber: string;
  name: string;
  nameBn?: string;
  building?: string;
  floor?: string;
  roomType?: RoomType;
  capacity?: number;
  description?: string;
  isActive?: boolean;
}

export interface UpdateRoomPayload extends Partial<CreateRoomPayload> {
  id: string;
}

export interface QueryRoomParams {
  isActive?: boolean;
  roomType?: RoomType;
  search?: string;
}

export const roomApi = schoolApi.injectEndpoints({
  endpoints: (builder) => ({
    getRooms: builder.query<SchoolRoom[], QueryRoomParams | void>({
      query: (params) => ({
        url: '/academic/rooms',
        method: 'GET',
        params: params || undefined,
      }),
      transformResponse: (response: any) => {
        const raw = response?.data ?? response;
        return Array.isArray(raw) ? raw : [];
      },
      providesTags: ['Academic'],
    }),

    getRoomById: builder.query<SchoolRoom, string>({
      query: (id) => ({
        url: `/academic/rooms/${id}`,
        method: 'GET',
      }),
      transformResponse: (response: any) => response?.data ?? response,
      providesTags: (_result, _error, id) => [{ type: 'Academic', id }],
    }),

    createRoom: builder.mutation<SchoolRoom, CreateRoomPayload>({
      query: (body) => ({
        url: '/academic/rooms',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => response?.data ?? response,
      invalidatesTags: ['Academic', 'Bootstrap'],
    }),

    updateRoom: builder.mutation<SchoolRoom, UpdateRoomPayload>({
      query: ({ id, ...updateBody }) => ({
        url: `/academic/rooms/${id}`,
        method: 'PATCH',
        body: updateBody,
      }),
      transformResponse: (response: any) => response?.data ?? response,
      invalidatesTags: (_result, _error, { id }) => [
        'Academic',
        'Bootstrap',
        { type: 'Academic', id },
      ],
    }),

    deleteRoom: builder.mutation<{ id: string }, string>({
      query: (id) => ({
        url: `/academic/rooms/${id}`,
        method: 'DELETE',
      }),
      transformResponse: (response: any) => response?.data ?? response,
      invalidatesTags: ['Academic', 'Bootstrap'],
    }),
  }),
  overrideExisting: true,
});

export const {
  useGetRoomsQuery,
  useGetRoomByIdQuery,
  useCreateRoomMutation,
  useUpdateRoomMutation,
  useDeleteRoomMutation,
} = roomApi;
