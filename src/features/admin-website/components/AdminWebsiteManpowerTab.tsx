'use client';

import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import {
  Button,
  Card,
  FormField,
  Input,
  Modal,
  Select,
} from '@/src/components/ui/primitives';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '@/src/components/shared/Feedback';
import { formatNumber } from '@/src/lib/formatters';
import { StaffType } from '@/src/types/enums';
import {
  useArchiveStaffStructureMutation,
  useGetStaffWorkspaceQuery,
  useSaveStaffStructureMutation,
} from '@/src/features/staff/api/staff.api';

const STAFF_TYPE_LABELS: Record<StaffType, string> = {
  [StaffType.TEACHER]: 'শিক্ষক',
  [StaffType.OFFICER]: 'কর্মকর্তা',
  [StaffType.EMPLOYEE]: 'কর্মচারী',
};

const STAFF_TYPE_ORDER: StaffType[] = [
  StaffType.TEACHER,
  StaffType.OFFICER,
  StaffType.EMPLOYEE,
];

interface ManpowerForm {
  id: string;
  staffType: StaffType;
  totalPositions: string;
}

const EMPTY_FORM: ManpowerForm = {
  id: '',
  staffType: StaffType.TEACHER,
  totalPositions: '1',
};

function getErrorMessage(error: unknown) {
  if (error && typeof error === 'object') {
    const data = (error as { data?: { message?: unknown } }).data;
    if (typeof data?.message === 'string') return data.message;
    if ('message' in error && typeof error.message === 'string') {
      return error.message;
    }
  }
  return 'জনবল কাঠামো সংরক্ষণ করা যায়নি।';
}

