'use client';

import React, { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  type InstitutionStar,
  useDeleteStarMutation,
  useGetAdminStarsQuery,
  useSaveStarMutation,
  useUploadCmsMediaMutation,
} from '@/src/features/content/api/content.api';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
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
  Textarea,
} from '@/src/components/ui/primitives';
import { formatNumber, formatYear } from '@/src/lib/formatters';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { safeWebsiteUrl } from '@/src/lib/website-url';

const emptyForm = {
  nameBn: '',
  nameEn: '',
  profession: '',
  achievement: '',
  passingYear: '',
  photoUrl: '',
  profileUrl: '',
  sortOrder: 0,
  isPublished: true,
};

type StatusFilter = 'all' | 'published' | 'draft';
const PAGE_SIZE = 10;

export function AdminInstitutionStars() {
  const { data: stars = [], isLoading, isError, refetch } = useGetAdminStarsQuery();
  const [saveStar, { isLoading: saving }] = useSaveStarMutation();
  const [deleteStar, { isLoading: deleting }] = useDeleteStarMutation();
  const [upload, { isLoading: uploading }] = useUploadCmsMediaMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<InstitutionStar | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);

  const busy = saving || deleting || uploading;

  const sortedStars = useMemo(() => {
    return stars
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder || a.nameBn.localeCompare(b.nameBn, 'bn'));
  }, [stars]);

  const counts = useMemo(() => {
    const published = stars.filter((s) => s.isPublished).length;
    return {
      total: stars.length,
      published,
      draft: stars.length - published,
    };
  }, [stars]);

  const filteredStars = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedStars.filter((star) => {
      if (statusFilter === 'published' && !star.isPublished) return false;
      if (statusFilter === 'draft' && star.isPublished) return false;
      if (!q) return true;

      return (
        star.nameBn.toLowerCase().includes(q) ||
        (star.nameEn?.toLowerCase().includes(q) ?? false) ||
        star.profession.toLowerCase().includes(q) ||
        star.achievement.toLowerCase().includes(q) ||
        (star.passingYear ? String(star.passingYear).includes(q) : false)
      );
    });
  }, [sortedStars, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredStars.length / PAGE_SIZE));

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const paginatedStars = useMemo(() => {
    const startIndex = (page - 1) * PAGE_SIZE;
    return filteredStars.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredStars, page]);

  const openCreateModal = () => {
    setEditingId(undefined);
    const nextOrder =
      sortedStars.length > 0
        ? Math.max(...sortedStars.map((s) => s.sortOrder)) + 1
        : 1;
    setForm({ ...emptyForm, sortOrder: nextOrder });
    setModalOpen(true);
  };

  const openEditModal = (star: InstitutionStar) => {
    setEditingId(star.id);
    setForm({
      nameBn: star.nameBn,
      nameEn: star.nameEn ?? '',
      profession: star.profession,
      achievement: star.achievement,
      passingYear: star.passingYear ? String(star.passingYear) : '',
      photoUrl: star.photoUrl,
      profileUrl: star.profileUrl ?? '',
      sortOrder: star.sortOrder,
      isPublished: star.isPublished,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (busy) return;
    setModalOpen(false);
    setEditingId(undefined);
    setForm(emptyForm);
  };

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.nameBn.trim() || !form.profession.trim() || !form.achievement.trim()) {
      toast.error('নাম, পেশা ও সংক্ষিপ্ত জীবনী/অর্জন পূরণ করুন।');
      return;
    }
    if (!safeWebsiteUrl(form.photoUrl) || (form.profileUrl.trim() && !safeWebsiteUrl(form.profileUrl))) {
      toast.error('ছবি ও প্রোফাইলের সঠিক লিংক দিন।');
      return;
    }

    try {
      await saveStar({
        id: editingId,
        values: {
          nameBn: form.nameBn.trim(),
          nameEn: form.nameEn.trim() || null,
          profession: form.profession.trim(),
          achievement: form.achievement.trim(),
          passingYear: form.passingYear ? Number(form.passingYear) : null,
          photoUrl: form.photoUrl.trim(),
          profileUrl: form.profileUrl.trim() || null,
          sortOrder: Number.isFinite(form.sortOrder) ? form.sortOrder : 0,
          isPublished: form.isPublished,
        },
      }).unwrap();
      toast.success(
        editingId
          ? 'কৃতি শিক্ষার্থীর তথ্য হালনাগাদ হয়েছে।'
          : 'নতুন কৃতি শিক্ষার্থী সফলভাবে যুক্ত হয়েছে।'
      );
      closeModal();
    } catch {
      toast.error('অ্যালামনাই রেকর্ড সংরক্ষণ করা যায়নি।');
    }
  }

  async function handleTogglePublish(star: InstitutionStar) {
    try {
      await saveStar({
        id: star.id,
        values: { isPublished: !star.isPublished },
      }).unwrap();
      toast.success(
        !star.isPublished
          ? `'${star.nameBn}' পাবলিক সাইটে প্রকাশিত হয়েছে।`
          : `'${star.nameBn}' খসড়া হিসেবে সংরক্ষিত হয়েছে।`
      );
    } catch {
      toast.error('প্রকাশের অবস্থা পরিবর্তন করা যায়নি।');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteStar(deleteTarget.id).unwrap();
      toast.success(`'${deleteTarget.nameBn}'-এর রেকর্ড মুছে ফেলা হয়েছে।`);
      setDeleteTarget(null);
    } catch {
      toast.error('রেকর্ড মুছে ফেলা যায়নি।');
    }
  }

  const hasFilters = Boolean(search.trim()) || statusFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPage(1);
  };

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (isError) return <ErrorState onRetry={refetch} />;

  const rangeStart = filteredStars.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, filteredStars.length);

  return (
    <div className="space-y-4">
      {/* 1. Header Strip + Add Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground font-bn">
            {'পাবলিক ওয়েবসাইটের কৃতি প্রাক্তন শিক্ষার্থী (/about/stars) সেকশনের প্রোফাইল ও অর্জন এখান থেকে পরিচালনা করুন।'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link href="/about/stars" target="_blank" rel="noopener noreferrer">
            <Button type="button" variant="outline" size="sm" className="whitespace-nowrap">
              <ExternalLink className="w-4 h-4" />
              {'পাবলিক পেজ দেখুন'}
            </Button>
          </Link>
          <Button type="button" variant="primary" size="sm" onClick={openCreateModal} className="whitespace-nowrap">
            <Plus className="w-4 h-4" />
            {'নতুন কৃতি শিক্ষার্থী যুক্ত করুন'}
          </Button>
        </div>
      </div>

      {/* 2. Search & Status Filter Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="নাম, পেশা, অর্জন বা পাসের বছর দিয়ে খুঁজুন..."
              className="pl-9 font-bn"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setPage(1);
              }}
              className="w-44 font-bn"
            >
              <option value="all">
                {`সকল (${formatNumber(counts.total, 'bn')})`}
              </option>
              <option value="published">
                {`প্রকাশিত (${formatNumber(counts.published, 'bn')})`}
              </option>
              <option value="draft">
                {`খসড়া (${formatNumber(counts.draft, 'bn')})`}
              </option>
            </Select>

            {hasFilters && (
              <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                <RotateCcw className="w-3.5 h-3.5" />
                {'রিসেট'}
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 3. Data Table (Desktop) & Divided List (Mobile) */}
      {filteredStars.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'কোনো রেকর্ড পাওয়া যায়নি' : 'এখনো কোনো কৃতি শিক্ষার্থী যুক্ত করা হয়নি'}
          description={
            hasFilters
              ? 'অনুসন্ধান বা ফিল্টার পরিবর্তন করে পুনরায় চেষ্টা করুন।'
              : 'ওপরের "+ নতুন কৃতি শিক্ষার্থী যুক্ত করুন" বাটনে ক্লিক করে প্রথম প্রোফাইল যুক্ত করুন।'
          }
          action={
            hasFilters ? (
              <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                {'ফিল্টার পরিষ্কার করুন'}
              </Button>
            ) : (
              <Button type="button" variant="primary" size="sm" onClick={openCreateModal}>
                <Plus className="w-4 h-4" />
                {'নতুন যুক্ত করুন'}
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Clean Table */}
          <Card className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-muted/70 text-sm font-semibold text-foreground font-bn">
                    <th className="py-3 px-4 w-16 text-center">{'ক্রম'}</th>
                    <th className="py-3 px-4">{'নাম ও পরিচিতি'}</th>
                    <th className="py-3 px-4">{'পেশা ও ব্যাচ'}</th>
                    <th className="py-3 px-4 w-36">{'প্রকাশ'}</th>
                    <th className="py-3 px-4 w-44 text-right">{'কাজ'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {paginatedStars.map((star) => (
                    <tr
                      key={star.id}
                      className="hover:bg-surface-muted/30 transition-colors align-middle"
                    >
                      <td className="py-3 px-4 text-center text-sm font-semibold text-muted-foreground tabular-nums font-bn">
                        {formatNumber(star.sortOrder, 'bn')}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={resolveMediaUrl(star.photoUrl)}
                            alt={star.nameBn}
                            className="w-11 h-11 rounded-lg object-cover border border-border bg-surface-muted shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-sm lg:text-base text-foreground font-bn truncate">
                                {star.nameBn}
                              </span>
                              {star.profileUrl && safeWebsiteUrl(star.profileUrl) && (
                                <a
                                  href={safeWebsiteUrl(star.profileUrl)!}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="বহিঃস্থ প্রোফাইল দেখুন"
                                  className="text-primary hover:opacity-80 shrink-0"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                            {star.nameEn && (
                              <p className="text-sm text-muted-foreground truncate">{star.nameEn}</p>
                            )}
                            <p className="text-sm text-muted-foreground line-clamp-1 font-bn mt-0.5">
                              {star.achievement}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-sm font-semibold text-foreground font-bn">
                          {star.profession}
                        </div>
                        {star.passingYear && (
                          <div className="text-sm text-muted-foreground font-bn mt-0.5 tabular-nums">
                            {'ব্যাচ:'} {formatYear(star.passingYear, 'bn')}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <Switch
                          checked={star.isPublished}
                          disabled={busy}
                          onChange={() => void handleTogglePublish(star)}
                          label={star.isPublished ? 'প্রকাশিত' : 'খসড়া'}
                        />
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => openEditModal(star)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>{'সম্পাদনা'}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => setDeleteTarget(star)}
                            aria-label={`${star.nameBn} মুছুন`}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Compact List */}
          <Card className="md:hidden overflow-hidden divide-y divide-border/70">
            {paginatedStars.map((star) => (
              <div key={star.id} className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <img
                    src={resolveMediaUrl(star.photoUrl)}
                    alt={star.nameBn}
                    className="w-12 h-12 rounded-lg object-cover border border-border bg-surface-muted shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-foreground font-bn">
                        {star.nameBn}
                      </h3>
                      <StatusBadge
                        value={star.isPublished ? 'PUBLISHED' : 'DRAFT'}
                        customLabel={star.isPublished ? 'প্রকাশিত' : 'খসড়া'}
                        customTone={star.isPublished ? 'success' : 'neutral'}
                      />
                    </div>
                    <p className="text-sm text-foreground font-bn mt-0.5">{star.profession}</p>
                    <p className="text-sm text-muted-foreground font-bn tabular-nums">
                      {'ক্রম:'} {formatNumber(star.sortOrder, 'bn')}
                      {star.passingYear
                        ? ` · ব্যাচ ${formatYear(star.passingYear, 'bn')}`
                        : ''}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground font-bn line-clamp-2">
                  {star.achievement}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
                  <Switch
                    checked={star.isPublished}
                    disabled={busy}
                    onChange={() => void handleTogglePublish(star)}
                    label={star.isPublished ? 'প্রকাশিত' : 'খসড়া'}
                  />
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => openEditModal(star)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{'সম্পাদনা'}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => setDeleteTarget(star)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </Card>

          {/* 4. Clean Pagination Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 text-sm text-muted-foreground font-bn">
            <span className="tabular-nums">
              {`মোট ${formatNumber(filteredStars.length, 'bn')} জনের মধ্যে ${formatNumber(rangeStart, 'bn')}–${formatNumber(rangeEnd, 'bn')} নং প্রদর্শিত হচ্ছে (পৃষ্ঠা ${formatNumber(page, 'bn')} / ${formatNumber(totalPages, 'bn')})`}
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{'পূর্ববর্তী'}</span>
              </Button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                .filter(
                  (num) =>
                    num === 1 ||
                    num === totalPages ||
                    Math.abs(num - page) <= 1
                )
                .map((num, idx, arr) => {
                  const prev = arr[idx - 1];
                  const showEllipsis = prev !== undefined && num - prev > 1;
                  return (
                    <React.Fragment key={num}>
                      {showEllipsis && (
                        <span className="px-1.5 text-muted-foreground">{'…'}</span>
                      )}
                      <Button
                        type="button"
                        variant={num === page ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => setPage(num)}
                        className="min-w-9 tabular-nums"
                      >
                        {formatNumber(num, 'bn')}
                      </Button>
                    </React.Fragment>
                  );
                })}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <span>{'পরবর্তী'}</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      {/* 5. Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingId ? 'কৃতি শিক্ষার্থী সম্পাদনা' : 'নতুন কৃতি শিক্ষার্থী / অ্যালামনাই'}
        description="প্রাক্তন কৃতি শিক্ষার্থীর পরিচয়, ব্যাচ, অর্জন ও ছবি যুক্ত করুন।"
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="বাংলা নাম" required>
              <Input
                required
                maxLength={150}
                value={form.nameBn}
                onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
                placeholder="যেমন: ড. রফিকুল ইসলাম"
              />
            </FormField>

            <FormField label="ইংরেজি নাম">
              <Input
                maxLength={150}
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                placeholder="e.g. Dr. Rafiqul Islam"
              />
            </FormField>

            <FormField label="পেশা বা পদবি" required>
              <Input
                required
                maxLength={200}
                value={form.profession}
                onChange={(e) => setForm({ ...form, profession: e.target.value })}
                placeholder="যেমন: অধ্যাপক, ঢাকা বিশ্ববিদ্যালয়"
              />
            </FormField>

            <FormField label="পাসের বছর (এসএসসি ব্যাচ)">
              <Input
                type="number"
                min={1898}
                max={2100}
                value={form.passingYear}
                onChange={(e) => setForm({ ...form, passingYear: e.target.value })}
                placeholder="যেমন: ১৯৯৮ / 1998"
              />
            </FormField>
          </div>

          <FormField label="অর্জন বা সংক্ষিপ্ত জীবনী" required>
            <Textarea
              required
              rows={3}
              maxLength={5000}
              value={form.achievement}
              onChange={(e) => setForm({ ...form, achievement: e.target.value })}
              placeholder="বিশেষ অর্জন, সম্মাননা বা সংক্ষিপ্ত পরিচয় লিখুন..."
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <FormField label="ছবি আপলোড করুন (R2 স্টোরেজ)">
              <input
                type="file"
                accept="image/*"
                disabled={busy}
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (!file) return;
                  try {
                    const photo = await upload({ file, folder: 'stars' }).unwrap();
                    setForm((current) => ({ ...current, photoUrl: photo.url }));
                    toast.success('ছবি আপলোড হয়েছে।');
                  } catch {
                    toast.error('ছবি আপলোড করা যায়নি।');
                  }
                }}
                className="block w-full text-sm text-muted-foreground file:mr-3 file:py-2 file:px-3 file:rounded-[var(--radius)] file:border file:border-border file:bg-surface-muted file:text-foreground cursor-pointer disabled:opacity-50"
              />
              {uploading && (
                <p className="text-sm text-primary font-medium mt-1">{'ছবি আপলোড হচ্ছে...'}</p>
              )}
            </FormField>

            <FormField label="ছবির লিংক (URL)" required>
              <Input
                required
                maxLength={2048}
                value={form.photoUrl}
                onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                placeholder="https://... বা /images/..."
              />
            </FormField>
          </div>

          {form.photoUrl.trim() && safeWebsiteUrl(form.photoUrl) && (
            <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-muted/40 p-2.5">
              <img
                src={resolveMediaUrl(form.photoUrl)}
                alt="প্রিভিউ"
                className="w-14 h-14 rounded-lg object-cover border border-border shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground flex items-center gap-1.5 font-bn">
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  <span>{'ছবির প্রিভিউ'}</span>
                </p>
                <p className="text-sm font-mono text-muted-foreground truncate">{form.photoUrl}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="প্রোফাইল লিংক (ঐচ্ছিক)">
              <Input
                maxLength={2048}
                value={form.profileUrl}
                onChange={(e) => setForm({ ...form, profileUrl: e.target.value })}
                placeholder="https://..."
              />
            </FormField>

            <FormField label="প্রদর্শনের ক্রম" required>
              <Input
                type="number"
                min={0}
                required
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
              />
            </FormField>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
            <Switch
              checked={form.isPublished}
              disabled={busy}
              onChange={(val) => setForm({ ...form, isPublished: val })}
              label="পাবলিক ওয়েবসাইটে প্রকাশ করুন"
            />

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={closeModal} disabled={busy}>
                {'বাতিল'}
              </Button>
              <Button type="submit" variant="primary" disabled={busy}>
                <Save className="w-4 h-4" />
                <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* 6. Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="কৃতি শিক্ষার্থীর রেকর্ড মুছে ফেলুন"
        description={
          deleteTarget
            ? `আপনি কি নিশ্চিতভাবে '${deleteTarget.nameBn}'-এর প্রোফাইলটি স্থায়ীভাবে মুছে ফেলতে চান?`
            : ''
        }
        confirmLabel="মুছে ফেলুন"
        destructive
        loading={deleting}
      />
    </div>
  );
}
