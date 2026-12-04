'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, Calendar, GraduationCap, Mail, Phone, UserCheck } from 'lucide-react';
import {
  useGetPublicWebsiteHomeQuery,
  useGetPublicWebsiteManpowerQuery,
  useGetPublicWebsiteTeachersQuery,
} from '@/src/features/content/api/content.api';
import {
  EmptyState,
  ErrorState,
  getStaffPortrait,
  LoadingSkeleton,
  PageHeader,
} from '@/src/components/shared/Feedback';
import { Button, Card } from '@/src/components/ui/primitives';
import { formatDateLong } from '@/src/lib/formatters';

interface AssistantHeadProfile {
  id: string;
  staffId?: string | null;
  name: string;
  designation: string;
  photo?: string | null;
  gender?: string | null;
  qualification?: string | null;
  department?: string | null;
  message?: string | null;
  startDate?: string | null;
  phone?: string | null;
  email?: string | null;
  profileHref?: string;
}

export function isAssistantHeadDesignation(designation?: string | null): boolean {
  if (!designation) return false;
  return /(?:সহকারী|সহঃ)\s*প্রধান|assistant\s*head/i.test(designation);
}

export function AboutAssistantHeadPage() {
  const {
    data: homeData,
    isLoading: homeLoading,
    isError: homeError,
    refetch: refetchHome,
  } = useGetPublicWebsiteHomeQuery();
  const {
    data: manpowerData,
    isLoading: manpowerLoading,
    isError: manpowerError,
    refetch: refetchManpower,
  } = useGetPublicWebsiteManpowerQuery();
  const {
    data: teachersData,
    isLoading: teachersLoading,
  } = useGetPublicWebsiteTeachersQuery();

  const profiles = useMemo<AssistantHeadProfile[]>(() => {
    const byKey = new Map<string, AssistantHeadProfile>();

    const upsert = (entry: AssistantHeadProfile) => {
      const normalizedName = entry.name.trim().toLowerCase();
      const matchKey =
        (entry.staffId && Array.from(byKey.keys()).find((k) => byKey.get(k)?.staffId === entry.staffId || k === entry.staffId)) ||
        Array.from(byKey.keys()).find((k) => byKey.get(k)?.name.trim().toLowerCase() === normalizedName) ||
        entry.id;

      const existing = byKey.get(matchKey);
      if (!existing) {
        byKey.set(matchKey, entry);
        return;
      }
      byKey.set(matchKey, {
        ...existing,
        staffId: existing.staffId || entry.staffId,
        photo: existing.photo || entry.photo,
        gender: existing.gender || entry.gender,
        qualification: existing.qualification || entry.qualification,
        department: existing.department || entry.department,
        message: existing.message || entry.message,
        startDate: existing.startDate || entry.startDate,
        phone: existing.phone || entry.phone,
        email: existing.email || entry.email,
        profileHref: existing.profileHref || entry.profileHref,
      });
    };

    const manpowerHeads: any[] = manpowerData?.assistantHeadmasters ?? [];
    for (const item of manpowerHeads) {
      upsert({
        id: item.id,
        staffId: item.id,
        name: item.nameBn || item.name || '—',
        designation: item.designation || 'সহকারী প্রধান শিক্ষক',
        photo: item.photo,
        gender: item.gender,
        qualification: item.qualification,
        department: item.department?.name,
        startDate: item.joiningDate,
        phone: item.phone,
        email: item.email,
        profileHref: item.id ? `/about/teachers/${item.id}` : undefined,
      });
    }

    const teacherHeads = (teachersData?.teachers ?? []).filter((t) =>
      isAssistantHeadDesignation(t.designation)
    );
    for (const t of teacherHeads) {
      upsert({
        id: t.id,
        staffId: t.id,
        name: t.nameBn || t.name,
        designation: t.designation,
        photo: t.photo,
        gender: t.gender,
        qualification: t.qualification,
        department: t.department?.name,
        startDate: t.joiningDate,
        phone: t.phone,
        email: t.email,
        profileHref: `/about/teachers/${t.id}`,
      });
    }

    const adminHeads = (homeData?.administrators ?? []).filter(
      (a) => a.isActive && isAssistantHeadDesignation(a.designation)
    );
    for (const adm of adminHeads) {
      upsert({
        id: adm.id,
        staffId: adm.staffId,
        name: adm.name,
        designation: adm.designation,
        photo: adm.photo,
        message: adm.message,
        startDate: adm.startDate,
        profileHref: adm.staffId ? `/about/teachers/${adm.staffId}` : undefined,
      });
    }

    return Array.from(byKey.values());
  }, [homeData, manpowerData, teachersData]);

  if (homeLoading && manpowerLoading && teachersLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (homeError && manpowerError) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
        <ErrorState
          onRetry={() => {
            void refetchHome();
            void refetchManpower();
          }}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/" className="text-muted-foreground font-normal hover:text-primary transition-colors">
          {'হোম'}
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <span className="text-foreground font-bold">{'সহকারী প্রধান শিক্ষক'}</span>
      </nav>

      <PageHeader
        title={'সহকারী প্রধান শিক্ষক'}
        description={'বিদ্যালয়ের একাডেমিক শৃঙ্খলা, পাঠদান তদারকি ও প্রাতিষ্ঠানিক প্রশাসনে নিয়োজিত সহকারী প্রধান শিক্ষকবৃন্দের পরিচিতি।'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/about/leadership">
              <Button variant="outline" size="sm">
                {'নেতৃত্বের বাণী'}
              </Button>
            </Link>
            <Link href="/about/teachers">
              <Button variant="outline" size="sm">
                {'শিক্ষকমণ্ডলী'}
              </Button>
            </Link>
          </div>
        }
      />

      {profiles.length === 0 ? (
        <EmptyState
          title={'সহকারী প্রধান শিক্ষকের তথ্য এখনো প্রকাশিত হয়নি'}
          description={'অ্যাডমিন প্যানেলের প্রশাসন বা শিক্ষক মডিউল থেকে সহকারী প্রধান শিক্ষকের তথ্য যুক্ত করলে এখানে প্রদর্শিত হবে।'}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {profiles.map((person) => {
            const portrait = getStaffPortrait(person.photo, person.gender, person.staffId || person.id);
            return (
              <Card key={person.id} className="overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
                <div className="sm:col-span-5 relative aspect-[4/4.2] sm:aspect-auto sm:min-h-[280px] overflow-hidden bg-surface-muted">
                  <img
                    src={portrait}
                    alt={person.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 via-black/15 to-transparent sm:hidden pointer-events-none" />
                </div>

                <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{'প্রশাসনিক নেতৃত্ব'}</span>
                    </div>

                    <div>
                      <h2 className="text-xl font-bold text-foreground leading-snug">{person.name}</h2>
                      <p className="text-sm font-medium text-primary mt-0.5">{person.designation}</p>
                    </div>

                    {person.message && (
                      <p className="text-sm text-foreground/85 leading-relaxed italic border-l-2 border-primary/40 pl-3">
                        “{person.message}”
                      </p>
                    )}

                    <div className="pt-2 space-y-1.5 text-sm text-muted-foreground">
                      {person.qualification && (
                        <p className="flex items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                          <span>{person.qualification}</span>
                        </p>
                      )}
                      {person.department && (
                        <p className="flex items-center gap-2">
                          <Award className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                          <span>{`বিভাগ: ${person.department}`}</span>
                        </p>
                      )}
                      {person.startDate && (
                        <p className="flex items-center gap-2 tabular-nums">
                          <Calendar className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                          <span>{`দায়িত্বকাল শুরু: ${formatDateLong(person.startDate, 'bn')}`}</span>
                        </p>
                      )}
                      {person.phone && (
                        <a href={`tel:${person.phone}`} className="flex items-center gap-2 hover:text-primary transition-colors tabular-nums">
                          <Phone className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                          <span>{person.phone}</span>
                        </a>
                      )}
                      {person.email && (
                        <a href={`mailto:${person.email}`} className="flex items-center gap-2 hover:text-primary transition-colors break-all">
                          <Mail className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                          <span>{person.email}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {person.profileHref && (
                    <div className="pt-3 border-t border-border/80">
                      <Link
                        href={person.profileHref}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                      >
                        <span>{'শিক্ষক প্রোফাইল দেখুন'}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
