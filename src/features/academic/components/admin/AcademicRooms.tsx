'use client';

import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, DoorOpen, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import {
  useCreateRoomMutation,
  useDeleteRoomMutation,
  useGetRoomsQuery,
  useUpdateRoomMutation,
} from '@/src/services/academic';
import {
  ConfirmDialog,
  LoadingSkeleton,
} from '@/src/components/shared/Feedback';
import { DataTable } from '@/src/components/shared/DataTable';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import {
  Button,
  Card,
  FormField,
  Input,
  Modal,
  Select,
  Switch,
} from '@/src/components/ui';
import { ENUM_LABELS } from '@/src/lib/constants/enums';
import { formatNumber } from '@/src/lib/formatters';
import type { SchoolRoom } from '@/src/types/entities';
import { RoomType } from '@/src/types/enums';

function errorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const e = err as { data?: { message?: string | string[] }; message?: string };
    const msg = e.data?.message || e.message;
    if (Array.isArray(msg)) return msg.join(', ');
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return fallback;
}

const roomFormSchema = z.object({
  roomNumber: z
    .string()
    .trim()
    .min(1, 'কক্ষ নম্বর লিখুন।')
    .max(50, 'কক্ষ নম্বর সর্বোচ্চ ৫০ অক্ষরের হতে পারে।'),
  name: z
    .string()
    .trim()
    .min(1, 'কক্ষের নাম লিখুন।')
    .max(120, 'কক্ষের নাম সর্বোচ্চ ১২০ অক্ষরের হতে পারে।'),
  building: z
    .string()
    .trim()
    .max(100, 'ভবনের নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে।'),
  floor: z
    .string()
    .trim()
    .max(50, 'তলার তথ্য সর্বোচ্চ ৫০ অক্ষরের হতে পারে।'),
  roomType: z.nativeEnum(RoomType),
  capacity: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      const n = Number(val);
      return Number.isInteger(n) && n >= 1 && n <= 1000;
    }, 'আসন সংখ্যা ১ থেকে ১০০০-এর মধ্যে একটি পূর্ণসংখ্যা হতে হবে।'),
  description: z
    .string()
    .trim()
    .max(500, 'বিবরণ সর্বোচ্চ ৫০০ অক্ষরের হতে পারে।'),
  isActive: z.boolean(),
});

type RoomFormValues = z.infer<typeof roomFormSchema>;

const INITIAL_FORM: RoomFormValues = {
  roomNumber: '',
  name: '',
  building: '',
  floor: '',
  roomType: RoomType.CLASSROOM,
  capacity: '',
  description: '',
  isActive: true,
};

const ROOM_TYPES = Object.values(RoomType);

