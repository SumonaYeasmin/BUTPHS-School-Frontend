'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from '@/src/lib/navigation';
import {
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import {
  EmptyState,
  getLeadershipPortrait,
  ErrorState,
  LoadingSkeleton,
} from '@/src/components/shared/Feedback';
import { Button } from '@/src/components/ui/primitives';
import { formatDateLong } from '@/src/lib/formatters';

export function AboutLeadershipDetailPage({
  leaderType,
}: {
  leaderType?: 'CHAIRMAN' | 'PRINCIPAL';
} = {}) {
  const { id } = useParams();
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteHomeQuery();
  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto p-6">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (isError || !db) {
    return (
      <div className="max-w-[1440px] mx-auto p-6">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const published = db.leadershipMessages.filter((m) => m.isPublished);
  const msg = leaderType
    ? published.find((m) => m.type === leaderType)
    : published.find((m) => m.id === id);

  if (!msg) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-12 space-y-4">
        <Link
          href={leaderType ? '/' : '/about/leadership'}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{leaderType ? 'হোমপেজে ফিরে যান' : 'সকল বাণীতে ফিরে যান'}</span>
        </Link>
        <EmptyState
          title={
            leaderType === 'PRINCIPAL'
              ? 'প্রধান শিক্ষকের বাণী এখনো প্রকাশিত হয়নি'
              : leaderType === 'CHAIRMAN'
                ? 'সভাপতির বাণী এখনো প্রকাশিত হয়নি'
                : undefined
          }
        />
      </div>
    );
  }

  const portrait = getLeadershipPortrait(msg.photo, msg.type);
  const isPrincipal = msg.type === 'PRINCIPAL';
  const roleTitle = isPrincipal
    ? 'প্রধান শিক্ষকের বাণী'
    : 'সভাপতির বাণী';
  const paragraphs = msg.message
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-10 space-y-5 sm:space-y-8">
      {/* Top Breadcrumb & Print Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
            {'হোম'}
          </Link>
          {!leaderType && (
            <>
              <span aria-hidden="true" className="text-muted-foreground">/</span>
              <Link href="/about/leadership" className="text-muted-foreground font-normal hover:text-primary transition-colors">
                {'নেতৃত্বের বাণী'}
              </Link>
            </>
          )}
          <span aria-hidden="true" className="text-muted-foreground">/</span>
          <span className="text-foreground font-bold">{roleTitle}</span>
        </nav>

        {!leaderType && (
          <Link
            href="/about/leadership"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{'সব বাণী'}</span>
          </Link>
        )}
      </div>

      {/* Unified Leader Portrait + Database Message */}
      <article className="bg-surface border border-border rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Clear Portrait */}
          <div className="lg:col-span-4 relative pt-5 px-4 pb-0 flex justify-center lg:bg-surface-muted lg:p-0 lg:block lg:min-h-[420px]">
            <div className="w-36 h-44 sm:w-44 sm:h-52 shrink-0 rounded-xl overflow-hidden border border-border bg-surface-muted shadow-sm lg:absolute lg:inset-0 lg:w-full lg:h-full lg:rounded-none lg:border-0 lg:shadow-none">
              <img
                src={portrait}
                alt={msg.personName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>

          {/* Right Identity, Complete Database Message & Sign-Off */}
          <div className="lg:col-span-8 p-4 sm:p-9 lg:p-10 flex flex-col justify-between gap-4 sm:gap-6">
            <div className="space-y-2.5 sm:space-y-5">
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-0.5 sm:gap-2 text-xs sm:text-sm font-medium text-muted-foreground tabular-nums">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-0.5 sm:gap-x-2.5 sm:gap-y-1">
                  <span className="font-semibold text-primary">{roleTitle}</span>
                  {db.schoolProfile?.name && (
                    <>
                      <span aria-hidden="true" className="hidden sm:inline">·</span>
                      <span>{db.schoolProfile.name}</span>
                    </>
                  )}
                  {db.schoolProfile?.eiin && (
                    <>
                      <span aria-hidden="true" className="hidden sm:inline">·</span>
                      <span>EIIN: {db.schoolProfile.eiin}</span>
                    </>
                  )}
                </div>
                <span className="text-xs sm:text-sm text-muted-foreground">
                  {formatDateLong(msg.updatedAt, 'bn')}
                </span>
              </div>

              <div className="space-y-0.5 sm:space-y-1.5">
                <h1 className="text-xl sm:text-3xl font-bold text-foreground tracking-tight leading-snug sm:leading-tight text-balance">
                  {msg.personName}
                </h1>
                <p className="text-sm sm:text-base font-medium text-primary leading-snug">
                  {msg.designation}
                </p>
              </div>

              {/* Complete Database Message Paragraphs */}
              <div className="pt-3 sm:pt-5 border-t border-border space-y-2.5 sm:space-y-4 text-[15px] sm:text-base text-foreground/90 leading-[1.65] sm:leading-[1.85] max-w-[68ch]">
                {paragraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </div>

            {/* Dignified Institutional Sign-Off */}
            <div className="pt-4 sm:pt-6 border-t border-border flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
              <div className="space-y-0.5 sm:space-y-1">
                <p className="text-xs sm:text-sm text-muted-foreground">{'শুভেচ্ছান্তে,'}</p>
                <svg
                  viewBox="0 0 160 40"
                  className="w-24 h-6 sm:w-28 sm:h-7 text-secondary/80 my-0.5 sm:my-1"
                  aria-hidden="true"
                >
                  <path
                    d="M12 28 C25 10, 38 11, 44 24 C49 34, 60 15, 72 17 C82 19, 80 28, 92 23 C106 18, 120 13, 134 21 C141 24, 148 19, 152 17"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <p className="text-sm sm:text-base font-bold text-foreground leading-snug">{msg.personName}</p>
                <p className="text-xs sm:text-sm text-muted-foreground leading-snug">{msg.designation}</p>
                {db.schoolProfile?.name && (
                  <p className="text-xs sm:text-sm text-muted-foreground leading-snug">{db.schoolProfile.name}</p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 no-print">
                <Link href="/admission">
                  <Button variant="primary" size="sm">
                    {'ভর্তি তথ্য দেখুন'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button variant="outline" size="sm">
                    {'যোগাযোগ করুন'}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

