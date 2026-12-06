'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  Download,
  FileText,
  Phone,
  Search,
} from 'lucide-react';
import type { AdmissionContent } from '@/src/types/entities';
import { formatBdt, formatDateLong } from '@/src/lib/formatters';
import { getCampusPhoto } from '@/src/components/shared/Feedback';
import { RiverWaves } from '@/src/components/home/landing/LandingUI';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface HomeAdmissionBannerProps {
  admissionContent: AdmissionContent;
}

const primaryActionClass =
  'group inline-flex w-full items-center justify-center gap-2 rounded-full bg-school-green px-5 py-3 text-base font-semibold text-white shadow-[0_12px_30px_-10px_rgba(14,122,67,0.85)] ring-1 ring-white/20 transition-colors hover:bg-[#0B6B3A]';
const ghostActionClass =
  'inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 py-2.5 text-sm font-medium text-white ring-1 ring-white/20 transition-colors hover:bg-white/20 whitespace-nowrap';

export function HomeAdmissionBanner({ admissionContent }: HomeAdmissionBannerProps) {
  if (!admissionContent.isPublished || admissionContent.showOnHomepage === false) {
    return null;
  }

  const adm = admissionContent;
  const status = adm.admissionStatus ?? 'OPEN';
  const isOpen = status === 'OPEN';
  const isUpcoming = status === 'UPCOMING';
  const isClosed = status === 'CLOSED';

  const statusText = isOpen
    ? 'ভর্তি চলছে'
    : isUpcoming
      ? 'শীঘ্রই শুরু হচ্ছে'
      : 'ভর্তি কার্যক্রম বন্ধ';

  const keyDates = [
    adm.startDate ? { label: 'আবেদন শুরু', value: formatDateLong(adm.startDate, 'bn') } : null,
    adm.endDate ? { label: 'শেষ তারিখ', value: formatDateLong(adm.endDate, 'bn') } : null,
    adm.admissionTestDate ? { label: 'ভর্তি পরীক্ষা', value: formatDateLong(adm.admissionTestDate, 'bn') } : null,
    adm.applicationFee != null && adm.applicationFee > 0 ? { label: 'আবেদন ফি', value: formatBdt(adm.applicationFee, 'bn') } : null,
  ].filter((item): item is { label: string; value: string } => item !== null);

  return (
    <motion.section
      id="admission-campaign"
      aria-labelledby="admission-campaign-title"
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: EASE_OUT }}
      className="relative isolate overflow-hidden rounded-[2rem] text-white shadow-[0_30px_60px_-30px_rgba(16,42,120,0.8)]"
    >
      <img
        src={getCampusPhoto('digital-classroom').src}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#081642]/95 via-[#102A78]/88 to-[#081642]/75" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 -top-28 -z-10 size-96 rounded-full bg-[radial-gradient(circle,rgba(46,184,114,0.32),transparent_65%)]" aria-hidden="true" />
      <RiverWaves
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-12 sm:h-16"
        fills={['rgba(255,255,255,0.03)', 'rgba(46,184,114,0.12)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.07)']}
      />

      <div className="grid grid-cols-1 items-center gap-8 p-6 pb-14 sm:p-10 sm:pb-16 lg:grid-cols-12 lg:p-12 lg:pb-16">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ring-1 ${
              isOpen
                ? 'bg-school-green/30 text-white ring-school-green-light/50'
                : isUpcoming
                  ? 'bg-[#C4A449]/20 text-[#F0D580] ring-[#C4A449]/40'
                  : 'bg-white/10 text-white/90 ring-white/20'
            }`}>
              <span className={`size-2 rounded-full ${isOpen ? 'bg-school-green-light motion-safe:animate-pulse' : isUpcoming ? 'bg-[#F0D580]' : 'bg-white/60'}`} aria-hidden="true" />
              {statusText}
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white/85 ring-1 ring-white/15 tabular-nums">
              {`শিক্ষাবর্ষ ${adm.academicSession ?? '২০২৭'}`}
            </span>
            {adm.eligibleClasses && (
              <span className="hidden rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white/85 ring-1 ring-white/15 sm:inline-flex">
                {adm.eligibleClasses}
              </span>
            )}
          </div>

          <h2 id="admission-campaign-title" className="text-2xl font-bold leading-tight text-white text-balance sm:text-3xl lg:text-4xl">
            {adm.bannerTitle || adm.title}
          </h2>

          <p className="max-w-2xl text-base leading-relaxed text-white/85">
            {adm.bannerSubtitle ||
              'যোগ্য ও মেধাবী শিক্ষার্থীদের জন্য নতুন শিক্ষাবর্ষের ভর্তি কার্যক্রম পরিচালিত হচ্ছে।'}
          </p>

          {keyDates.length > 0 && (
            <dl className="grid grid-cols-2 gap-2 pt-1 sm:gap-3 xl:grid-cols-4">
              {keyDates.map((item) => (
                <div key={item.label} className="lp-glass-dark min-w-0 rounded-2xl px-3 py-3 sm:px-4">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-white/70">
                    <Calendar className="size-3.5 text-[#F0D580]" aria-hidden="true" />
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-white tabular-nums">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="lp-glass-dark space-y-4 rounded-3xl p-5 sm:p-6">
            <p className="text-sm leading-relaxed text-white/90">
              {isOpen
                ? 'অনলাইনে আবেদন সম্পন্ন করে আবেদন নম্বর ও ভর্তি পরীক্ষার প্রবেশপত্র সংরক্ষণ করুন।'
                : isUpcoming
                  ? 'আবেদন শুরুর পূর্বে ভর্তি নির্দেশিকা, প্রয়োজনীয় কাগজপত্র ও নমুনা ফরম দেখে নিন।'
                  : 'চলমান শিক্ষাবর্ষের অনলাইন আবেদন সম্পন্ন হয়েছে। পূর্বের আবেদনের অবস্থা নিচ থেকে যাচাই করুন।'}
            </p>

            <div className="flex flex-col gap-2.5">
              {isOpen ? (
                <Link href="/admission/apply" className={primaryActionClass}>
                  <span><span className="hidden sm:inline">অনলাইন </span>ভর্তি আবেদন করুন</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              ) : isUpcoming ? (
                <Link href="/admission/guidelines" className={primaryActionClass}>
                  <span>{'ভর্তি নির্দেশিকা দেখুন'}</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              ) : (
                <Link href="/admission/status" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white/15 px-5 py-3 text-base font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25">
                  <Search className="size-4" aria-hidden="true" />
                  <span>{'আবেদনের স্ট্যাটাস যাচাই করুন'}</span>
                </Link>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <Link href="/admission/download-form" className={ghostActionClass}>
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>{'ফরম ডাউনলোড'}</span>
                </Link>
                <Link href={isClosed ? '/admission/guidelines' : '/admission/status'} className={ghostActionClass}>
                  {isClosed ? <FileText className="size-3.5" aria-hidden="true" /> : <Search className="size-3.5" aria-hidden="true" />}
                  <span>
                    {isClosed
                      ? 'ভর্তি নির্দেশিকা'
                      : 'স্ট্যাটাস যাচাই'}
                  </span>
                </Link>
              </div>
            </div>

            {adm.helplinePhone && (
              <div className="flex items-center justify-between border-t border-white/15 pt-3 text-sm text-white/80 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="size-3.5 text-[#F0D580]" aria-hidden="true" />
                  {'ভর্তি সহায়তা ডেস্ক'}
                </span>
                <a
                  href={`tel:${adm.helplinePhone}`}
                  className="font-semibold text-white hover:underline underline-offset-4"
                >
                  {adm.helplinePhone}
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