export function AcademicRooms() {
  const { data: rooms = [], isLoading } = useGetRoomsQuery();
  const [createRoom, { isLoading: creating }] = useCreateRoomMutation();
  const [updateRoom, { isLoading: updating }] = useUpdateRoomMutation();
  const [deleteRoom, { isLoading: deleting }] = useDeleteRoomMutation();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | RoomType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<SchoolRoom | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SchoolRoom | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RoomFormValues>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: INITIAL_FORM,
  });

  const saving = creating || updating;

  const stats = useMemo(() => {
    const activeRooms = rooms.filter((r) => r.isActive);
    const totalCapacity = activeRooms.reduce((sum, r) => sum + (r.capacity ?? 0), 0);
    return {
      total: rooms.length,
      active: activeRooms.length,
      capacity: totalCapacity,
    };
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter((room) => {
      if (typeFilter !== 'ALL' && room.roomType !== typeFilter) return false;
      if (statusFilter === 'ACTIVE' && !room.isActive) return false;
      if (statusFilter === 'INACTIVE' && room.isActive) return false;
      if (q) {
        const hay = `${room.roomNumber} ${room.name} ${room.nameBn ?? ''} ${room.building ?? ''} ${room.floor ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rooms, typeFilter, statusFilter, search]);

  const openCreateModal = () => {
    setEditingRoom(null);
    reset(INITIAL_FORM);
    setServerError(null);
    setModalOpen(true);
  };

  const openEditModal = (room: SchoolRoom) => {
    setEditingRoom(room);
    reset({
      roomNumber: room.roomNumber,
      name: room.nameBn || room.name || '',
      building: room.building ?? '',
      floor: room.floor ?? '',
      roomType: room.roomType,
      capacity: room.capacity !== null && room.capacity !== undefined ? String(room.capacity) : '',
      description: room.description ?? '',
      isActive: room.isActive,
    });
    setServerError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingRoom(null);
    reset(INITIAL_FORM);
    setServerError(null);
  };

  const onSubmit = async (values: RoomFormValues) => {
    const parsedCapacity = values.capacity ? Number(values.capacity) : undefined;
    setServerError(null);

    try {
      if (editingRoom) {
        await updateRoom({
          id: editingRoom.id,
          roomNumber: values.roomNumber,
          name: values.name,
          nameBn: values.name,
          building: values.building || undefined,
          floor: values.floor || undefined,
          roomType: values.roomType,
          capacity: parsedCapacity,
          description: values.description || undefined,
          isActive: values.isActive,
        }).unwrap();
        toast.success('কক্ষের তথ্য সফলভাবে হালনাগাদ হয়েছে।');
      } else {
        await createRoom({
          roomNumber: values.roomNumber,
          name: values.name,
          nameBn: values.name,
          building: values.building || undefined,
          floor: values.floor || undefined,
          roomType: values.roomType,
          capacity: parsedCapacity,
          description: values.description || undefined,
          isActive: values.isActive,
        }).unwrap();
        toast.success('নতুন কক্ষ সফলভাবে যুক্ত হয়েছে।');
      }
      closeModal();
    } catch (err) {
      const msg = errorMessage(err, 'কক্ষ সংরক্ষণ করা যায়নি।');
      setServerError(msg);
      toast.error(msg);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRoom(deleteTarget.id).unwrap();
      toast.success('কক্ষ সফলভাবে মুছে ফেলা হয়েছে।');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(errorMessage(err, 'কক্ষ মুছে ফেলা যায়নি।'));
    }
  };

  if (isLoading) {
    return <LoadingSkeleton rows={6} />;
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card className="p-4 sm:p-5 flex items-start justify-between gap-2.5 sm:gap-3">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{'মোট নিবন্ধিত কক্ষ'}</p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold tabular-nums text-foreground">
              {formatNumber(stats.total, 'bn')}{' '}
              <span className="text-sm font-semibold text-muted-foreground">{'টি'}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <DoorOpen className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-4 sm:p-5 flex items-start justify-between gap-2.5 sm:gap-3">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{'সক্রিয় কক্ষ'}</p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold tabular-nums text-foreground">
              {formatNumber(stats.active, 'bn')}{' '}
              <span className="text-sm font-semibold text-muted-foreground">{'টি'}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-4 sm:p-5 flex items-start justify-between gap-2.5 sm:gap-3">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{'মোট আসন ধারণক্ষমতা'}</p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold tabular-nums text-foreground">
              {formatNumber(stats.capacity, 'bn')}{' '}
              <span className="text-sm font-semibold text-muted-foreground">{'জন'}</span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-warning/10 text-warning flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </Card>
      </div>

      {/* Toolbar & Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3 flex-1 min-w-[260px]">
            <div className="w-full sm:w-72">
              <FormField label={'অনুসন্ধান'}>
                <div className="relative">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={'কক্ষ নম্বর, নাম বা ভবন খুঁজুন...'}
                    className="pl-9 h-10"
                  />
                </div>
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full sm:contents">
              <div className="sm:w-48">
                <FormField label={'কক্ষের ধরন'}>
                  <Select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as 'ALL' | RoomType)}
                    className="h-10"
                  >
                    <option value="ALL">{'সকল ধরন'}</option>
                    {ROOM_TYPES.map((rt) => (
                      <option key={rt} value={rt}>
                        {ENUM_LABELS.RoomType?.[rt]?.bn ?? rt}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <div className="sm:w-40">
                <FormField label={'অবস্থা'}>
                  <Select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
                    }
                    className="h-10"
                  >
                    <option value="ALL">{'সকল'}</option>
                    <option value="ACTIVE">{'সক্রিয়'}</option>
                    <option value="INACTIVE">{'নিষ্ক্রিয়'}</option>
                  </Select>
                </FormField>
              </div>
            </div>
          </div>

          <Button type="button" variant="primary" size="sm" onClick={openCreateModal} className="h-10 px-4">
            <Plus className="w-4 h-4 mr-1.5" />
            {'নতুন কক্ষ যুক্ত করুন'}
          </Button>
        </div>
      </Card>

      {/* Rooms Table with Pagination */}
      <DataTable
        data={filteredRooms}
        hideToolbar
        pageSize={10}
        emptyTitle={
          rooms.length === 0
            ? 'কোনো কক্ষ পাওয়া যায়নি — ক্লাস রুটিনে কক্ষ নির্বাচন করতে প্রথমে কক্ষ যুক্ত করুন।'
            : 'অনুসন্ধান বা ফিল্টারের সাথে মেলে এমন কোনো কক্ষ নেই।'
        }
        columns={[
          {
            accessorKey: 'roomNumber',
            header: 'কক্ষ নম্বর',
            cell: ({ row }) => (
              <span className="font-bold text-primary tabular-nums whitespace-nowrap">
                {row.original.roomNumber}
              </span>
            ),
          },
          {
            accessorKey: 'name',
            header: 'কক্ষের নাম',
            cell: ({ row }) => {
              const room = row.original;
              return (
                <div>
                  <p className="font-semibold text-foreground">
                    {room.nameBn || room.name}
                  </p>
                  {room.nameBn && room.name && room.nameBn !== room.name && (
                    <p className="text-xs text-muted-foreground mt-0.5">{room.name}</p>
                  )}
                </div>
              );
            },
          },
          {
            accessorKey: 'roomType',
            header: 'ধরন',
            cell: ({ row }) => (
              <StatusBadge enumName="RoomType" value={row.original.roomType} />
            ),
          },
          {
            accessorKey: 'building',
            header: 'ভবন ও তলা',
            cell: ({ row }) => {
              const room = row.original;
              return (
                <div className="text-sm text-muted-foreground">
                  <p className="text-foreground/90">{room.building || '—'}</p>
                  {room.floor && <p className="text-xs mt-0.5">{room.floor}</p>}
                </div>
              );
            },
          },
          {
            accessorKey: 'capacity',
            header: () => <div className="text-center">আসন</div>,
            cell: ({ row }) => (
              <div className="text-center tabular-nums text-sm font-medium whitespace-nowrap">
                {row.original.capacity ? `${formatNumber(row.original.capacity, 'bn')} জন` : '—'}
              </div>
            ),
          },
          {
            id: 'routinesCount',
            header: () => <div className="text-center">রুটিন ব্যবহার</div>,
            enableSorting: false,
            cell: ({ row }) => (
              <div className="text-center tabular-nums text-sm text-muted-foreground whitespace-nowrap">
                {`${formatNumber(row.original._count?.classRoutines ?? 0, 'bn')}টি`}
              </div>
            ),
          },
          {
            accessorKey: 'isActive',
            header: () => <div className="text-center">অবস্থা</div>,
            cell: ({ row }) => {
              const room = row.original;
              return (
                <div className="text-center">
                  <StatusBadge
                    value={room.isActive ? 'ACTIVE' : 'INACTIVE'}
                    customLabel={room.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                    customTone={room.isActive ? 'success' : 'neutral'}
                  />
                </div>
              );
            },
          },
          {
            id: 'actions',
            header: () => <div className="text-right">কাজ</div>,
            enableSorting: false,
            cell: ({ row }) => {
              const room = row.original;
              return (
                <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditModal(room)}
                  >
                    <Pencil className="w-3.5 h-3.5 mr-1" />
                    {'সম্পাদনা'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={deleting}
                    onClick={() => setDeleteTarget(room)}
                    className="text-destructive hover:bg-destructive/10 hover:border-destructive/30"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" />
                    {'মুছুন'}
                  </Button>
                </div>
              );
            },
          },
        ]}
      />

      {/* Create / Edit Room Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingRoom ? 'কক্ষের তথ্য সম্পাদনা করুন' : 'নতুন কক্ষ যুক্ত করুন'}
        description={'ক্লাস রুটিনে ব্যবহারের জন্য কক্ষ নম্বর, নাম ও ধরন নির্ধারণ করুন।'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label={'কক্ষ নম্বর'} required error={errors.roomNumber?.message}>
              <Input
                {...register('roomNumber')}
                placeholder={'যেমন: ১০১ বা ৩০২'}
              />
            </FormField>

            <FormField label={'কক্ষের ধরন'} error={errors.roomType?.message}>
              <Controller
                name="roomType"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value as RoomType)}
                  >
                    {ROOM_TYPES.map((rt) => (
                      <option key={rt} value={rt}>
                        {ENUM_LABELS.RoomType?.[rt]?.bn ?? rt}
                      </option>
                    ))}
                  </Select>
                )}
              />
            </FormField>

            <div className="sm:col-span-2">
              <FormField label={'কক্ষের নাম'} required error={errors.name?.message}>
                <Input
                  {...register('name')}
                  placeholder={'যেমন: রুম ১০১ বা বিজ্ঞান ল্যাব'}
                />
              </FormField>
            </div>

            <FormField label={'ভবনের নাম'} error={errors.building?.message}>
              <Input
                {...register('building')}
                placeholder={'যেমন: মূল একাডেমিক ভবন'}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-2.5">
              <FormField label={'তলা'} error={errors.floor?.message}>
                <Input
                  {...register('floor')}
                  placeholder={'যেমন: ২য় তলা'}
                />
              </FormField>

              <FormField label={'আসন সংখ্যা'} error={errors.capacity?.message}>
                <Input
                  type="number"
                  min={1}
                  max={1000}
                  {...register('capacity')}
                  placeholder={'৫০'}
                />
              </FormField>
            </div>
          </div>

          <FormField label={'বিবরণ / নোট'} error={errors.description?.message}>
            <Input
              {...register('description')}
              placeholder={'ঐচ্ছিক: কোন শ্রেণি বা ব্যবহারিক কাজের জন্য নির্ধারিত'}
            />
          </FormField>

          {editingRoom && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-muted/50 border border-border">
              <div>
                <p className="text-sm font-semibold text-foreground">{'সক্রিয় কক্ষ'}</p>
                <p className="text-xs text-muted-foreground">
                  {'নিষ্ক্রিয় করলে নতুন ক্লাস রুটিনে এই কক্ষটি দেখানো হবে না।'}
                </p>
              </div>
              <Controller
                name="isActive"
                control={control}
                render={({ field }) => (
                  <Switch checked={field.value} onChange={field.onChange} />
                )}
              />
            </div>
          )}

          {serverError && (
            <p className="text-sm font-medium text-destructive">{serverError}</p>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" disabled={saving} onClick={closeModal}>
              {'বাতিল'}
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'সংরক্ষণ হচ্ছে...' : editingRoom ? 'আপডেট সংরক্ষণ করুন' : 'সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (deleting) return;
          setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        title={'কক্ষ মুছে ফেলুন'}
        description={
          deleteTarget
            ? `আপনি কি নিশ্চিতভাবে "${deleteTarget.nameBn || deleteTarget.name}" (${deleteTarget.roomNumber}) কক্ষটি মুছে ফেলতে চান?`
            : ''
        }
        confirmLabel={'মুছে ফেলুন'}
        destructive
        loading={deleting}
      />
    </div>
  );
}