export function AdminWebsiteManpowerTab() {
  const {
    data: workspace,
    isLoading,
    isError,
    refetch,
  } = useGetStaffWorkspaceQuery();
  const [saveStaffStructure, { isLoading: isSaving }] =
    useSaveStaffStructureMutation();
  const [archiveStaffStructure, { isLoading: isDeleting }] =
    useArchiveStaffStructureMutation();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ManpowerForm>(EMPTY_FORM);

  if (isLoading && !workspace) return <LoadingSkeleton rows={5} />;
  if (isError && !workspace)
    return <ErrorState onRetry={() => void refetch()} />;

  const structures = [...(workspace?.staffStructures ?? [])].sort(
    (a, b) =>
      STAFF_TYPE_ORDER.indexOf(a.staffType) -
      STAFF_TYPE_ORDER.indexOf(b.staffType)
  );
  const structureByType = new Map(
    structures.map((structure) => [structure.staffType, structure])
  );

  const openNewPost = () => {
    const firstUnused =
      STAFF_TYPE_ORDER.find((staffType) => !structureByType.has(staffType)) ??
      StaffType.TEACHER;
    const existing = structureByType.get(firstUnused);
    setForm({
      id: existing?.id ?? '',
      staffType: firstUnused,
      totalPositions: String(existing?.totalPositions ?? 1),
    });
    setModalOpen(true);
  };

  const openEditPost = (structure: (typeof structures)[number]) => {
    setForm({
      id: structure.id,
      staffType: structure.staffType,
      totalPositions: String(structure.totalPositions ?? 1),
    });
    setModalOpen(true);
  };

  const savePost = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const totalPositions = Number(form.totalPositions);
    if (!Number.isInteger(totalPositions) || totalPositions < 1) {
      toast.error('অনুমোদিত পদের সংখ্যা কমপক্ষে ১ দিন।');
      return;
    }

    try {
      await saveStaffStructure({
        ...(form.id ? { id: form.id } : {}),
        staffType: form.staffType,
        totalPositions,
        isActive: true,
      }).unwrap();
      toast.success(
        form.id
          ? 'জনবল কাঠামো হালনাগাদ হয়েছে।'
          : 'জনবল কাঠামোয় নতুন তথ্য যুক্ত হয়েছে।'
      );
      setModalOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const deletePost = async (structure: (typeof structures)[number]) => {
    try {
      await archiveStaffStructure(structure.id).unwrap();
      toast.success(
        `${STAFF_TYPE_LABELS[structure.staffType]} এর জনবল কাঠামো মুছে ফেলা হয়েছে।`
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const activeStructures = structures.filter((structure) => structure.isActive);
  const approvedTotal = activeStructures.reduce(
    (sum, structure) => sum + (structure.totalPositions ?? 0),
    0
  );
  const filledTotal = activeStructures.reduce(
    (sum, structure) => sum + (structure.filledPositions ?? 0),
    0
  );
  const vacantTotal = activeStructures.reduce(
    (sum, structure) => sum + (structure.vacantPositions ?? 0),
    0
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-foreground">জনবল কাঠামো</h2>
          <p className="text-sm text-muted-foreground mt-1">
            প্রতিটি স্টাফের ধরন অনুযায়ী অনুমোদিত পদের সংখ্যা নির্ধারণ করুন। কর্মরত ও
            শূন্য পদ ডেটাবেজের সক্রিয় স্টাফ সংখ্যা থেকে স্বয়ংক্রিয়ভাবে গণনা হবে।
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={openNewPost}>
          <Plus className="w-4 h-4" />
          {'নতুন পদ যুক্ত করুন'}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">মোট অনুমোদিত পদ</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">
            {formatNumber(approvedTotal, 'bn')}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">বর্তমানে কর্মরত</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-success">
            {formatNumber(filledTotal, 'bn')}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">মোট শূন্য পদ</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-warning">
            {formatNumber(vacantTotal, 'bn')}
          </p>
        </Card>
      </div>

      {structures.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            title="জনবল কাঠামোয় এখনো কোনো তথ্য নেই"
            description="শিক্ষক, কর্মকর্তা বা কর্মচারীর অনুমোদিত পদের সংখ্যা যুক্ত করলে কর্মরত ও শূন্য পদ স্বয়ংক্রিয়ভাবে গণনা হবে।"
          />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-surface-muted/70 text-muted-foreground border-b border-border">
              <tr>
                <th className="p-3 text-left">স্টাফের ধরন</th>
                <th className="p-3 text-right whitespace-nowrap">অনুমোদিত পদ</th>
                <th className="p-3 text-right">কর্মরত</th>
                <th className="p-3 text-right">শূন্য পদ</th>
                <th className="p-3 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {structures.map((structure) => (
                <tr key={structure.id} className="hover:bg-surface-muted/30">
                  <td className="p-3 font-semibold text-foreground">
                    {STAFF_TYPE_LABELS[structure.staffType]}
                  </td>
                  <td className="p-3 text-right tabular-nums">
                    {formatNumber(structure.totalPositions ?? 0, 'bn')}
                  </td>
                  <td className="p-3 text-right tabular-nums text-success font-medium">
                    <span className="inline-flex items-center justify-end gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      {formatNumber(structure.filledPositions ?? 0, 'bn')}
                    </span>
                  </td>
                  <td className="p-3 text-right tabular-nums font-semibold text-warning">
                    {formatNumber(structure.vacantPositions ?? 0, 'bn')}
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditPost(structure)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        {'সম্পাদনা'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isDeleting}
                        onClick={() => void deletePost(structure)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        {'মুছুন'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          if (!isSaving) setModalOpen(false);
        }}
        title={form.id ? 'অনুমোদিত পদ সম্পাদনা' : 'নতুন অনুমোদিত পদ'}
      >
        <form onSubmit={savePost} className="space-y-4">
          <FormField label="স্টাফের ধরন" required>
            <Select
              value={form.staffType}
              onChange={(event) => {
                const nextType = event.target.value as StaffType;
                const existingForType = structureByType.get(nextType);
                setForm((current) => ({
                  id: existingForType?.id ?? '',
                  staffType: nextType,
                  totalPositions: existingForType
                    ? String(existingForType.totalPositions ?? 1)
                    : current.id
                      ? '1'
                      : current.totalPositions,
                }));
              }}
            >
              {STAFF_TYPE_ORDER.map((staffType) => (
                <option key={staffType} value={staffType}>
                  {STAFF_TYPE_LABELS[staffType]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="অনুমোদিত পদ" required>
            <Input
              type="number"
              min={1}
              step={1}
              value={form.totalPositions}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  totalPositions: event.target.value,
                }))
              }
              required
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={isSaving}
            >
              {'বাতিল'}
            </Button>
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
