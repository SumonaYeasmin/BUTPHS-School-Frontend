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
  SchoolEmblem,
} from '@/src/components/shared/Feedback';
import { Button, Card, Input, Select } from '@/src/components/ui/primitives';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { formatDateLong, formatNumber } from '@/src/lib/formatters';
import { InstitutionContentType, StaffStatus, StaffType } from '@/src/types/enums';
import { triggerPrint } from '@/src/lib/utils/cn';
import { isAssistantHeadDesignation } from './AboutAssistantHeadPage';

export function AboutLeadershipPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteHomeQuery();
  if (isLoading) return <div className="max-w-[1440px] mx-auto p-6"><LoadingSkeleton /></div>;
  if (isError || !db) return <div className="max-w-[1440px] mx-auto p-6"><ErrorState onRetry={refetch} /></div>;

  const published = db.leadershipMessages.filter((m) => m.isPublished);
  const assistantHeads = (db.administrators ?? []).filter(
    (a) => a.isActive && isAssistantHeadDesignation(a.designation)
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <PageHeader
        title={'প্রধান শিক্ষক ও সভাপতির বাণী'}
        description={'বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয়ের প্রাতিষ্ঠানিক নেতৃত্ব, শিক্ষা দর্শন ও দিকনির্দেশনা।'}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {published.map((msg) => {
          const portrait = getLeadershipPortrait(msg.photo, msg.type);
          const roleKicker =
            msg.type === 'PRINCIPAL'
              ? 'প্রধান শিক্ষকের বাণী'
              : 'সভাপতির বাণী';
          return (
            <Card key={msg.id} className="overflow-hidden flex flex-col justify-between">
              <div>
                <Link
                  href={`/about/leadership/${msg.id}`}
                  className="block relative aspect-[4/3] w-full overflow-hidden bg-surface-muted group"
                >
                  <img
                    src={portrait}
                    alt={msg.personName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                  <span className="absolute bottom-3 left-5 text-sm font-semibold text-white">
                    {roleKicker}
                  </span>
                </Link>
                <div className="p-6 space-y-3">
                  <div>
                    <h2 className="text-xl font-bold text-foreground">
                      <Link href={`/about/leadership/${msg.id}`} className="hover:text-primary transition-colors">
                        {msg.personName}
                      </Link>
                    </h2>
                    <p className="text-sm text-primary font-medium">{msg.designation}</p>
                  </div>
                  <p className="text-base text-muted-foreground leading-relaxed line-clamp-4">
                    “{msg.message.split('\n')[0]}”
                  </p>
                </div>
              </div>
              <div className="px-6 pb-6 pt-3 border-t border-border/80 flex items-center justify-between">
                <Link
                  href={`/about/leadership/${msg.id}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  <span>{'সম্পূর্ণ বাণী পড়ুন'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <span className="text-sm text-muted-foreground">{db.schoolProfile?.schoolCode ?? 'BUTPHS'}</span>
              </div>
            </Card>
          );
        })}
      </div>

      {assistantHeads.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-border">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-foreground">{'সহকারী প্রধান শিক্ষক'}</h2>
            <Link
              href="/about/assistant-head"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <span>{'বিস্তারিত পরিচিতি দেখুন'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {assistantHeads.map((adm) => {
              const portrait = getStaffPortrait(adm.photo, undefined, adm.staffId || adm.id);
              return (
                <Card key={adm.id} className="p-5 flex items-start gap-4">
                  <div className="w-20 h-24 rounded-xl overflow-hidden bg-surface-muted border border-border shrink-0">
                    <img
                      src={portrait}
                      alt={adm.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <h3 className="text-lg font-bold text-foreground truncate">{adm.name}</h3>
                    <p className="text-sm font-medium text-primary">{adm.designation}</p>
                    {adm.message && (
                      <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                        “{adm.message}”
                      </p>
                    )}
                    <Link
                      href="/about/assistant-head"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline pt-1"
                    >
                      <span>{'সম্পূর্ণ প্রোফাইল'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

