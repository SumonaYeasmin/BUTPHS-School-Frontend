'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { safeWebsiteUrl } from '@/src/lib/website-url';
import { extractYouTubeVideoId, getYouTubeEmbedUrl, isDirectVideoSource } from '@/src/features/community/utils/media';
import { AdminInstitutionStars } from './AdminInstitutionStars';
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
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Save,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useDeleteCmsItemMutation,
  useGetAdminCmsBundleQuery,
  useReorderCmsItemsMutation,
  useToggleCmsItemMutation,
  useUpdateCmsProfileMutation,
  useUpdateContactInfoMutation,
  useUploadCmsMediaMutation,
  useUpsertCmsItemMutation,
} from '@/src/store/api';
import { resolveMediaUrl } from '@/src/lib/media-url';
import { formatDateShort, formatNumber } from '@/src/lib/formatters';
import {
  getCampusPhoto,
  getCommitteePortrait,
  LoadingSkeleton,
  PageHeader,
  SchoolEmblem,
} from '@/src/components/shared/Feedback';
import { AdminCmsLoadError } from './AdminCmsLoadError';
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

/** হিরো সেকশনের কুইক লিংক কার্ডের নির্দিষ্ট সংখ্যা (backend এর সাথে একই)। */
const HERO_QUICK_LINK_COUNT = 4;

function getApiErrorMessage(err: unknown, fallback: string) {
  if (err && typeof err === 'object') {
    const data = (err as { data?: { message?: unknown } }).data;
    if (data && typeof data.message === 'string') return data.message;
    if (data && Array.isArray(data.message) && typeof data.message[0] === 'string') return data.message[0];
  }
  return fallback;
}

/* ============================================================================
 * 1. WEBSITE CMS — HOME & BRANDING (`/admin/website/home`)
 * Tabs: branding | banners | quick-links | contact
 * ============================================================================ */

