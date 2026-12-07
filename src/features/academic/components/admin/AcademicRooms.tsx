'use client';

import React, { useMemo, useState } from 'react';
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
  EmptyState,
  LoadingSkeleton,
} from '@/src/components/shared/Feedback';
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

interface RoomFormState {
  roomNumber: string;
  name: string;
  nameBn: string;
  building: string;
  floor: string;
  roomType: RoomType;
  capacity: string;
  description: string;
  isActive: boolean;
}

const INITIAL_FORM: RoomFormState = {
  roomNumber: '',
  name: '',
  nameBn: '',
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
  const [form, setForm] = useState<RoomFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SchoolRoom | null>(null);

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
    setForm(INITIAL_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (room: SchoolRoom) => {
    setEditingRoom(room);
    setForm({
      roomNumber: room.roomNumber,
      name: room.name,
      nameBn: room.nameBn ?? '',
      building: room.building ?? '',
      floor: room.floor ?? '',
      roomType: room.roomType,
      capacity: room.capacity !== null && room.capacity !== undefined ? String(room.capacity) : '',
      description: room.description ?? '',
      isActive: room.isActive,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingRoom(null);
    setForm(INITIAL_FORM);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const roomNumber = form.roomNumber.trim();
    const name = form.name.trim() || (form.nameBn.trim() ? `Room ${roomNumber}` : '');

    if (!roomNumber) {
      setFormError('কক্ষ নম্বর লিখুন।');
      return;
    }
    if (!name) {
      setFormError('কক্ষের নাম লিখুন।');
      return;
    }

    let parsedCapacity: number | undefined;
    if (form.capacity.trim()) {
      const n = Number(form.capacity.trim());
      if (!Number.isInteger(n) || n < 1 || n > 1000) {
        setFormError('আসন সংখ্যা ১ থেকে ১০০০-এর মধ্যে একটি পূর্ণসংখ্যা হতে হবে।');
        return;
      }
      parsedCapacity = n;
    }

    setFormError(null);

    try {
      if (editingRoom) {
        await updateRoom({
          id: editingRoom.id,
          roomNumber,
          name,
          nameBn: form.nameBn.trim() || undefined,
          building: form.building.trim() || undefined,
          floor: form.floor.trim() || undefined,
          roomType: form.roomType,
          capacity: parsedCapacity,
          description: form.description.trim() || undefined,
          isActive: form.isActive,
        }).unwrap();
        toast.success('কক্ষের তথ্য সফলভাবে হালনাগাদ হয়েছে।');
      } else {
        await createRoom({
          roomNumber,
          name,
          nameBn: form.nameBn.trim() || undefined,
          building: form.building.trim() || undefined,
          floor: form.floor.trim() || undefined,
          roomType: form.roomType,
          capacity: parsedCapacity,
          description: form.description.trim() || undefined,
          isActive: form.isActive,
        }).unwrap();
        toast.success('নতুন কক্ষ সফলভাবে যুক্ত হয়েছে।');
      }
      closeModal();
    } catch (err) {
      const msg = errorMessage(err, 'কক্ষ সংরক্ষণ করা যায়নি।');
      setFormError(msg);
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 flex items-start justify-between gap-3">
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

        <Card className="p-5 flex items-start justify-between gap-3">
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

        <Card className="p-5 flex items-start justify-between gap-3">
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

            <div className="w-full sm:w-48">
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

            <div className="w-full sm:w-40">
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

          <Button type="button" variant="primary" size="sm" onClick={openCreateModal} className="h-10 px-4">
            <Plus className="w-4 h-4 mr-1.5" />
            {'নতুন কক্ষ যুক্ত করুন'}
          </Button>
        </div>
      </Card>

      {/* Rooms Table */}
      <Card className="overflow-hidden">
        {filteredRooms.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title={'কোনো কক্ষ পাওয়া যায়নি'}
              description={
                rooms.length === 0
                  ? 'ক্লাস রুটিনে কক্ষ নির্বাচন করতে প্রথমে কক্ষ যুক্ত করুন।'
                  : 'অনুসন্ধান বা ফিল্টারের সাথে মেলে এমন কোনো কক্ষ নেই।'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-base border-collapse min-w-[820px]">
              <thead className="bg-surface-muted/70 text-sm text-muted-foreground border-b border-border">
                <tr>
                  <th className="p-3.5 text-left font-semibold">{'কক্ষ নম্বর'}</th>
                  <th className="p-3.5 text-left font-semibold">{'কক্ষের নাম'}</th>
                  <th className="p-3.5 text-left font-semibold">{'ধরন'}</th>
                  <th className="p-3.5 text-left font-semibold">{'ভবন ও তলা'}</th>
                  <th className="p-3.5 text-center font-semibold">{'আসন'}</th>
                  <th className="p-3.5 text-center font-semibold">{'রুটিন ব্যবহার'}</th>
                  <th className="p-3.5 text-center font-semibold">{'অবস্থা'}</th>
                  <th className="p-3.5 text-right font-semibold">{'কাজ'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRooms.map((room) => (
                  <tr key={room.id} className="hover:bg-surface-muted/30 transition-colors">
                    <td className="p-3.5 font-bold text-primary tabular-nums">
                      {room.roomNumber}
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-foreground">
                        {room.nameBn || room.name}
                      </p>
                      {room.nameBn && room.name && room.nameBn !== room.name && (
                        <p className="text-xs text-muted-foreground mt-0.5">{room.name}</p>
                      )}
                    </td>
                    <td className="p-3.5">
                      <StatusBadge enumName="RoomType" value={room.roomType} />
                    </td>
                    <td className="p-3.5 text-sm text-muted-foreground">
                      <p className="text-foreground/90">{room.building || '—'}</p>
                      {room.floor && <p className="text-xs mt-0.5">{room.floor}</p>}
                    </td>
                    <td className="p-3.5 text-center tabular-nums text-sm font-medium">
                      {room.capacity ? `${formatNumber(room.capacity, 'bn')} জন` : '—'}
                    </td>
                    <td className="p-3.5 text-center tabular-nums text-sm text-muted-foreground">
                      {`${formatNumber(room._count?.classRoutines ?? 0, 'bn')}টি`}
                    </td>
                    <td className="p-3.5 text-center">
                      <StatusBadge
                        value={room.isActive ? 'ACTIVE' : 'INACTIVE'}
                        customLabel={room.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                        customTone={room.isActive ? 'success' : 'neutral'}
                      />
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Create / Edit Room Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingRoom ? 'কক্ষের তথ্য সম্পাদনা করুন' : 'নতুন কক্ষ যুক্ত করুন'}
        description={'ক্লাস রুটিনে ব্যবহারের জন্য কক্ষ নম্বর, নাম ও ধরন নির্ধারণ করুন।'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label={'কক্ষ নম্বর *'} required>
              <Input
                value={form.roomNumber}
                onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                placeholder={'যেমন: ১০১ বা ৩০২'}
              />
            </FormField>

            <FormField label={'কক্ষের ধরন'}>
              <Select
                value={form.roomType}
                onChange={(e) => setForm({ ...form, roomType: e.target.value as RoomType })}
              >
                {ROOM_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {ENUM_LABELS.RoomType?.[rt]?.bn ?? rt}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label={'বাংলা নাম (রুটিনে দেখাবে)'}>
              <Input
                value={form.nameBn}
                onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
                placeholder={'যেমন: রুম ১০১ বা বিজ্ঞান ল্যাব'}
              />
            </FormField>

            <FormField label={'ইংরেজি নাম *'} required>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={'যেমন: Room 101 বা Science Lab'}
              />
            </FormField>

            <FormField label={'ভবনের নাম'}>
              <Input
                value={form.building}
                onChange={(e) => setForm({ ...form, building: e.target.value })}
                placeholder={'যেমন: মূল একাডেমিক ভবন'}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-2.5">
              <FormField label={'তলা'}>
                <Input
                  value={form.floor}
                  onChange={(e) => setForm({ ...form, floor: e.target.value })}
                  placeholder={'যেমন: ২য় তলা'}
                />
              </FormField>

              <FormField label={'আসন সংখ্যা'}>
                <Input
                  type="number"
                  min={1}
                  max={1000}
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  placeholder={'৫০'}
                />
              </FormField>
            </div>
          </div>

          <FormField label={'বিবরণ / নোট'}>
            <Input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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
              <Switch
                checked={form.isActive}
                onChange={(checked) => setForm({ ...form, isActive: checked })}
              />
            </div>
          )}

          {formError && (
            <p className="text-xs font-medium text-destructive">{formError}</p>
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
