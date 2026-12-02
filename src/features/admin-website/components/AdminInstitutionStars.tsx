'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  type InstitutionStar,
  useDeleteStarMutation,
  useGetAdminStarsQuery,
  useSaveStarMutation,
  useUploadCmsMediaMutation,
} from '@/src/features/content/api/content.api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { safeWebsiteUrl } from '@/src/lib/website-url';

const emptyForm = {
  nameBn: '', nameEn: '', profession: '', achievement: '', passingYear: '',
  photoUrl: '', profileUrl: '', sortOrder: 0, isPublished: false,
};
const fields = [
  { key: 'nameBn', label: 'বাংলা নাম', required: true, max: 150 },
  { key: 'nameEn', label: 'ইংরেজি নাম', required: false, max: 150 },
  { key: 'profession', label: 'পেশা বা পদবি', required: true, max: 200 },
  { key: 'photoUrl', label: 'ছবির লিংক', required: true, max: 2048 },
  { key: 'profileUrl', label: 'প্রোফাইল লিংক', required: false, max: 2048 },
] as const;
const inputClass = 'w-full rounded-lg border border-border bg-surface px-3 py-2';
const buttonClass = 'rounded-lg border border-border px-3 py-1.5 font-medium text-primary hover:border-secondary disabled:opacity-50';

export function AdminInstitutionStars() {
  const { data: stars = [], isLoading, isError, refetch } = useGetAdminStarsQuery();
  const [saveStar, { isLoading: saving }] = useSaveStarMutation();
  const [deleteStar, { isLoading: deleting }] = useDeleteStarMutation();
  const [upload, { isLoading: uploading }] = useUploadCmsMediaMutation();
  const [id, setId] = useState<string>();
  const [form, setForm] = useState(emptyForm);
  const busy = saving || deleting || uploading;

  function edit(star?: InstitutionStar) {
    setId(star?.id);
    setForm(star ? {
      nameBn: star.nameBn, nameEn: star.nameEn ?? '', profession: star.profession,
      achievement: star.achievement, passingYear: String(star.passingYear ?? ''),
      photoUrl: star.photoUrl, profileUrl: star.profileUrl ?? '',
      sortOrder: star.sortOrder, isPublished: star.isPublished,
    } : emptyForm);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!safeWebsiteUrl(form.photoUrl) || (form.profileUrl.trim() && !safeWebsiteUrl(form.profileUrl))) {
      toast.error('ছবি ও প্রোফাইলের সঠিক লিংক দিন।');
      return;
    }
    try {
      await saveStar({ id, values: {
        nameBn: form.nameBn.trim(),
        nameEn: form.nameEn.trim() || null,
        profession: form.profession.trim(),
        achievement: form.achievement.trim(),
        passingYear: form.passingYear ? Number(form.passingYear) : null,
        photoUrl: form.photoUrl.trim(),
        profileUrl: form.profileUrl.trim() || null,
        sortOrder: form.sortOrder,
        isPublished: form.isPublished,
      } }).unwrap();
      edit();
      toast.success('অ্যালামনাই রেকর্ড সংরক্ষণ করা হয়েছে।');
    } catch {
      toast.error('অ্যালামনাই রেকর্ড সংরক্ষণ করা যায়নি।');
    }
  }

  async function remove(star: InstitutionStar) {
    if (!window.confirm(`${star.nameBn}–এর রেকর্ড মুছে ফেলবেন?`)) return;
    try {
      await deleteStar(star.id).unwrap();
      if (id === star.id) edit();
    } catch {
      toast.error('রেকর্ড মুছে ফেলা যায়নি।');
    }
  }

  async function toggle(star: InstitutionStar) {
    try {
      await saveStar({ id: star.id, values: { isPublished: !star.isPublished } }).unwrap();
      if (id === star.id) setForm((current) => ({ ...current, isPublished: !star.isPublished }));
    } catch {
      toast.error('প্রকাশের অবস্থা পরিবর্তন করা যায়নি।');
    }
  }

  return (
    <section className="space-y-5">
      <form onSubmit={save} className="rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-4 text-lg font-semibold text-primary">{id ? 'অ্যালামনাই সম্পাদনা' : 'নতুন অ্যালামনাই'}</h2>
        <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
          {fields.map(({ key, label, required, max }) => (
            <label key={key} className="space-y-1 text-sm">
              <span>{label}</span>
              <input className={inputClass} required={required} maxLength={max} value={form[key]}
                onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
            </label>
          ))}
          <label className="space-y-1 text-sm">
            <span>ছবি আপলোড</span>
            <input type="file" accept="image/*" className={inputClass} onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              try {
                const photo = await upload({ file, folder: 'stars' }).unwrap();
                setForm((current) => ({ ...current, photoUrl: photo.url }));
              } catch {
                toast.error('ছবি আপলোড করা যায়নি।');
              }
            }} />
          </label>
          <label className="space-y-1 text-sm sm:col-span-2">
            <span>অর্জন বা সংক্ষিপ্ত জীবনী</span>
            <textarea className={inputClass} required rows={3} maxLength={5000} value={form.achievement}
              onChange={(event) => setForm({ ...form, achievement: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm">
            <span>পাসের বছর</span>
            <input className={inputClass} type="number" min={1800} max={9999} value={form.passingYear}
              onChange={(event) => setForm({ ...form, passingYear: event.target.value })} />
          </label>
          <label className="space-y-1 text-sm">
            <span>প্রদর্শনের ক্রম</span>
            <input className={inputClass} type="number" min={0} required value={form.sortOrder}
              onChange={(event) => setForm({ ...form, sortOrder: Number(event.target.value) })} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isPublished}
              onChange={(event) => setForm({ ...form, isPublished: event.target.checked })} />
            প্রকাশিত
          </label>
          <div className="flex gap-2 sm:justify-end">
            {id && <button type="button" className={buttonClass} onClick={() => edit()}>বাতিল</button>}
            <button type="submit" className={buttonClass}>সংরক্ষণ করুন</button>
          </div>
        </fieldset>
      </form>
      {isLoading && <p role="status">রেকর্ড লোড হচ্ছে…</p>}
      {isError && <button type="button" className={buttonClass} onClick={() => refetch()}>রেকর্ড আবার লোড করুন</button>}
      {!isLoading && !isError && stars.length === 0 && <p>কোনো অ্যালামনাই রেকর্ড নেই।</p>}
      {!isError && stars.map((star) => (
        <article key={star.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-3">
          <img className="size-12 rounded-lg object-cover" src={resolveMediaUrl(star.photoUrl)} alt="" />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-primary">{star.nameBn}</h3>
            <p className="text-sm text-muted-foreground">{star.profession} · {star.isPublished ? 'প্রকাশিত' : 'খসড়া'} · ক্রম {star.sortOrder}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} disabled={busy} onClick={() => edit(star)}>সম্পাদনা</button>
            <button type="button" className={buttonClass} disabled={busy} onClick={() => toggle(star)}>
              {star.isPublished ? 'প্রকাশ বন্ধ করুন' : 'প্রকাশ করুন'}
            </button>
            <button type="button" className={buttonClass} disabled={busy} onClick={() => remove(star)}>মুছুন</button>
          </div>
        </article>
      ))}
    </section>
  );
}
