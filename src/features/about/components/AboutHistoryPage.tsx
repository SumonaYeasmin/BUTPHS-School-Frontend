'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from '@/src/lib/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  Printer,
  Search,
  X,
} from 'lucide-react';
import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import { ErrorState,
  EmptyState,
  getCampusPhoto,
  getCommitteePortrait,
  getLeadershipPortrait,
  getStaffPortrait,
  InstitutionalArtwork,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { Button, Card, Input, Select } from '@/src/components/ui/primitives';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { formatDateLong, formatNumber } from '@/src/lib/formatters';
import { MediaType, StaffStatus, StaffType } from '@/src/types/enums';
import { triggerPrint } from '@/src/lib/utils/cn';

export function AboutHistoryPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteHomeQuery();
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const archivePhotos = useMemo(() => {
    const publishedGalleries = (db?.galleries ?? []).filter((gallery) => gallery.isPublished);
    return publishedGalleries.flatMap((gallery) =>
      (db?.galleryMedia ?? [])
        .filter(
          (media) =>
            media.galleryId === gallery.id &&
            media.mediaType === MediaType.IMAGE &&
            media.mediaUrl.trim().length > 0
        )
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((media) => ({
          id: media.id,
          photo: getCampusPhoto(media.mediaUrl),
          titleBn: media.caption?.trim() || gallery.title,
          categoryBn: gallery.category?.trim() || 'ক্যাম্পাস',
        }))
    );
  }, [db?.galleries, db?.galleryMedia]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % archivePhotos.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + archivePhotos.length) % archivePhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, archivePhotos.length]);

  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton rows={6} /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  const establishedYear = db.schoolProfile?.establishedYear ?? 1898;
  const milestones = [
    {
      phaseBn: `০১ · ${formatNumber(establishedYear, 'bn')}`,
      phaseEn: `01 · ${establishedYear}`,
      titleBn: 'প্রতিষ্ঠালগ্ন ও যাত্রা শুরু',
      titleEn: 'Foundation & Beginnings',
      descBn:
        'উপসী, নড়িয়া, শরীয়তপুরের শিক্ষানুরাগী ব্যক্তিবর্গের উদ্যোগে এলাকার শিক্ষার্থীদের মাধ্যমিক শিক্ষার সুযোগ বিস্তারে বিদ্যালয়টি প্রতিষ্ঠিত হয়।',
      descEn:
        'Established through local community initiative in Upashi, Noria, Shariatpur to widen access to secondary education.',
    },
    {
      phaseBn: '০২ · একাডেমিক সম্প্রসারণ',
      phaseEn: '02 · Academic Expansion',
      titleBn: 'পূর্ণাঙ্গ মাধ্যমিক ও তিন বিভাগ',
      titleEn: 'Full Secondary & Three Streams',
      descBn:
        '৬ষ্ঠ থেকে ১০ম শ্রেণি পর্যন্ত পাঠদান এবং ৯ম–১০ম শ্রেণিতে বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা বিভাগে বোর্ড অনুমোদিত পাঠ্যক্রম চালু হয়।',
      descEn:
        'Expanded across Classes 6–10 with structured Science, Humanities, and Business Studies streams for secondary board candidates.',
    },
    {
      phaseBn: '০৩ · ক্যাম্পাস ও সহশিক্ষা',
      phaseEn: '03 · Campus & Co-Curricular',
      titleBn: 'গবেষণাগার, গ্রন্থাগার ও ক্রীড়া',
      titleEn: 'Labs, Library & Athletics',
      descBn:
        'বিজ্ঞান গবেষণাগার, সমৃদ্ধ বিদ্যালয় গ্রন্থাগার, প্রশস্ত খেলার মাঠ এবং নিয়মিত বিতর্ক, বিজ্ঞান মেলা ও বার্ষিক ক্রীড়া ঐতিহ্য গড়ে ওঠে।',
      descEn:
        'Developed equipped science laboratories, a dedicated library, an open sports ground, and active debate and athletic traditions.',
    },
    {
      phaseBn: '০৪ · বর্তমান পর্যায়',
      phaseEn: '04 · Modern Digital Era',
      titleBn: 'ডিজিটাল শিক্ষা ও স্মার্ট ব্যবস্থাপনা',
      titleEn: 'Digital Learning & Smart Campus',
      descBn:
        'মাল্টিমিডিয়া স্মার্ট শ্রেণিকক্ষ, কম্পিউটার ল্যাব, ডিজিটাল হাজিরা (RFID) এবং অনলাইন ফলাফল ও ভর্তি সেবার মাধ্যমে আধুনিকায়ন অব্যাহত রয়েছে।',
      descEn:
        'Continues modernizing with multimedia classrooms, ICT computer labs, RFID attendance, online admission, and digital result access.',
    },
  ];

  const activeLightbox = lightboxIdx !== null ? archivePhotos[lightboxIdx] : null;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-12">
      {/* Top Breadcrumb & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-primary transition-colors">
            {'হোম'}
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/about" className="hover:text-primary transition-colors">
            {'বিদ্যালয় পরিচিতি'}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground font-medium">{'ইতিহাস ও ঐতিহ্য'}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/about/facilities">
            <Button variant="outline" size="sm">
              {'ক্যাম্পাস সুবিধা'}
            </Button>
          </Link>
          <Link href="/about/chairman-message">
            <Button variant="outline" size="sm">
              {'সভাপতির বাণী'}
            </Button>
          </Link>
          <Link href="/about/head-teacher-message">
            <Button variant="outline" size="sm">
              {'প্রধান শিক্ষকের বাণী'}
            </Button>
          </Link>
        </div>
      </div>

      {/* Chronological Institutional Journey */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-foreground tracking-tight">
              {'ধারাবাহিক অগ্রযাত্রার ধাপসমূহ'}
            </h2>
            <p className="text-base text-muted-foreground">
              {'১৮৯৮ সাল থেকে বর্তমান ডিজিটাল ক্যাম্পাস পর্যন্ত বিবর্তনের প্রধান অধ্যায়।'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {milestones.map((m, i) => (
            <Card key={i} className="p-6 flex flex-col justify-between space-y-3">
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-primary tabular-nums">
                  {m.phaseBn}
                </p>
                <h3 className="text-lg font-bold text-foreground leading-snug">
                  {m.titleBn}
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {m.descBn}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Curated Campus Visual Archive with Interactive Lightbox */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-foreground tracking-tight">
              {'ক্যাম্পাস চিত্রশালা'}
            </h2>
            <p className="text-base text-muted-foreground">
              {'মিডিয়া CMS-এ প্রকাশিত গ্যালারি অ্যালবামের ছবিগুলো এখানে দেখানো হচ্ছে। যেকোনো ছবিতে ক্লিক করে বড় করে দেখুন।'}
            </p>
          </div>
          <Link
            href="/gallery"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline whitespace-nowrap"
          >
            <span>{'সম্পূর্ণ ফটো গ্যালারি'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {archivePhotos.length === 0 ? (
          <EmptyState
            title={'এখনো কোনো প্রকাশিত ছবি নেই'}
            description={'মিডিয়া CMS-এর ছবি ও ভিডিও গ্যালারি থেকে ছবি প্রকাশ করলে এখানে দেখা যাবে।'}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {archivePhotos.map((entry, idx) => (
              <figure
                key={entry.id}
                className="group bg-surface border border-border rounded-2xl overflow-hidden hover:border-primary/45 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
                    <img
                      src={entry.photo.src}
                      alt={entry.titleBn}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <span className="h-10 w-10 rounded-full bg-black/55 text-white border border-white/25 inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Maximize2 className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                  <figcaption className="p-4 space-y-1">
                    <p className="text-sm font-medium text-primary tabular-nums">
                      {`চিত্র ০${formatNumber(idx + 1, 'bn')}`} ·{' '}
                      {entry.categoryBn}
                    </p>
                    <p className="text-base font-semibold text-foreground group-hover:text-primary transition-colors leading-snug">
                      {entry.titleBn}
                    </p>
                  </figcaption>
                </button>
              </figure>
            ))}
          </div>
        )}
      </section>

      {/* Accessible Full-Screen Photo Lightbox */}
      {activeLightbox && lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightbox.titleBn}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-[#0A140F] border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/15 text-white">
              <div className="min-w-0">
                <p className="text-sm text-white/70 tabular-nums">
                  {formatNumber(lightboxIdx + 1, 'bn')} / {formatNumber(archivePhotos.length, 'bn')} ·{' '}
                  {activeLightbox.categoryBn}
                </p>
                <p className="text-base font-semibold truncate">
                  {activeLightbox.titleBn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label={'বন্ধ করুন'}
                className="h-9 w-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-black flex items-center justify-center max-h-[75vh] overflow-hidden">
              <img
                src={activeLightbox.photo.src}
                alt={activeLightbox.titleBn}
                referrerPolicy="no-referrer"
                className="w-full max-h-[75vh] object-contain"
              />
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((lightboxIdx - 1 + archivePhotos.length) % archivePhotos.length)
                }
                aria-label={'পূর্ববর্তী ছবি'}
                className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/60 hover:bg-black/80 border border-white/25 text-white inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % archivePhotos.length)}
                aria-label={'পরবর্তী ছবি'}
                className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/60 hover:bg-black/80 border border-white/25 text-white inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

