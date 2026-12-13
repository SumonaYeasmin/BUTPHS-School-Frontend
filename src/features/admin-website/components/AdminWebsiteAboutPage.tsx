'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FileText,
  Film,
  FolderCog,
  GripVertical,
  Image as ImageIcon,
  Images,
  Link2,
  Lock,
  Pencil,
  Plus,
  Save,
  Search,
  Tag,
  Target,
  Flag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useDeleteCmsItemMutation,
  useGetAdminCmsBundleQuery,
  useToggleCmsItemMutation,
  useUpdateCmsProfileMutation,
  useUploadCmsMediaMutation,
  useUpsertCmsItemMutation,
} from '@/src/store/api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { formatDateShort, formatNumber } from '@/src/lib/formatters';
import {
  getCampusPhoto,
  getCommitteePortrait,
  getStaffPortrait,
  LoadingSkeleton,
  PageHeader,
  SchoolEmblem,
} from '@/src/components/shared/Feedback';
import { AdminCmsLoadError } from './AdminCmsLoadError';
import { AdminWebsiteManpowerTab } from './AdminWebsiteManpowerTab';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import {
  Button,
  Card,
  FormField,
  Input,
  Modal,
  SegmentedTabs,
  Select,
  Switch,
  Textarea,
} from '@/src/components/ui/primitives';
import {
  AchievementType,
  FacilityType,
  InstitutionContentType,
  LeadershipType,
  MediaType,
  PublicationType,
} from '@/src/types/enums';
import type {
  Achievement,
  Administrator,
  Gallery,
  GalleryCategory,
  GalleryMedia,
  InstitutionContent,
  LeadershipMessage,
  ManagingCommitteeMember,
  Publication,
  QuickLink,
  SchoolFacility,
  WebsiteBanner,
} from '@/src/types/entities';

function isValidMediaUrl(value: string, allowRelative = false): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (allowRelative && trimmed.startsWith('/') && trimmed.length > 1) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const BANNER_PRESET_IMAGES = [
  { value: 'campus-heritage', labelBn: 'বিদ্যালয় মূল ভবন (ক্যাম্পাস)', labelEn: 'Campus Heritage Building' },
  { value: 'digital-classroom', labelBn: 'ডিজিটাল স্মার্ট শ্রেণিকক্ষ', labelEn: 'Smart Classroom' },
  { value: 'science-lab', labelBn: 'বিজ্ঞান ও আইসিটি ল্যাব', labelEn: 'Science & ICT Lab' },
  { value: 'library-room', labelBn: 'বিদ্যালয় পাঠাগার', labelEn: 'School Library' },
];

const GALLERY_PRESET_IMAGES = [
  ...BANNER_PRESET_IMAGES,
  { value: 'sports-day', labelBn: 'বার্ষিক ক্রীড়া ও খেলার মাঠ', labelEn: 'Annual Sports & Field' },
  { value: 'heritage-building', labelBn: 'ঐতিহ্যবাহী মূল গেট ও ভবন', labelEn: 'Historic Main Gate & Building' },
  { value: 'morning-assembly', labelBn: 'প্রাত্যহিক সমাবেশ', labelEn: 'Morning Assembly' },
  { value: 'debate-hall', labelBn: 'বিতর্ক ও সাংস্কৃতিক অনুষ্ঠান', labelEn: 'Debate & Cultural Hall' },
];

const DEFAULT_ADMISSION_DOCUMENTS = [
  'শিক্ষার্থীর ১৭ ডিজিটের ডিজিটাল জন্ম নিবন্ধন সনদের সত্যায়িত ফটোকপি',
  'পিতা ও মাতার জাতীয় পরিচয়পত্রের (NID) ফটোকপি',
  'শিক্ষার্থীর সদ্য তোলা ২ কপি পাসপোর্ট সাইজ ও ২ কপি স্ট্যাম্প সাইজ রঙিন ছবি',
  'পূর্ববর্তী বিদ্যালয়ের ছাড়পত্র (TC) ও সর্বশেষ পরীক্ষার নম্বরপত্র (৭ম–৯ম শ্রেণির জন্য)',
  'অভিভাবকের সচল বাংলাদেশি মোবাইল নম্বর (SMS নোটিফিকেশনের জন্য)',
];

/* ============================================================================
 * 1. WEBSITE CMS — HOME & BRANDING (`/admin/website/home`)
 * Tabs: branding | banners | quick-links | contact
 * ============================================================================ */