export function AdminWebsiteHomePage({
  defaultTab = 'branding',
}: {
  defaultTab?: 'branding' | 'banners' | 'quick-links' | 'contact' | 'stars';
}) {
  const { data: db, isLoading, isError, error, refetch } = useGetAdminCmsBundleQuery();
  const [updateProfile, { isLoading: savingProfile }] = useUpdateCmsProfileMutation();
  const [updateContact, { isLoading: savingContact }] = useUpdateContactInfoMutation();
  const [uploadCmsMedia, { isLoading: uploadingMedia }] = useUploadCmsMediaMutation();
  const [upsertCms, { isLoading: savingItem }] = useUpsertCmsItemMutation();
  const [deleteCms] = useDeleteCmsItemMutation();
  const [toggleCms] = useToggleCmsItemMutation();
  const [reorderCms] = useReorderCmsItemsMutation();
  const [tab, setTab] = useState(defaultTab);

  // Branding Profile State
  const [profileForm, setProfileForm] = useState({
    name: '',
    nameEn: '',
    motto: '',
    description: '',
    eiin: '',
    schoolCode: '',
    establishedYear: '1898',
    publishStudentCount: false,
    campusLandDecimals: '',
    campusBuildingCount: '',
    campusClassroomCount: '',
    campusLabCount: '',
    campusMultimediaRoomCount: '',
    homeVideoUrl: '',
    homeVideoTitle: '',
  });

  // Contact & Map State
  const [contactForm, setContactForm] = useState({
    address: '',
    phone: '',
    email: '',
    mapUrl: '',
  });

  // Banner Modal State
  const [dragBannerId, setDragBannerId] = useState<string | null>(null);
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [bannerForm, setBannerForm] = useState({
    id: '',
    title: '',
    subtitle: '',
    image: 'campus-heritage',
    link: '',
    ctaLabel: '',
    isActive: true,
  });

  // Quick Link Modal State
  const [dragLinkId, setDragLinkId] = useState<string | null>(null);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkForm, setLinkForm] = useState({
    id: '',
    title: '',
    url: '',
    icon: '',
    isButton: false,
    isActive: true,
  });

  useEffect(() => {
    if (!db) return;
    if (db.schoolProfile) {
      setProfileForm({
        name: db.schoolProfile.name ?? '',
        nameEn: db.schoolProfile.nameEn ?? 'Bijhari Upashi Tara Prasanna High School',
        motto: db.schoolProfile.motto ?? '',
        description: db.schoolProfile.description ?? '',
        eiin: db.schoolProfile.eiin ?? '',
        schoolCode: db.schoolProfile.schoolCode ?? '',
        establishedYear: String(db.schoolProfile.establishedYear ?? 1898),
        publishStudentCount: db.schoolProfile.publishStudentCount ?? false,
        campusLandDecimals: String(db.schoolProfile.campusLandDecimals ?? ''),
        campusBuildingCount: String(db.schoolProfile.campusBuildingCount ?? ''),
        campusClassroomCount: String(db.schoolProfile.campusClassroomCount ?? ''),
        campusLabCount: String(db.schoolProfile.campusLabCount ?? ''),
        campusMultimediaRoomCount: String(db.schoolProfile.campusMultimediaRoomCount ?? ''),
        homeVideoUrl: db.schoolProfile.socialLinks?.homeVideoUrl ?? '',
        homeVideoTitle: db.schoolProfile.socialLinks?.homeVideoTitle ?? '',
      });
    }
    if (db.contactInfo) {
      setContactForm({
        address: db.contactInfo.address ?? '',
        phone: db.contactInfo.phone ?? '',
        email: db.contactInfo.email ?? '',
        mapUrl: db.contactInfo.mapUrl ?? '',
      });
    }
  }, [db]);

  if (isLoading && !db) return <LoadingSkeleton />;
  if (!db) {
    return isError ? (
      <AdminCmsLoadError error={error} onRetry={refetch} />
    ) : (
      <LoadingSkeleton />
    );
  }

  const sortedBanners = [...db.banners].sort((a, b) => a.sortOrder - b.sortOrder);
  const sortedLinks = [...db.quickLinks].sort((a, b) => a.sortOrder - b.sortOrder);
  // হিরো সেকশনে ঠিক ${HERO_QUICK_LINK_COUNT}টি সক্রিয় কুইক লিংক কার্ড থাকতে হবে।
  const activeLinkCount = sortedLinks.filter((l) => l.isActive).length;
  const canAddLink = activeLinkCount < HERO_QUICK_LINK_COUNT;
  const canRemoveLink = (ql: QuickLink) => !ql.isActive || activeLinkCount > HERO_QUICK_LINK_COUNT;
  const canToggleLink = (ql: QuickLink) =>
    ql.isActive ? activeLinkCount > HERO_QUICK_LINK_COUNT : activeLinkCount < HERO_QUICK_LINK_COUNT;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedVideoUrl = profileForm.homeVideoUrl.trim();
    if (
      trimmedVideoUrl &&
      !extractYouTubeVideoId(trimmedVideoUrl) &&
      !isDirectVideoSource(trimmedVideoUrl)
    ) {
      toast.error('সঠিক YouTube ভিডিও লিংক (watch, youtu.be, shorts বা embed) দিন।');
      return;
    }
    try {
      const existingSocial = db.schoolProfile?.socialLinks ?? {};
      await updateProfile({
        publishStudentCount: profileForm.publishStudentCount,
        campusLandDecimals: profileForm.campusLandDecimals === '' ? null : Number(profileForm.campusLandDecimals),
        campusBuildingCount: profileForm.campusBuildingCount === '' ? null : Number(profileForm.campusBuildingCount),
        campusClassroomCount: profileForm.campusClassroomCount === '' ? null : Number(profileForm.campusClassroomCount),
        campusLabCount: profileForm.campusLabCount === '' ? null : Number(profileForm.campusLabCount),
        campusMultimediaRoomCount: profileForm.campusMultimediaRoomCount === '' ? null : Number(profileForm.campusMultimediaRoomCount),
        motto: profileForm.motto.trim() || null,
        description: profileForm.description.trim() || null,
        socialLinks: {
          ...existingSocial,
          homeVideoUrl: trimmedVideoUrl || undefined,
          homeVideoTitle: profileForm.homeVideoTitle.trim() || undefined,
        },
      }).unwrap();
      toast.success('হোমপেজের তথ্য সংরক্ষিত হয়েছে।');
    } catch (error) {
      toast.error((error as { message?: string }).message ?? 'প্রোফাইল সংরক্ষণে সমস্যা হয়েছে।');
    }
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateContact({
        address: contactForm.address.trim(),
        phone: contactForm.phone.trim() || null,
        email: contactForm.email.trim() || null,
        mapUrl: contactForm.mapUrl.trim() || null,
      }).unwrap();
      toast.success('যোগাযোগ ও ম্যাপ তথ্য হালনাগাদ হয়েছে।');
    } catch (error) {
      toast.error((error as { message?: string }).message ?? 'যোগাযোগ তথ্য সংরক্ষণে সমস্যা হয়েছে।');
    }
  };

  const openBannerEditor = (b?: WebsiteBanner) => {
    setBannerForm({
      id: b?.id ?? '',
      title: b?.title ?? '',
      subtitle: b?.subtitle ?? '',
      image: b?.image ?? 'campus-heritage',
      link: b?.link ?? '',
      ctaLabel: b?.ctaLabel ?? '',
      isActive: b?.isActive ?? true,
    });
    setBannerModalOpen(true);
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerForm.title.trim()) {
      toast.error('ব্যানারের শিরোনাম লিখুন।');
      return;
    }
    if ((bannerForm.link.trim() || bannerForm.ctaLabel.trim()) && !safeWebsiteUrl(bannerForm.link)) {
      toast.error('বাটনের সঠিক গন্তব্য লিংক দিন।');
      return;
    }
    await upsertCms({
      collection: 'banners',
      item: {
        ...(bannerForm.id ? { id: bannerForm.id } : {}),
        title: bannerForm.title.trim(),
        subtitle: bannerForm.subtitle.trim(),
        image: bannerForm.image,
        link: bannerForm.link.trim() || null,
        ctaLabel: bannerForm.ctaLabel.trim() || null,
        isActive: bannerForm.isActive,
      },
    }).unwrap();
    toast.success('হিরো ব্যানার সংরক্ষিত হয়েছে।');
    setBannerModalOpen(false);
  };

  const moveBanner = async (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= sortedBanners.length || fromIdx === toIdx) return;
    const next = [...sortedBanners];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    await reorderCms({ collection: 'banners', orderedIds: next.map((x) => x.id) }).unwrap();
    toast.success('ব্যানারের ক্রম হালনাগাদ হয়েছে।');
  };

  const openLinkEditor = (ql?: QuickLink) => {
    setLinkForm({
      id: ql?.id ?? '',
      title: ql?.title ?? '',
      url: ql?.url ?? '',
      icon: ql?.icon ?? '',
      isButton: ql?.isButton ?? false,
      isActive: ql?.isActive ?? true,
    });
    setLinkModalOpen(true);
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkForm.title.trim() || !safeWebsiteUrl(linkForm.url)) {
      toast.error('লিংকের শিরোনাম ও URL লিখুন।');
      return;
    }
    if (!linkForm.id && !canAddLink) {
      toast.error(`হিরো সেকশনে ঠিক ${HERO_QUICK_LINK_COUNT}টি কার্ড থাকতে হবে। নতুন যোগ করতে আগে একটি মুছুন।`);
      return;
    }
    try {
      await upsertCms({
        collection: 'quickLinks',
        item: {
          ...(linkForm.id ? { id: linkForm.id } : {}),
          title: linkForm.title.trim(),
          url: linkForm.url.trim(),
          icon: linkForm.icon || null,
          isButton: linkForm.isButton,
        },
      }).unwrap();
      toast.success('দ্রুত লিংক সংরক্ষিত হয়েছে।');
      setLinkModalOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'দ্রুত লিংক সংরক্ষণ করা যায়নি।'));
    }
  };

  const handleToggleLink = async (ql: QuickLink) => {
    if (!canToggleLink(ql)) {
      toast.error(`হিরো সেকশনে ঠিক ${HERO_QUICK_LINK_COUNT}টি সক্রিয় কার্ড থাকতে হবে।`);
      return;
    }
    try {
      await toggleCms({ collection: 'quickLinks', id: ql.id, field: 'isActive' }).unwrap();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'অবস্থা পরিবর্তন করা যায়নি।'));
    }
  };

  const handleDeleteLink = async (ql: QuickLink) => {
    if (!canRemoveLink(ql)) {
      toast.error(`হিরো সেকশনে ঠিক ${HERO_QUICK_LINK_COUNT}টি কার্ড থাকতে হবে। মুছতে না চাইলে এটি সম্পাদনা করুন।`);
      return;
    }
    try {
      await deleteCms({ collection: 'quickLinks', id: ql.id }).unwrap();
      toast.success('লিংক মুছে ফেলা হয়েছে।');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'লিংক মুছে ফেলা যায়নি।'));
    }
  };

  const moveLink = async (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= sortedLinks.length || fromIdx === toIdx) return;
    const next = [...sortedLinks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    await reorderCms({ collection: 'quickLinks', orderedIds: next.map((x) => x.id) }).unwrap();
    toast.success('দ্রুত লিংকের ক্রম হালনাগাদ হয়েছে।');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={'ওয়েবসাইট হোম ও ব্র্যান্ডিং'}
        description={'পাবলিক ওয়েবসাইটের ব্র্যান্ডিং প্রোফাইল, হিরো ব্যানার স্লাইডার, দ্রুত লিংক এবং যোগাযোগের তথ্য এক জায়গা থেকে নিয়ন্ত্রণ করুন।'}
        actions={
          <Link href="/" target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm" className="whitespace-nowrap">
              <ExternalLink className="w-4 h-4" />
              {'পাবলিক হোমপেজ দেখুন'}
            </Button>
          </Link>
        }
      />

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'branding', label: 'বিদ্যালয় প্রোফাইল ও ব্র্যান্ডিং' },
          { value: 'banners', label: 'হিরো ব্যানার স্লাইডার', count: db.banners.length },
          { value: 'stars', label: 'কৃতি শিক্ষার্থী ও অ্যালামনাই' },
          { value: 'quick-links', label: 'দ্রুত লিংক', count: db.quickLinks.length },
          { value: 'contact', label: 'যোগাযোগ ও ম্যাপ' },
        ]}
      />

      {tab === 'branding' && (
        <Card className="overflow-hidden">
          <form onSubmit={handleSaveProfile} className="space-y-4 p-4 sm:p-5">
            <div className="flex items-center gap-3 rounded-xl border border-border bg-gradient-to-r from-primary/5 to-transparent p-3 sm:p-4">
              <SchoolEmblem size={48} />
              <div className="min-w-0">
                <p className="font-bold text-base text-foreground">{db.schoolProfile?.name ?? profileForm.name}</p>
                <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                  {'অফিশিয়াল BUTPHS পরিচিতি ও প্রিন্টযোগ্য ডকুমেন্ট ব্র্যান্ডিং — পরিচিতি (/about), ইতিহাস ও প্রিন্টযোগ্য ডকুমেন্টে প্রদর্শিত হয়।'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-xs sm:text-sm text-foreground">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <p className="leading-relaxed">
                {'বিদ্যালয়ের মূল নাম, ইংরেজি নাম, EIIN, বিদ্যালয় কোড, প্রতিষ্ঠার সাল ও অফিশিয়াল মনোগ্রাম স্থায়ী (Fixed/Locked) — রুটিন CMS থেকে এগুলো পরিবর্তন করা যায় না।'}
              </p>
            </div>
            <section className="rounded-xl border border-border p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-foreground">{'স্থায়ী প্রতিষ্ঠানের তথ্য'}</h2>
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{'পরিবর্তনযোগ্য নয়'}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <FormField label={'বিদ্যালয়ের নাম (স্থায়ী)'}>
                  <Input value={profileForm.name} readOnly disabled className="bg-surface-muted/60 opacity-80 cursor-not-allowed" />
                </FormField>
                <FormField label={'ইংরেজি নাম (স্থায়ী)'}>
                  <Input value={profileForm.nameEn} readOnly disabled className="bg-surface-muted/60 opacity-80 cursor-not-allowed" />
                </FormField>
                <FormField label={'স্থাপিত সন (স্থায়ী)'}>
                  <Input value={profileForm.establishedYear} readOnly disabled className="bg-surface-muted/60 opacity-80 cursor-not-allowed" />
                </FormField>
                <FormField label={'EIIN ও কোড (স্থায়ী)'}>
                  <Input
                    value={`${profileForm.eiin || '—'} · কোড: ${profileForm.schoolCode || '—'}`}
                    readOnly
                    disabled
                    className="bg-surface-muted/60 opacity-80 cursor-not-allowed"
                  />
                </FormField>
              </div>
            </section>

            <section className="rounded-xl border border-border p-3 sm:p-4">
              <h2 className="mb-3 text-sm font-bold text-foreground">{'প্রতিষ্ঠানের পরিচিতি'}</h2>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <FormField
                  label={'বিদ্যালয়ের মূলমন্ত্র (Motto)'}
                  hint={'পরিচিতি (/about), ইতিহাস (/about/history) ও প্রিন্টযোগ্য ডকুমেন্ট/অ্যাডমিট কার্ডে প্রদর্শিত হয়।'}
                >
                  <Input placeholder="বিদ্যালয়ের মূলমন্ত্র (Motto) লিখুন" value={profileForm.motto} onChange={(e) => setProfileForm({ ...profileForm, motto: e.target.value })} />
                </FormField>
                <FormField
                  label={'সংক্ষিপ্ত প্রতিষ্ঠান বিবরণ'}
                  hint={'পরিচিতি (/about) ও ইতিহাস (/about/history) পেজে প্রদর্শিত হয়।'}
                >
                  <Textarea rows={2} placeholder="বিদ্যালয়ের সংক্ষিপ্ত পরিচিতি..." value={profileForm.description} onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })} />
                </FormField>
              </div>
            </section>

            <section className="rounded-xl border border-border bg-surface-muted/20 p-3 sm:p-4">
              <div className="mb-3 flex items-center gap-2">
                <Film className="h-4 w-4 shrink-0 text-primary" />
                <h2 className="text-sm font-bold text-foreground">
                  {'হোমপেজ পরিচিতি ভিডিও (কেন আমাদের বিদ্যালয়ে পড়বেন সেকশন)'}
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <FormField
                  label={'YouTube ভিডিও লিংক'}
                  hint={'ফাঁকা রাখলে ডিফল্ট হিসেবে বিদ্যালয়ের যাচাইকৃত YouTube প্রতিবেদন স্বয়ংক্রিয়ভাবে (Autoplay) চলবে।'}
                >
                  <Input
                    placeholder="https://www.youtube.com/watch?v=70x-TFaZ_58"
                    value={profileForm.homeVideoUrl}
                    onChange={(e) => setProfileForm({ ...profileForm, homeVideoUrl: e.target.value })}
                  />
                </FormField>
                <FormField
                  label={'ভিডিও শিরোনাম (ঐচ্ছিক)'}
                  hint={'ডিফল্ট: ১২৫ বছরের ঐতিহ্যবাহী বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়'}
                >
                  <Input
                    placeholder="১২৫ বছরের ঐতিহ্যবাহী বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়"
                    value={profileForm.homeVideoTitle}
                    onChange={(e) => setProfileForm({ ...profileForm, homeVideoTitle: e.target.value })}
                  />
                </FormField>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="mr-1 font-semibold text-muted-foreground">দ্রুত নির্বাচন:</span>
                {[
                  {
                    label: 'জাগো নিউজ প্রতিবেদন (১:২৮)',
                    url: 'https://www.youtube.com/watch?v=70x-TFaZ_58',
                    title: '১২৫ বছরের ঐতিহ্যবাহী বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়',
                  },
                  {
                    label: 'নাগরিক টিভি “আমাদের স্কুল” (৮:৪১)',
                    url: 'https://www.youtube.com/watch?v=2yORh9nw6-s',
                    title: 'নাগরিক টিভিতে প্রচারিত “আমাদের স্কুল অনুষ্ঠান”',
                  },
                  {
                    label: 'বার্ষিক ক্রীড়া অনুষ্ঠান (২:১৫)',
                    url: 'https://www.youtube.com/watch?v=Gv9HSPJ-k_M',
                    title: 'বার্ষিক ক্রীড়া উদ্বোধনী অনুষ্ঠান',
                  },
                ].map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() =>
                      setProfileForm({
                        ...profileForm,
                        homeVideoUrl: preset.url,
                        homeVideoTitle: preset.title,
                      })
                    }
                    className="rounded-full border border-border bg-surface px-2.5 py-1 font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {getYouTubeEmbedUrl(profileForm.homeVideoUrl) && (
                <div className="mt-3 max-w-sm overflow-hidden rounded-lg border border-border bg-black aspect-video">
                  <iframe
                    src={getYouTubeEmbedUrl(profileForm.homeVideoUrl) ?? ''}
                    title="YouTube ভিডিও প্রিভিউ"
                    className="w-full h-full border-0"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
              )}
            </section>

            <fieldset className="space-y-3 rounded-xl border border-border p-3 sm:p-4">
              <legend className="px-2 text-sm font-bold text-foreground">ক্যাম্পাস অবকাঠামো</legend>
              <p className="text-xs text-muted-foreground">অজানা তথ্যের ঘর খালি রাখুন। মাল্টিমিডিয়া শ্রেণিকক্ষ মোট শ্রেণিকক্ষের মধ্যে গণনা করুন।</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {([
                  ['campusLandDecimals', 'মোট জমি (শতক)', '0.01'],
                  ['campusBuildingCount', 'ভবন', '1'],
                  ['campusClassroomCount', 'মোট শ্রেণিকক্ষ', '1'],
                  ['campusLabCount', 'ল্যাব', '1'],
                  ['campusMultimediaRoomCount', 'মাল্টিমিডিয়া শ্রেণিকক্ষ', '1'],
                ] as const).map(([field, label, step]) => (
                  <label key={field} className="grid gap-1.5 text-sm font-medium">
                    {label}
                    <input
                      type="number"
                      min="0"
                      max="1000000"
                      step={step}
                      value={profileForm[field]}
                      onChange={(event) => setProfileForm((form) => ({ ...form, [field]: event.target.value }))}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <section className="flex flex-col gap-2 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <div>
                <h2 className="text-sm font-bold text-foreground">{'হোমপেজের একাডেমিক পরিসংখ্যান'}</h2>
                <p className="text-xs text-muted-foreground">{'চলতি শিক্ষাবর্ষের ভর্তি রেকর্ড যাচাই করে চালু করুন।'}</p>
              </div>
              <Switch checked={profileForm.publishStudentCount} onChange={(publishStudentCount) => setProfileForm({ ...profileForm, publishStudentCount })} label="মোট শিক্ষার্থী ও নতুন ভর্তির সংখ্যা প্রকাশ করুন" />
            </section>
            <div className="flex flex-col-reverse gap-2 border-t border-border pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <Button type="submit" variant="primary" disabled={savingProfile}>
                <Save className="w-4 h-4" />
                {savingProfile ? 'সংরক্ষণ হচ্ছে...' : 'হোমপেজের তথ্য সংরক্ষণ করুন'}
              </Button>
              <button
                type="button"
                onClick={() => setTab('contact')}
                className="text-sm font-medium text-primary hover:underline cursor-pointer"
              >
                {'ফোন, ইমেইল ও ঠিকানা পরিবর্তন করতে "যোগাযোগ ও ম্যাপ" ট্যাবে যান →'}
              </button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'banners' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {'ড্র্যাগ-অ্যান্ড-ড্রপ বা তীর বাটন দিয়ে স্লাইডের ক্রম সাজান। নতুন ব্যানার যুক্ত করলে হোমপেজে সাথে সাথে দেখাবে।'}
            </p>
            <Button variant="primary" size="sm" onClick={() => openBannerEditor()} className="whitespace-nowrap">
              <Plus className="w-4 h-4" />
              {'নতুন ব্যানার যুক্ত করুন'}
            </Button>
          </div>

          <Card className="divide-y divide-border">
            {sortedBanners.map((b, idx) => (
              <div
                key={b.id}
                draggable
                onDragStart={() => setDragBannerId(b.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (!dragBannerId || dragBannerId === b.id) return;
                  const fromIdx = sortedBanners.findIndex((x) => x.id === dragBannerId);
                  moveBanner(fromIdx, idx);
                  setDragBannerId(null);
                }}
                className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-surface-muted/40 transition-colors cursor-grab active:cursor-grabbing"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-base font-bold text-foreground truncate">{b.title}</p>
                    <p className="text-sm text-muted-foreground truncate">{b.subtitle}</p>
                    <p className="text-sm font-mono text-primary mt-0.5">{b.link}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Move banner up"
                    disabled={idx === 0}
                    onClick={() => moveBanner(idx, idx - 1)}
                    className="h-8 w-8 rounded border border-border inline-flex items-center justify-center hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move banner down"
                    disabled={idx === sortedBanners.length - 1}
                    onClick={() => moveBanner(idx, idx + 1)}
                    className="h-8 w-8 rounded border border-border inline-flex items-center justify-center hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <Switch
                    checked={b.isActive}
                    onChange={() => toggleCms({ collection: 'banners', id: b.id, field: 'isActive' })}
                    label={b.isActive ? 'সক্রিয়' : 'বন্ধ'}
                  />
                  <Button variant="outline" size="sm" onClick={() => openBannerEditor(b)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await deleteCms({ collection: 'banners', id: b.id }).unwrap();
                      toast.success('ব্যানার মুছে ফেলা হয়েছে।');
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'stars' && <AdminInstitutionStars />}

      {tab === 'quick-links' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">
                {`হিরো সেকশনে ঠিক ${HERO_QUICK_LINK_COUNT}টি কার্ড থাকতে হবে — কমও নয়, বেশিও নয়। ক্রম এখান থেকে নিয়ন্ত্রণ করুন।`}
              </p>
              <p className={`text-sm font-semibold ${activeLinkCount === HERO_QUICK_LINK_COUNT ? 'text-success' : 'text-destructive'}`}>
                {`সক্রিয় কার্ড: ${activeLinkCount}/${HERO_QUICK_LINK_COUNT}`}
                {activeLinkCount > HERO_QUICK_LINK_COUNT && ' — অতিরিক্ত কার্ড মুছুন বা বন্ধ করুন।'}
                {activeLinkCount < HERO_QUICK_LINK_COUNT && ' — আরও কার্ড যুক্ত করুন।'}
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              disabled={!canAddLink}
              title={canAddLink ? undefined : `সর্বোচ্চ ${HERO_QUICK_LINK_COUNT}টি কার্ড অনুমোদিত`}
              onClick={() => openLinkEditor()}
              className="whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {'নতুন লিংক যুক্ত করুন'}
            </Button>
          </div>

          <Card className="divide-y divide-border">
            {sortedLinks.map((ql, idx) => (
              <div
                key={ql.id}
                draggable
                onDragStart={() => setDragLinkId(ql.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (!dragLinkId || dragLinkId === ql.id) return;
                  const fromIdx = sortedLinks.findIndex((x) => x.id === dragLinkId);
                  moveLink(fromIdx, idx);
                  setDragLinkId(null);
                }}
                className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-surface-muted/40 transition-colors cursor-grab active:cursor-grabbing"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-foreground">{ql.title}</p>
                    <p className="text-sm font-mono text-muted-foreground">{ql.url}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveLink(idx, idx - 1)}
                    className="h-8 w-8 rounded border border-border inline-flex items-center justify-center hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedLinks.length - 1}
                    onClick={() => moveLink(idx, idx + 1)}
                    className="h-8 w-8 rounded border border-border inline-flex items-center justify-center hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <Switch
                    checked={ql.isActive}
                    onChange={() => handleToggleLink(ql)}
                    disabled={!canToggleLink(ql)}
                    label={ql.isActive ? 'সক্রিয়' : 'বন্ধ'}
                  />
                  <Button variant="outline" size="sm" onClick={() => openLinkEditor(ql)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!canRemoveLink(ql)}
                    title={canRemoveLink(ql) ? undefined : `ঠিক ${HERO_QUICK_LINK_COUNT}টি কার্ড বজায় রাখতে হবে`}
                    onClick={() => handleDeleteLink(ql)}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'contact' && (
        <Card className="p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
            <div>
              <h3 className="text-base font-bold text-foreground">
                {'যোগাযোগ ও ক্যাম্পাস ম্যাপ তথ্য'}
              </h3>
              <p className="text-sm text-muted-foreground">
                {'এখানে আপডেট করলে হোমপেজের যোগাযোগ কার্ড এবং যোগাযোগ (/contact) পেজে সাথে সাথে পরিবর্তন হবে।'}
              </p>
            </div>
            <Link href="/contact" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline whitespace-nowrap">
              <span>{'যোগাযোগ পেজ দেখুন'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleSaveContact} className="lg:col-span-7 space-y-5">
              <FormField label={'বিদ্যালয়ের ঠিকানা'} required>
                <Textarea placeholder="বিদ্যালয়ের ঠিকানা লিখুন..." rows={3} value={contactForm.address} onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })} />
              </FormField>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label={'অফিস হেল্পলাইন নম্বর'}>
                  <Input placeholder="মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)" value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} />
                </FormField>
                <FormField label={'অফিসিয়াল ইমেইল'}>
                  <Input placeholder="ইমেইল ঠিকানা লিখুন" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} />
                </FormField>
              </div>
              <FormField label={'Google Maps ডিরেকশন লিংক'}>
                <Input placeholder="সঠিক লিংক (URL) লিখুন" value={contactForm.mapUrl} onChange={(e) => setContactForm({ ...contactForm, mapUrl: e.target.value })} />
              </FormField>
              <Button type="submit" variant="primary" disabled={savingContact}>
                <Save className="w-4 h-4" />
                {savingContact ? 'সংরক্ষণ হচ্ছে...' : 'যোগাযোগ তথ্য সংরক্ষণ করুন'}
              </Button>
            </form>

            <div className="lg:col-span-5 rounded-xl border border-border bg-surface-muted/40 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70">
                <span className="text-sm font-bold text-primary">{'পাবলিক কার্ড প্রিভিউ'}</span>
                <span className="text-xs font-medium text-muted-foreground">{'লাইভ প্রদর্শনী'}</span>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5 text-foreground">
                  <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{contactForm.address.trim() || 'ঠিকানা যুক্ত করা হয়নি'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-foreground tabular-nums">
                  <Phone className="w-4 h-4 text-primary shrink-0" />
                  <span>{contactForm.phone.trim() || 'ফোন নম্বর যুক্ত করা হয়নি'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-foreground break-all">
                  <Mail className="w-4 h-4 text-primary shrink-0" />
                  <span>{contactForm.email.trim() || 'ইমেইল যুক্ত করা হয়নি'}</span>
                </div>
              </div>
              {safeWebsiteUrl(contactForm.mapUrl) ? (
                <a
                  href={safeWebsiteUrl(contactForm.mapUrl)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline pt-2 border-t border-border/70 w-full"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{'Google Maps লিংক পরীক্ষা করুন'}</span>
                </a>
              ) : (
                <p className="text-xs text-muted-foreground pt-2 border-t border-border/70">
                  {'বৈধ http/https Google Maps লিংক দিলে পাবলিক সাইটে ম্যাপ বাটন সক্রিয় হবে।'}
                </p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Banner Add/Edit Modal */}
      <Modal
        open={bannerModalOpen}
        onClose={() => setBannerModalOpen(false)}
        title={bannerForm.id ? 'হিরো ব্যানার সম্পাদনা' : 'নতুন হিরো ব্যানার'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveBanner} className="space-y-4">
          <FormField label={'ব্যানারের শিরোনাম'} required>
            <Input placeholder="ব্যানারের শিরোনাম লিখুন" value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} />
          </FormField>
          <FormField label={'উপ-শিরোনাম / বিবরণ'}>
            <Textarea placeholder="উপ-শিরোনাম / বিবরণ লিখুন..." rows={2} value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} />
          </FormField>
          <FormField label="বাটনের নাম">
            <Input maxLength={120} value={bannerForm.ctaLabel} onChange={(e) => setBannerForm({ ...bannerForm, ctaLabel: e.target.value })} />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label={'বাটনের গন্তব্য লিংক'}>
              <Input value={bannerForm.link} onChange={(e) => setBannerForm({ ...bannerForm, link: e.target.value })} />
            </FormField>
            <FormField label={'ক্যাম্পাস ছবি (প্রিসেট)'}>
              <Select
                value={BANNER_PRESET_IMAGES.some((p) => p.value === bannerForm.image) ? bannerForm.image : 'campus-heritage'}
                onChange={(e) => setBannerForm({ ...bannerForm, image: e.target.value })}
              >
                {BANNER_PRESET_IMAGES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.labelBn}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          <FormField label={'অথবা নিজস্ব ব্যানার ছবি আপলোড করুন (R2 স্টোরেজ)'}>
            <div className="space-y-2">
              <input
                type="file"
                accept="image/*"
                disabled={uploadingMedia}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const uploaded = await uploadCmsMedia({ file, folder: 'banners' }).unwrap();
                    setBannerForm((prev) => ({ ...prev, image: uploaded.url }));
                    toast.success('ব্যানারের ছবি R2-তে আপলোড হয়েছে।');
                  } catch (error) {
                    toast.error((error as { message?: string }).message ?? 'ছবি আপলোড ব্যর্থ হয়েছে।');
                  }
                }}
                className="block w-full text-sm text-muted-foreground file:mr-3 file:py-2 file:px-3 file:rounded-[var(--radius)] file:border file:border-border file:bg-surface-muted file:text-foreground cursor-pointer disabled:opacity-50"
              />
              {uploadingMedia && (
                <p className="text-xs text-primary font-medium">{'ছবি আপলোড হচ্ছে...'}</p>
              )}
              {bannerForm.image && (bannerForm.image.startsWith('/') || bannerForm.image.startsWith('http')) && (
                <div className="flex items-center gap-3 rounded-lg border border-border p-2 bg-surface-muted/40">
                  <img
                    src={resolveMediaUrl(bannerForm.image)}
                    alt="Banner preview"
                    className="h-12 w-20 object-cover rounded border border-border shrink-0"
                  />
                  <span className="text-xs font-mono text-muted-foreground truncate">{bannerForm.image}</span>
                </div>
              )}
            </div>
          </FormField>
          <div className="flex items-center justify-between pt-2">
            <Switch
              checked={bannerForm.isActive}
              onChange={(v) => setBannerForm({ ...bannerForm, isActive: v })}
              label={'হোমপেজে সক্রিয় রাখুন'}
            />
            <Button type="submit" variant="primary" disabled={savingItem || uploadingMedia}>
              <Save className="w-4 h-4" />
              {'সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick Link Modal */}
      <Modal
        open={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
        title={linkForm.id ? 'দ্রুত লিংক সম্পাদনা' : 'নতুন দ্রুত লিংক'}
      >
        <form onSubmit={handleSaveLink} className="space-y-4">
          <FormField label={'লিংকের শিরোনাম'} required>
            <Input placeholder="সঠিক লিংক (URL) লিখুন" value={linkForm.title} onChange={(e) => setLinkForm({ ...linkForm, title: e.target.value })} />
          </FormField>
          <FormField label={'লিংক পাথ / URL'} required>
            <Input value={linkForm.url} onChange={(e) => setLinkForm({ ...linkForm, url: e.target.value })} placeholder="/academics/syllabus" />
          </FormField>
          <FormField label="আইকন">
            <Select value={linkForm.icon} onChange={(e) => setLinkForm({ ...linkForm, icon: e.target.value })}>
              <option value="">আইকন ছাড়া</option>
              {['clipboard-check', 'award', 'calendar', 'book', 'globe', 'external-link', 'download'].map((icon) => (
                <option key={icon} value={icon}>{icon}</option>
              ))}
            </Select>
          </FormField>
          <div className="flex items-center justify-end pt-2">
            <Button type="submit" variant="primary" disabled={savingItem}>
              <Save className="w-4 h-4" />
              {'সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ============================================================================
 * 2. WEBSITE CMS — ABOUT & LEADERSHIP (`/admin/website/about`)
 * Tabs: history | mission | leadership | committee | facilities
 * ============================================================================ */

