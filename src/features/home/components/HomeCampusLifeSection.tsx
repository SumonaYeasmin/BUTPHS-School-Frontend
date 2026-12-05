'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import type { Gallery, GalleryMedia } from '@/src/types/entities';
import { getCampusPhoto, InstitutionalArtwork } from '@/src/components/shared/Feedback';
import { cn } from '@/src/lib/utils/cn';
import { Reveal, SectionHeading, sectionActionClass } from '@/src/components/home/landing/LandingUI';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface HomeCampusLifeSectionProps {
  galleries: Gallery[];
  galleryMedia: GalleryMedia[];
}

export function HomeCampusLifeSection({
  galleries,
  galleryMedia,
}: HomeCampusLifeSectionProps) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx]);

  const galleryShowcase = useMemo(() => {
    const publishedGalleries = (galleries ?? []).filter((g) => g.isPublished);
    if (publishedGalleries.length === 0) return [];

    const combined: Array<{
      id: string;
      title: string;
      category: string;
      variant: string;
      to: string;
    }> = [];
    const usedMediaIds = new Set<string>();

    for (const gal of publishedGalleries) {
      const albumImages = [
        ...(galleryMedia ?? []).filter((m) => m.galleryId === gal.id && m.mediaType === 'IMAGE'),
      ].sort((a, b) => a.sortOrder - b.sortOrder);
      const cover = albumImages[0];
      if (!cover) continue;
      usedMediaIds.add(cover.id);
      combined.push({
        id: gal.id,
        title: gal.title,
        category: gal.category ?? 'ক্যাম্পাস',
        variant: cover.mediaUrl,
        to: `/gallery/${gal.id}`,
      });
    }

    if (combined.length < 5) {
      for (const gal of publishedGalleries) {
        const extraAlbumImages = [
          ...(galleryMedia ?? []).filter(
            (m) => m.galleryId === gal.id && m.mediaType === 'IMAGE' && !usedMediaIds.has(m.id)
          ),
        ].sort((a, b) => a.sortOrder - b.sortOrder);
        for (const media of extraAlbumImages) {
          if (combined.length >= 5) break;
          usedMediaIds.add(media.id);
          combined.push({
            id: media.id,
            title: media.caption || gal.title,
            category: gal.category ?? 'ক্যাম্পাস',
            variant: media.mediaUrl,
            to: `/gallery/${gal.id}`,
          });
        }
      }
    }

    const extraVisuals = [
      {
        id: 'vis-classroom',
        title: 'মাল্টিমিডিয়া স্মার্ট শ্রেণিকক্ষ',
        category: 'ডিজিটাল শিক্ষা',
        variant: 'digital-classroom',
        to: '/about/facilities',
      },
      {
        id: 'vis-lab',
        title: 'বিজ্ঞান ও আইসিটি গবেষণাগার',
        category: 'গবেষণাগার',
        variant: 'science-lab',
        to: '/about/facilities',
      },
      {
        id: 'vis-library',
        title: 'বিদ্যালয় পাঠাগার',
        category: 'পাঠাগার',
        variant: 'library-room',
        to: '/about/facilities',
      },
      {
        id: 'vis-sports',
        title: 'বার্ষিক ক্রীড়া ও খেলার মাঠ',
        category: 'সহশিক্ষা',
        variant: 'sports-day',
        to: '/gallery',
      },
    ];

    const usedVariants = new Set(combined.map((i) => i.variant));
    for (const item of extraVisuals) {
      if (!usedVariants.has(item.variant) && combined.length < 5) {
        combined.push(item);
        usedVariants.add(item.variant);
      }
    }
    return combined;
  }, [galleries, galleryMedia]);

  if (galleryShowcase.length === 0) {
    return null;
  }

  return (
    <>
      <Reveal as="section" ariaLabelledby="home-campus-title" className="space-y-8">
        <SectionHeading
          id="home-campus-title"
          eyebrow={'ক্যাম্পাস জীবন'}
          title={'ক্যাম্পাস অবকাঠামো ও ফটো গ্যালারি'}
          description={'ঐতিহ্যবাহী ভবন, স্মার্ট শ্রেণিকক্ষ, বিজ্ঞান গবেষণাগার, পাঠাগার ও খেলার মাঠ।'}
          action={
            <>
              <Link href="/about/facilities" className={sectionActionClass}>
                {'সব সুবিধা'}
              </Link>
              <Link href="/gallery" className={sectionActionClass}>
                <span>{'সম্পূর্ণ গ্যালারি'}</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-12 md:gap-5">
          {galleryShowcase.slice(0, 5).map((item, idx, arr) => {
            const spanClass =
              idx === 0
                ? 'sm:col-span-2 md:col-span-7 h-72 sm:h-80 lg:h-[22rem]'
                : idx === 1
                  ? 'sm:col-span-2 md:col-span-5 h-72 sm:h-80 lg:h-[22rem]'
                  : idx === arr.length - 1 && arr.length % 2 === 1
                    ? 'sm:col-span-2 md:col-span-4 h-60'
                    : 'md:col-span-4 h-60';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                aria-label={`${item.title} — বড় করে দেখুন`}
                className={cn(
                  'group relative overflow-hidden rounded-3xl text-left cursor-pointer shadow-[0_18px_40px_-24px_rgba(16,42,120,0.55)] ring-1 ring-primary/10 transition-shadow hover:shadow-[0_26px_50px_-24px_rgba(16,42,120,0.7)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  spanClass
                )}
              >
                <InstitutionalArtwork variant={item.variant} className="absolute inset-0 h-full w-full rounded-none" />
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081642]/80 via-[#081642]/10 to-transparent" aria-hidden="true" />
                <span className="lp-glass-dark absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-white">
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-white/75">{item.category}</span>
                    <span className="mt-0.5 block truncate text-base font-semibold leading-snug">{item.title}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 transition-colors group-hover:bg-school-green"
                  >
                    <Maximize2 className="size-3.5" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxIdx !== null && galleryShowcase[lightboxIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-[#050C24]/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            onClick={() => setLightboxIdx(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="relative max-w-4xl w-full bg-[#0B1838] border border-white/15 rounded-3xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="বন্ধ করুন"
                onClick={() => setLightboxIdx(null)}
                className="absolute top-3 right-3 z-20 h-10 w-10 rounded-full bg-black/45 backdrop-blur-md ring-1 ring-white/20 hover:bg-black/70 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="aspect-[16/10] w-full bg-black relative">
                <img
                  src={getCampusPhoto(galleryShowcase[lightboxIdx].variant).src}
                  alt={galleryShowcase[lightboxIdx].title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-4 sm:p-5 flex items-center justify-between gap-4 text-white">
                <div>
                  <p className="text-sm text-white/70">{galleryShowcase[lightboxIdx].category}</p>
                  <h3 className="text-lg font-bold mt-0.5">
                    {galleryShowcase[lightboxIdx].title}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="পূর্ববর্তী ছবি"
                    onClick={() =>
                      setLightboxIdx(
                        (prev) =>
                          ((prev ?? 0) - 1 + galleryShowcase.length) % galleryShowcase.length
                      )
                    }
                    className="h-10 w-10 rounded-full bg-white/10 ring-1 ring-white/20 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="পরবর্তী ছবি"
                    onClick={() =>
                      setLightboxIdx((prev) => ((prev ?? 0) + 1) % galleryShowcase.length)
                    }
                    className="h-10 w-10 rounded-full bg-white/10 ring-1 ring-white/20 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