export function AdminWebsiteAboutPage({
  defaultTab = 'history',
}: {
  defaultTab?: 'history' | 'mission' | 'leadership' | 'administrators' | 'committee' | 'manpower' | 'facilities';
}) {
  const { data: db, isLoading, isError, error, refetch } = useGetAdminCmsBundleQuery();
  const [updateProfile, { isLoading: savingMission }] = useUpdateCmsProfileMutation();
  const [uploadCmsMedia, { isLoading: uploadingMedia }] = useUploadCmsMediaMutation();
  const [upsertCms, { isLoading: saving }] = useUpsertCmsItemMutation();
  const [deleteCms] = useDeleteCmsItemMutation();
  const [toggleCms] = useToggleCmsItemMutation();
  const [tab, setTab] = useState(defaultTab);

  // Mission & objective content
  const [mission, setMission] = useState('');
  const [objective, setObjective] = useState('');

  // Campus story content shown on the history page
  const [contentModalOpen, setContentModalOpen] = useState(false);
  const [contentForm, setContentForm] = useState({
    id: '',
    type: InstitutionContentType.INFRASTRUCTURE,
    title: '',
    description: '',
    isPublished: true,
  });

  // Leadership Modal
  const [leaderModalOpen, setLeaderModalOpen] = useState(false);
  const [leaderForm, setLeaderForm] = useState({
    id: '',
    personName: '',
    sortOrder: 0,
    designation: '',
    type: LeadershipType.PRINCIPAL,
    photo: '',
    message: '',
    isPublished: true,
  });

  // Committee Modal
  const [committeeModalOpen, setCommitteeModalOpen] = useState(false);
  const [committeeForm, setCommitteeForm] = useState({
    id: '',
    name: '',
    designation: '',
    phone: '',
    photo: '',
  });

  // Facility Modal
  const [facilityModalOpen, setFacilityModalOpen] = useState(false);
  const [facilityForm, setFacilityForm] = useState({
    id: '',
    name: '',
    type: FacilityType.LAB,
    description: '',
    image: '',
    showOnHome: false,
    homeSortOrder: 0,
    isActive: true,
  });

  // Administrator / Assistant Head Modal
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminForm, setAdminForm] = useState({
    id: '',
    name: '',
    designation: 'সহকারী প্রধান শিক্ষক',
    qualification: '',
    department: '',
    phone: '',
    email: '',
    photo: '',
    message: '',
    startDate: '',
    isActive: true,
  });

  useEffect(() => {
    if (!db?.schoolProfile) return;
    setMission(db.schoolProfile.mission ?? '');
    setObjective(db.schoolProfile.vision ?? '');
  }, [db]);

  if (isLoading && !db) return <LoadingSkeleton />;
  if (!db) {
    return isError ? (
      <AdminCmsLoadError error={error} onRetry={refetch} />
    ) : (
      <LoadingSkeleton />
    );
  }

  const handleSaveMission = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({
        mission: mission.trim() || null,
        vision: objective.trim() || null,
      }).unwrap();
      toast.success('লক্ষ্য ও উদ্দেশ্য সফলভাবে সংরক্ষিত হয়েছে।');
    } catch (error) {
      toast.error((error as { message?: string }).message ?? 'সংরক্ষণে সমস্যা হয়েছে।');
    }
  };

  const openContentEditor = (content?: InstitutionContent) => {
    setContentForm({
      id: content?.id ?? '',
      type: content?.type ?? InstitutionContentType.INFRASTRUCTURE,
      title: content?.title ?? '',
      description: content?.description ?? '',
      isPublished: content?.isPublished ?? true,
    });
    setContentModalOpen(true);
  };

  const openLeaderEditor = (m?: LeadershipMessage) => {
    setLeaderForm({
      id: m?.id ?? '',
      personName: m?.personName ?? '',
      sortOrder: m?.sortOrder ?? 0,
      designation: m?.designation ?? '',
      type: m?.type ?? LeadershipType.PRINCIPAL,
      photo: m?.photo ?? '',
      message: m?.message ?? '',
      isPublished: m?.isPublished ?? true,
    });
    setLeaderModalOpen(true);
  };

  const openCommitteeEditor = (m?: ManagingCommitteeMember) => {
    setCommitteeForm({
      id: m?.id ?? '',
      name: m?.name ?? '',
      designation: m?.designation ?? '',
      phone: m?.phone ?? '',
      photo: m?.photo ?? '',
    });
    setCommitteeModalOpen(true);
  };

  const openFacilityEditor = (f?: SchoolFacility) => {
    setFacilityForm({
      id: f?.id ?? '',
      name: f?.name ?? '',
      type: f?.type ?? FacilityType.LAB,
      description: f?.description ?? '',
      image: f?.image ?? '',
      showOnHome: f?.showOnHome ?? false,
      homeSortOrder: f?.homeSortOrder ?? 0,
      isActive: f?.isActive ?? true,
    });
    setFacilityModalOpen(true);
  };

  const openAdminEditor = (a?: Administrator) => {
    setAdminForm({
      id: a?.id ?? '',
      name: a?.name ?? '',
      designation: a?.designation ?? 'সহকারী প্রধান শিক্ষক',
      qualification: a?.qualification ?? '',
      department: a?.department ?? '',
      phone: a?.phone ?? '',
      email: a?.email ?? '',
      photo: a?.photo ?? '',
      message: a?.message ?? '',
      startDate: a?.startDate ? String(a.startDate).slice(0, 10) : '',
      isActive: a?.isActive ?? true,
    });
    setAdminModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={'পরিচিতি ও নেতৃত্ব ব্যবস্থাপনা (About CMS)'}
        description={'বিদ্যালয়ের ইতিহাস, লক্ষ্য ও উদ্দেশ্য, নেতৃত্ব, ম্যানেজিং কমিটি, জনবল কাঠামো এবং ক্যাম্পাস সুবিধাসমূহ পরিচালনা করুন।'}
        actions={
          <Link href="/about" target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm" className="whitespace-nowrap">
              <ExternalLink className="w-4 h-4" />
              {'পরিচিতি পেজ দেখুন'}
            </Button>
          </Link>
        }
      />

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        items={[
          {
            value: 'history',
            label: 'ইতিহাস ও পরিচিতি',
            count: db.institutionContents.filter(
              (content) => content.type !== InstitutionContentType.INTRODUCTION
            ).length,
          },
          { value: 'leadership', label: 'নেতৃত্বের বাণী', count: db.leadershipMessages.length },
          { value: 'administrators', label: 'সহকারী প্রধান শিক্ষক', count: db.administrators.length },
          { value: 'committee', label: 'ম্যানেজিং কমিটি', count: db.managingCommittee.length },
          { value: 'manpower', label: 'জনবল কাঠামো' },
          { value: 'mission', label: 'লক্ষ্য ও উদ্দেশ্য' },
          { value: 'facilities', label: 'সুযোগ সুবিধা', count: db.facilities.length },
        ]}
      />

      {tab === 'history' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {'বিদ্যালয়ের ইতিহাস (HISTORY) ও ঐতিহ্য (TRADITION) স্থায়ী দলিল হিসেবে সংরক্ষিত। অবকাঠামো ও পরিচিতি অনুচ্ছেদ এখান থেকে যুক্ত বা সম্পাদনা করুন।'}
            </p>
            <Button variant="primary" size="sm" onClick={() => openContentEditor()}>
              <Plus className="w-4 h-4" />
              {'নতুন অনুচ্ছেদ যুক্ত করুন'}
            </Button>
          </div>
          <div className="grid gap-4">
            {db.institutionContents
              .filter((content) => content.type !== InstitutionContentType.INTRODUCTION)
              .map((c) => {
                const isLockedDoc =
                  c.type === InstitutionContentType.HISTORY ||
                  c.type === InstitutionContentType.TRADITION;
                return (
                  <Card key={c.id} className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <StatusBadge enumName="InstitutionContentType" value={c.type} />
                        <h3 className="text-base font-bold text-foreground">{c.title}</h3>
                      </div>
                      {isLockedDoc ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700">
                          <Lock className="w-3.5 h-3.5" />
                          {'স্থায়ী দলিল (Fixed)'}
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={c.isPublished}
                            onChange={() => toggleCms({ collection: 'institutionContents', id: c.id, field: 'isPublished' })}
                            label={c.isPublished ? 'প্রকাশিত' : 'খসড়া'}
                          />
                          <Button variant="outline" size="sm" onClick={() => openContentEditor(c)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              await deleteCms({ collection: 'institutionContents', id: c.id }).unwrap();
                              toast.success('কনটেন্ট মুছে ফেলা হয়েছে।');
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-destructive" />
                          </Button>
                        </div>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{c.description}</p>
                  </Card>
                );
              })}
          </div>
        </div>
      )}

      {tab === 'mission' && (
        <Card className="overflow-hidden">
          <form onSubmit={handleSaveMission} className="space-y-6 p-4 sm:p-6">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <section className="space-y-5 rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/5 via-surface to-surface p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Target className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">আমাদের লক্ষ্য</h3>
                    <p className="text-sm text-muted-foreground">ওয়েবসাইটের লক্ষ্য কার্ডে এই লেখা দেখানো হবে।</p>
                  </div>
                </div>
                <FormField label={'লক্ষ্যের বিবরণ'} required>
                  <Textarea
                    required
                    placeholder="বিদ্যালয়ের লক্ষ্য লিখুন..."
                    rows={6}
                    value={mission}
                    onChange={(e) => setMission(e.target.value)}
                  />
                </FormField>
              </section>

              <section className="space-y-5 rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/5 via-surface to-surface p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700">
                    <Flag className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">আমাদের উদ্দেশ্য</h3>
                    <p className="text-sm text-muted-foreground">ওয়েবসাইটের উদ্দেশ্য কার্ডে এই লেখা দেখানো হবে।</p>
                  </div>
                </div>
                <FormField label={'উদ্দেশ্যের বিবরণ'} required>
                  <Textarea
                    required
                    placeholder="বিদ্যালয়ের উদ্দেশ্য লিখুন..."
                    rows={6}
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                  />
                </FormField>
              </section>
            </div>

            <div className="flex justify-end border-t border-border pt-5">
              <Button type="submit" variant="primary" disabled={savingMission}>
                <Save className="w-4 h-4" />
                {savingMission ? 'সংরক্ষণ হচ্ছে...' : 'লক্ষ্য ও উদ্দেশ্য সংরক্ষণ করুন'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'leadership' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={() => openLeaderEditor()}>
              <Plus className="w-4 h-4" />
              {'নতুন বাণী যুক্ত করুন'}
            </Button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {db.leadershipMessages.map((m) => (
              <Card key={m.id} className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {m.photo ? (
                      <img
                        src={resolveMediaUrl(m.photo)}
                        alt={m.personName}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-full object-cover object-top border border-border shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-surface-muted border border-border flex items-center justify-center shrink-0">
                        <ImageIcon className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div>
                      <p className="text-base font-bold text-foreground">{m.personName}</p>
                      <p className="text-sm text-primary font-medium">{m.designation}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => openLeaderEditor(m)}>
                      <Pencil className="w-3.5 h-3.5" />
                      {'সম্পাদনা'}
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-4 leading-relaxed whitespace-pre-line">{m.message}</p>
                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <Switch
                    checked={m.isPublished}
                    onChange={() => toggleCms({ collection: 'leadershipMessages', id: m.id, field: 'isPublished' })}
                    label={m.isPublished ? 'ওয়েবসাইটে প্রকাশিত' : 'খসড়া'}
                  />
                  <Link
                    href={m.type === LeadershipType.PRINCIPAL ? '/about/head-teacher-message' : '/about/chairman-message'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    {'পাবলিক পেজে দেখুন ↗'}
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'administrators' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {'সহকারী প্রধান শিক্ষক ও প্রশাসনিক প্রধানদের নাম, পদবি, ছবি, দায়িত্বকাল ও বক্তব্য এখান থেকে যোগ বা পরিবর্তন করুন।'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/about/assistant-head" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="w-4 h-4" />
                  {'সহকারী প্রধান পেজ দেখুন'}
                </Button>
              </Link>
              <Button variant="primary" size="sm" onClick={() => openAdminEditor()}>
                <Plus className="w-4 h-4" />
                {'নতুন প্রশাসক যুক্ত করুন'}
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {db.administrators.map((a) => (
              <Card key={a.id} className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={getStaffPortrait(a.photo, null, a.staffId || a.id)}
                      alt={a.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-full object-cover object-top border border-border shrink-0"
                    />
                    <div>
                      <p className="text-base font-bold text-foreground">{a.name}</p>
                      <p className="text-sm text-primary font-medium">{a.designation}</p>
                      {a.startDate && (
                        <p className="text-sm text-muted-foreground tabular-nums">
                          {`দায়িত্বকাল শুরু: ${formatDateShort(a.startDate, 'bn')}`}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => openAdminEditor(a)}>
                      <Pencil className="w-3.5 h-3.5" />
                      {'সম্পাদনা'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await deleteCms({ collection: 'administrators', id: a.id }).unwrap();
                        toast.success('প্রশাসনিক সদস্য মুছে ফেলা হয়েছে।');
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
                {a.message && (
                  <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed whitespace-pre-line">{a.message}</p>
                )}
                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <Switch
                    checked={a.isActive}
                    onChange={() => toggleCms({ collection: 'administrators', id: a.id, field: 'isActive' })}
                    label={a.isActive ? 'ওয়েবসাইটে সক্রিয়' : 'নিষ্ক্রিয়'}
                  />
                  <Link
                    href="/about/assistant-head"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-primary hover:underline"
                  >
                    {'পাবলিক পেজে দেখুন ↗'}
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'committee' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {'ম্যানেজিং কমিটির সদস্যদের ছবি, পদবি ও যোগাযোগ নম্বর এখান থেকে যোগ বা পরিবর্তন করুন।'}
            </p>
            <Button variant="primary" size="sm" onClick={() => openCommitteeEditor()}>
              <Plus className="w-4 h-4" />
              {'নতুন সদস্য যুক্ত করুন'}
            </Button>
          </div>
          <Card className="overflow-x-auto">
            <table className="w-full text-base">
              <thead className="bg-surface-muted/70 text-muted-foreground border-b border-border">
                <tr>
                  <th className="p-3 text-left">{'সদস্যের নাম'}</th>
                  <th className="p-3 text-left">{'পদবি'}</th>
                  <th className="p-3 text-left">{'ফোন'}</th>
                  <th className="p-3 text-right">{'অ্যাকশন'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {db.managingCommittee.map((m) => (
                  <tr key={m.id} className="hover:bg-surface-muted/30">
                    <td className="p-3 font-medium">
                      <div className="flex items-center gap-3">
                        <img
                          src={getCommitteePortrait(m.photo, m.id, m.designation)}
                          alt={m.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover object-top border border-border shrink-0"
                        />
                        <span className="font-semibold text-foreground">{m.name}</span>
                      </div>
                    </td>
                    <td className="p-3 text-muted-foreground">{m.designation}</td>
                    <td className="p-3 tabular-nums">{m.phone ?? '—'}</td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openCommitteeEditor(m)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            await deleteCms({ collection: 'managingCommittee', id: m.id }).unwrap();
                            toast.success('সদস্য তালিকা থেকে সরানো হয়েছে।');
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === 'manpower' && <AdminWebsiteManpowerTab />}

      {tab === 'facilities' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={() => openFacilityEditor()}>
              <Plus className="w-4 h-4" />
              {'নতুন সুবিধা যুক্ত করুন'}
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {db.facilities.map((f) => (
              <Card key={f.id} className="p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <StatusBadge enumName="FacilityType" value={f.type} />
                    <h3 className="text-base font-bold text-foreground mt-1.5">{f.name}</h3>
                    {f.isActive && f.showOnHome && <p className="text-sm text-muted-foreground">হোমপেজের ক্রম {f.homeSortOrder ?? 0}</p>}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => openFacilityEditor(f)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await deleteCms({ collection: 'facilities', id: f.id }).unwrap();
                        toast.success('সুবিধা মুছে ফেলা হয়েছে।');
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* History Content Modal */}
      <Modal
        open={contentModalOpen}
        onClose={() => setContentModalOpen(false)}
        title={contentForm.id ? 'পরিচিতি অনুচ্ছেদ সম্পাদনা' : 'নতুন অনুচ্ছেদ'}
        maxWidth="max-w-xl"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!contentForm.title.trim() || !contentForm.description.trim()) return;
            await upsertCms({
              collection: 'institutionContents',
              item: {
                ...(contentForm.id ? { id: contentForm.id } : {}),
                type: contentForm.type,
                title: contentForm.title.trim(),
                description: contentForm.description.trim(),
                isPublished: contentForm.isPublished,
              },
            }).unwrap();
            toast.success('পরিচিতি কনটেন্ট সংরক্ষিত হয়েছে।');
            setContentModalOpen(false);
          }}
          className="space-y-4"
        >
          <FormField label={'ধরন'}>
            <Select
              value={contentForm.type}
              onChange={(e) => setContentForm({ ...contentForm, type: e.target.value as InstitutionContentType })}
            >
              <option value={InstitutionContentType.INFRASTRUCTURE}>{'অবকাঠামো'}</option>
            </Select>
          </FormField>
          <FormField label={'শিরোনাম'} required>
            <Input placeholder="শিরোনাম লিখুন" value={contentForm.title} onChange={(e) => setContentForm({ ...contentForm, title: e.target.value })} />
          </FormField>
          <FormField label={'বিস্তারিত বিবরণ'} required>
            <Textarea placeholder="বিস্তারিত বিবরণ লিখুন..." rows={5} value={contentForm.description} onChange={(e) => setContentForm({ ...contentForm, description: e.target.value })} />
          </FormField>
          <div className="flex items-center justify-between pt-2">
            <Switch checked={contentForm.isPublished} onChange={(v) => setContentForm({ ...contentForm, isPublished: v })} label={'প্রকাশিত'} />
            <Button type="submit" variant="primary" disabled={saving}>
              <Save className="w-4 h-4" /> {'সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Leadership Message Modal */}
      <Modal
        open={leaderModalOpen}
        onClose={() => setLeaderModalOpen(false)}
        title={'নেতৃত্বের বাণী সম্পাদনা'}
        maxWidth="max-w-2xl"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!leaderForm.personName.trim() || !leaderForm.message.trim()) return;
            await upsertCms({
              collection: 'leadershipMessages',
              item: {
                ...(leaderForm.id ? { id: leaderForm.id } : {}),
                personName: leaderForm.personName.trim(),
                sortOrder: leaderForm.sortOrder,
                designation: leaderForm.designation.trim(),
                type: leaderForm.type,
                photo: leaderForm.photo || null,
                message: leaderForm.message.trim(),
                isPublished: leaderForm.isPublished,
              },
            }).unwrap();
            toast.success('বাণী সফলভাবে সংরক্ষিত হয়েছে।');
            setLeaderModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label={'নাম'} required>
              <Input placeholder="নাম লিখুন" value={leaderForm.personName} onChange={(e) => setLeaderForm({ ...leaderForm, personName: e.target.value })} />
            </FormField>
            <FormField label={'পদবি'} required>
              <Input placeholder="পদবি লিখুন" value={leaderForm.designation} onChange={(e) => setLeaderForm({ ...leaderForm, designation: e.target.value })} />
            </FormField>
            <FormField label="প্রদর্শনের ক্রম">
              <Input type="number" min={0} value={leaderForm.sortOrder} onChange={(e) => setLeaderForm({ ...leaderForm, sortOrder: Number(e.target.value) })} />
            </FormField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <FormField label={'ভূমিকা'}>
              <Select value={leaderForm.type} onChange={(e) => setLeaderForm({ ...leaderForm, type: e.target.value as LeadershipType })}>
                <option value={LeadershipType.PRINCIPAL}>{'প্রধান শিক্ষক'}</option>
                <option value={LeadershipType.CHAIRMAN}>{'সভাপতি (ম্যানেজিং কমিটি)'}</option>
              </Select>
            </FormField>
            <FormField label={'পোর্ট্রেট ছবি আপলোড (R2 স্টোরেজ)'}>
              <div className="space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingMedia}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const uploaded = await uploadCmsMedia({ file, folder: 'leadership' }).unwrap();
                      setLeaderForm((prev) => ({ ...prev, photo: uploaded.url }));
                      toast.success('পোর্ট্রেট ছবি R2-তে আপলোড হয়েছে।');
                    } catch (error) {
                      toast.error((error as { message?: string }).message ?? 'ছবি আপলোড ব্যর্থ হয়েছে।');
                    }
                  }}
                  className="block w-full text-sm text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-[var(--radius)] file:border file:border-border file:bg-surface-muted file:text-foreground cursor-pointer disabled:opacity-50"
                />
                {leaderForm.photo && (
                  <img
                    src={resolveMediaUrl(leaderForm.photo)}
                    alt="Leader preview"
                    className="h-12 w-12 rounded-full object-cover object-top border border-border"
                  />
                )}
              </div>
            </FormField>
          </div>
          <FormField label={'সম্পূর্ণ বাণী'} required>
            <Textarea placeholder="সম্পূর্ণ বাণী লিখুন..." rows={6} value={leaderForm.message} onChange={(e) => setLeaderForm({ ...leaderForm, message: e.target.value })} />
          </FormField>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={saving || uploadingMedia}>
              <Save className="w-4 h-4" /> {'বাণী সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Committee Member Modal */}
      <Modal
        open={committeeModalOpen}
        onClose={() => setCommitteeModalOpen(false)}
        title={committeeForm.id ? 'কমিটি সদস্য সম্পাদনা' : 'নতুন কমিটি সদস্য'}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!committeeForm.name.trim() || !committeeForm.designation.trim()) return;
            await upsertCms({
              collection: 'managingCommittee',
              item: {
                ...(committeeForm.id ? { id: committeeForm.id } : {}),
                name: committeeForm.name.trim(),
                designation: committeeForm.designation.trim(),
                phone: committeeForm.phone.trim() || null,
                photo: committeeForm.photo || null,
              },
            }).unwrap();
            toast.success('কমিটি সদস্য সংরক্ষিত হয়েছে।');
            setCommitteeModalOpen(false);
          }}
          className="space-y-4"
        >
          <FormField label={'নাম'} required>
            <Input placeholder="নাম লিখুন" value={committeeForm.name} onChange={(e) => setCommitteeForm({ ...committeeForm, name: e.target.value })} />
          </FormField>
          <FormField label={'পদবি'} required>
            <Input placeholder="পদবি লিখুন" value={committeeForm.designation} onChange={(e) => setCommitteeForm({ ...committeeForm, designation: e.target.value })} />
          </FormField>
          <FormField label={'ফোন নম্বর'}>
            <Input placeholder="মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)" value={committeeForm.phone} onChange={(e) => setCommitteeForm({ ...committeeForm, phone: e.target.value })} />
          </FormField>
          <FormField label={'সদস্যের ছবি আপলোড (R2 স্টোরেজ)'}>
            <div className="space-y-2">
              <input
                type="file"
                accept="image/*"
                disabled={uploadingMedia}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const uploaded = await uploadCmsMedia({ file, folder: 'committee' }).unwrap();
                    setCommitteeForm((prev) => ({ ...prev, photo: uploaded.url }));
                    toast.success('সদস্যের ছবি R2-তে আপলোড হয়েছে।');
                  } catch (error) {
                    toast.error((error as { message?: string }).message ?? 'ছবি আপলোড ব্যর্থ হয়েছে।');
                  }
                }}
                className="block w-full text-sm text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-[var(--radius)] file:border file:border-border file:bg-surface-muted file:text-foreground cursor-pointer disabled:opacity-50"
              />
              {committeeForm.photo && (
                <img
                  src={resolveMediaUrl(committeeForm.photo)}
                  alt="Committee preview"
                  className="h-12 w-12 rounded-full object-cover object-top border border-border"
                />
              )}
            </div>
          </FormField>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={saving || uploadingMedia}>
              <Save className="w-4 h-4" /> {'সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Facility Modal */}
      <Modal
        open={facilityModalOpen}
        onClose={() => setFacilityModalOpen(false)}
        title={facilityForm.id ? 'সুবিধা সম্পাদনা' : 'নতুন সুবিধা যুক্ত করুন'}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!facilityForm.name.trim()) return;
            await upsertCms({
              collection: 'facilities',
              item: {
                ...(facilityForm.id ? { id: facilityForm.id } : {}),
                name: facilityForm.name.trim(),
                type: facilityForm.type,
                description: facilityForm.description.trim(),
                isActive: facilityForm.isActive,
                image: facilityForm.image || null,
                showOnHome: facilityForm.showOnHome,
                homeSortOrder: facilityForm.homeSortOrder,
              },
            }).unwrap();
            toast.success('ক্যাম্পাস সুবিধা সংরক্ষিত হয়েছে।');
            setFacilityModalOpen(false);
          }}
          className="space-y-4"
        >
          <FormField label={'সুবিধার নাম'} required>
            <Input placeholder="সুবিধার নাম লিখুন" value={facilityForm.name} onChange={(e) => setFacilityForm({ ...facilityForm, name: e.target.value })} />
          </FormField>
          <FormField label={'ধরন'}>
            <Select value={facilityForm.type} onChange={(e) => setFacilityForm({ ...facilityForm, type: e.target.value as FacilityType })}>
              <option value={FacilityType.LAB}>{'গবেষণাগার / ল্যাব'}</option>
              <option value={FacilityType.MULTIMEDIA}>{'মাল্টিমিডিয়া ও আইসিটি'}</option>
              <option value={FacilityType.LIBRARY}>{'গ্রন্থাগার'}</option>
              <option value={FacilityType.PLAYGROUND}>{'খেলার মাঠ'}</option>
              <option value={FacilityType.OTHER}>{'অন্যান্য'}</option>
            </Select>
          </FormField>
          <FormField label={'বিবরণ'}>
            <Textarea placeholder="বিবরণ লিখুন..." rows={3} value={facilityForm.description} onChange={(e) => setFacilityForm({ ...facilityForm, description: e.target.value })} />
          </FormField>
          <FormField label="সুবিধার ছবি">
            {facilityForm.image && (
              <div className="mb-2 flex items-center gap-3">
                <img src={resolveMediaUrl(facilityForm.image)} alt="" className="h-16 w-24 rounded object-cover" />
                <Button type="button" variant="outline" size="sm" onClick={() => setFacilityForm({ ...facilityForm, image: '' })}>ছবি সরান</Button>
              </div>
            )}
            <Input type="file" accept="image/*" disabled={uploadingMedia} onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const uploaded = await uploadCmsMedia({ file, folder: 'facilities' }).unwrap();
                setFacilityForm((prev) => ({ ...prev, image: uploaded.url }));
              } catch {
                toast.error('ছবি আপলোড করা যায়নি।');
              }
            }} />
          </FormField>
          <Switch checked={facilityForm.isActive} label="সুবিধাটি প্রকাশ করুন" onChange={(isActive) => setFacilityForm({ ...facilityForm, isActive })} />
          <Switch checked={facilityForm.showOnHome} label="হোমপেজে দেখান" onChange={(showOnHome) => setFacilityForm({ ...facilityForm, showOnHome })} />
          {facilityForm.showOnHome && (
            <FormField label="হোমপেজে প্রদর্শনক্রম" hint="কম সংখ্যার সুবিধা আগে দেখাবে। হোমপেজে সর্বোচ্চ ৪টি দেখা যাবে।">
              <Input type="number" min={0} step={1} value={facilityForm.homeSortOrder} onChange={(e) => setFacilityForm({ ...facilityForm, homeSortOrder: Number(e.target.value) })} />
            </FormField>
          )}
          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={saving || uploadingMedia}>
              <Save className="w-4 h-4" /> {'সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Administrator / Assistant Head Modal */}
      <Modal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        title={adminForm.id ? 'সহকারী প্রধান / প্রশাসক সম্পাদনা' : 'নতুন প্রশাসক / সহকারী প্রধান যুক্ত করুন'}
        maxWidth="max-w-2xl"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!adminForm.name.trim() || !adminForm.designation.trim()) return;
            await upsertCms({
              collection: 'administrators',
              item: {
                ...(adminForm.id ? { id: adminForm.id } : {}),
                name: adminForm.name.trim(),
                designation: adminForm.designation.trim(),
                qualification: adminForm.qualification.trim() || null,
                department: adminForm.department.trim() || null,
                phone: adminForm.phone.trim() || null,
                email: adminForm.email.trim() || null,
                photo: adminForm.photo || null,
                message: adminForm.message.trim() || null,
                startDate: adminForm.startDate ? adminForm.startDate : null,
                isActive: adminForm.isActive,
              },
            }).unwrap();
            toast.success('প্রশাসনিক তথ্য সফলভাবে সংরক্ষিত হয়েছে।');
            setAdminModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label={'পূর্ণ নাম'} required>
              <Input
                placeholder="নাম লিখুন"
                value={adminForm.name}
                onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
              />
            </FormField>
            <FormField label={'পদবি'} required hint={'পাবলিক পেজে দেখাতে “সহকারী প্রধান শিক্ষক” লিখুন'}>
              <Input
                placeholder="যেমন: সহকারী প্রধান শিক্ষক"
                value={adminForm.designation}
                onChange={(e) => setAdminForm({ ...adminForm, designation: e.target.value })}
              />
            </FormField>
            <FormField label={'শিক্ষাগত যোগ্যতা'}>
              <Input
                placeholder="যেমন: এম.এসসি (গণিত), বি.এড"
                value={adminForm.qualification}
                onChange={(e) => setAdminForm({ ...adminForm, qualification: e.target.value })}
              />
            </FormField>
            <FormField label={'বিভাগ / বিষয়'}>
              <Input
                placeholder="যেমন: গণিত ও বিজ্ঞান"
                value={adminForm.department}
                onChange={(e) => setAdminForm({ ...adminForm, department: e.target.value })}
              />
            </FormField>
            <FormField label={'মোবাইল নম্বর'}>
              <Input
                placeholder="যেমন: +88017XXXXXXXX"
                value={adminForm.phone}
                onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
              />
            </FormField>
            <FormField label={'ইমেইল'}>
              <Input
                type="email"
                placeholder="যেমন: assistant.head@butphs.edu.bd"
                value={adminForm.email}
                onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <FormField label={'দায়িত্বকাল শুরুর তারিখ'}>
              <Input
                type="date"
                value={adminForm.startDate}
                onChange={(e) => setAdminForm({ ...adminForm, startDate: e.target.value })}
              />
            </FormField>
            <FormField label={'পোর্ট্রেট ছবি আপলোড (R2 স্টোরেজ)'}>
              <div className="space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingMedia}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const uploaded = await uploadCmsMedia({ file, folder: 'administrators' }).unwrap();
                      setAdminForm((prev) => ({ ...prev, photo: uploaded.url }));
                      toast.success('পোর্ট্রেট ছবি R2-তে আপলোড হয়েছে।');
                    } catch (error) {
                      toast.error((error as { message?: string }).message ?? 'ছবি আপলোড ব্যর্থ হয়েছে।');
                    }
                  }}
                  className="block w-full text-sm text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-[var(--radius)] file:border file:border-border file:bg-surface-muted file:text-foreground cursor-pointer disabled:opacity-50"
                />
                {adminForm.photo && (
                  <div className="flex items-center gap-2">
                    <img
                      src={resolveMediaUrl(adminForm.photo)}
                      alt="Admin preview"
                      className="h-12 w-12 rounded-full object-cover object-top border border-border"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAdminForm((prev) => ({ ...prev, photo: '' }))}
                    >
                      {'ছবি সরান'}
                    </Button>
                  </div>
                )}
              </div>
            </FormField>
          </div>

          <FormField label={'সংক্ষিপ্ত বক্তব্য / দায়িত্ব বিবরণ'}>
            <Textarea
              placeholder="সহকারী প্রধান শিক্ষকের সংক্ষিপ্ত বক্তব্য বা দায়িত্ব লিখুন..."
              rows={4}
              value={adminForm.message}
              onChange={(e) => setAdminForm({ ...adminForm, message: e.target.value })}
            />
          </FormField>

          <div className="flex items-center justify-between pt-2">
            <Switch
              checked={adminForm.isActive}
              onChange={(v) => setAdminForm({ ...adminForm, isActive: v })}
              label={'ওয়েবসাইটে প্রকাশ করুন'}
            />
            <Button type="submit" variant="primary" disabled={saving || uploadingMedia}>
              <Save className="w-4 h-4" /> {'সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ============================================================================
 * 3. WEBSITE CMS — MEDIA, ADMISSION & PUBLICATIONS (`/admin/website/media`)
 * Tabs: gallery | admission | publications | achievements
 * ============================================================================ */

