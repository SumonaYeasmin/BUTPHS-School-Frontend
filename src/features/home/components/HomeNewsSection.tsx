'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, Calendar, ChevronRight, Newspaper } from 'lucide-react';
import type { Achievement, Event, EventCategory, News } from '@/src/types/entities';
import { formatDateLong } from '@/src/lib/formatters';
import { getNewsPhoto } from '@/src/components/shared/Feedback';
import { formatBanglaCalendarTile } from '@/src/utils/butphs-notice-utils';
import { Reveal, SectionHeading, sectionActionClass } from '@/src/components/home/landing/LandingUI';

interface HomeNewsSectionProps {
  news: News[];
  events?: Event[];
  eventCategories?: EventCategory[];
  achievements?: Achievement[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
}

const sidePanelClass = 'lp-glass rounded-3xl p-5 sm:p-6 space-y-3';

export function HomeNewsSection({
  news,
  events = [],
  eventCategories = [],
  achievements = [],
  loading = false,
  error = false,
  onRetry,
}: HomeNewsSectionProps) {
  const categoryNameById = useMemo(
    () => new Map(eventCategories.map((cat) => [cat.id, cat.name])),
    [eventCategories],
  );

  const publishedNews = useMemo(
    () =>
      [...(news ?? [])]
        .filter((item) => item.isPublished)
        .sort(
          (a, b) =>
            new Date(b.publishedAt ?? b.createdAt).getTime() -
            new Date(a.publishedAt ?? a.createdAt).getTime(),
        )
        .slice(0, 3),
    [news],
  );

  const publishedAchievements = useMemo(
    () =>
      [...(achievements ?? [])]
        .filter((item) => item.isPublished)
        .sort(
          (a, b) =>
            new Date(b.achievedAt ?? b.createdAt).getTime() -
            new Date(a.achievedAt ?? a.createdAt).getTime(),
        )
        .slice(0, 3),
    [achievements],
  );

  const publishedEvents = useMemo(() => {
    const maxEvents = publishedAchievements.length > 0 ? 3 : 4;
    return [...(events ?? [])]
      .filter((item) => item.isPublished)
      .sort(
        (a, b) =>
          new Date(b.startDate || b.createdAt).getTime() -
          new Date(a.startDate || a.createdAt).getTime(),
      )
      .slice(0, maxEvents);
  }, [events, publishedAchievements.length]);

  const hasNews = publishedNews.length > 0;
  const hasEvents = publishedEvents.length > 0;
  const hasAchievements = publishedAchievements.length > 0;
  const hasSideColumn = hasEvents || hasAchievements;

  if (loading) {
    return (
      <section
        id="news-events"
        aria-label="সংবাদ ও সাম্প্রতিক অনুষ্ঠান লোড হচ্ছে"
        aria-busy="true"
        className="space-y-8"
      >
        <div className="space-y-3 animate-pulse">
          <div className="h-6 w-28 rounded-full bg-surface-muted" />
          <div className="h-8 w-72 max-w-full rounded-lg bg-surface-muted" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-pulse">
          <div className="space-y-5 lg:col-span-7">
            <div className="h-60 rounded-3xl bg-surface-muted" />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="h-56 rounded-3xl bg-surface-muted" />
              <div className="h-56 rounded-3xl bg-surface-muted" />
            </div>
          </div>
          <div className="h-[30rem] rounded-3xl bg-surface-muted lg:col-span-5" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section id="news-events" className="scroll-mt-24">
        <div
          role="alert"
          className="lp-glass rounded-3xl p-6 text-sm text-muted-foreground"
        >
          <p>{'সংবাদ ও অনুষ্ঠানের তথ্য লোড করা যায়নি।'}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex h-10 items-center rounded-full bg-primary px-4 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 cursor-pointer"
            >
              {'পুনরায় চেষ্টা করুন'}
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!hasNews && !hasSideColumn) {
    return null;
  }

  const sectionTitle = hasAchievements
    ? 'সংবাদ, অনুষ্ঠান ও অর্জন'
    : hasEvents && hasNews
      ? 'সাম্প্রতিক সংবাদ ও অনুষ্ঠান'
      : hasNews
        ? 'সাম্প্রতিক সংবাদ'
        : 'সাম্প্রতিক অনুষ্ঠান';

  const leadNews = publishedNews[0];
  const secondaryNews = publishedNews.slice(1, 3);

  return (
    <Reveal
      as="section"
      id="news-events"
      ariaLabelledby="news-events-title"
      className="scroll-mt-24 space-y-8"
    >
      <SectionHeading
        id="news-events-title"
        title={sectionTitle}
        action={
          <>
            {hasNews && (
              <Link href="/news" className={sectionActionClass}>
                <span>{'সব সংবাদ'}</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            )}
            {hasEvents && (
              <Link href="/events" className={sectionActionClass}>
                <span>{'সব অনুষ্ঠান'}</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            )}
            {hasAchievements && (
              <Link href="/achievements" className={sectionActionClass}>
                <span>{'সব অর্জন'}</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {hasNews && leadNews && (
          <div
            className={`${hasSideColumn ? 'lg:col-span-7' : 'lg:col-span-12'} min-w-0 space-y-5`}
          >
            {/* Lead Featured News Card */}
            <Link
              href={`/news/${leadNews.id}`}
              className="lp-glass group block overflow-hidden rounded-3xl transition-shadow hover:shadow-[0_24px_50px_-28px_rgba(16,42,120,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted sm:col-span-5 sm:aspect-auto sm:min-h-[240px]">
                  <img
                    src={getNewsPhoto(leadNews.image, leadNews.id)}
                    alt={leadNews.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#081642]/55 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur-md">
                    <Newspaper className="size-3.5" aria-hidden="true" />
                    {'সাম্প্রতিক সংবাদ'}
                  </span>
                </div>
                <div className="flex flex-col justify-between gap-4 p-5 sm:col-span-7 sm:p-6">
                  <div className="space-y-2.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-secondary tabular-nums">
                      <Calendar className="size-3.5" aria-hidden="true" />
                      {formatDateLong(leadNews.publishedAt ?? leadNews.createdAt, 'bn')}
                    </p>
                    <h3 className="text-lg font-bold leading-snug text-foreground transition-colors line-clamp-2 group-hover:text-primary sm:text-xl">
                      {leadNews.title}
                    </h3>
                    <p className="text-base leading-relaxed text-muted-foreground line-clamp-3">
                      {leadNews.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    <span>{'সম্পূর্ণ সংবাদ পড়ুন'}</span>
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>

            {/* Secondary Compact News Row */}
            {secondaryNews.length > 0 && (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {secondaryNews.map((item) => (
                  <Link
                    key={item.id}
                    href={`/news/${item.id}`}
                    className="lp-glass group flex flex-col justify-between overflow-hidden rounded-3xl transition-shadow hover:shadow-[0_24px_50px_-28px_rgba(16,42,120,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div>
                      <div className="relative aspect-[16/9] overflow-hidden bg-surface-muted">
                        <img
                          src={getNewsPhoto(item.image, item.id)}
                          alt={item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                      </div>
                      <div className="space-y-1.5 p-4 sm:p-5">
                        <p className="text-xs font-semibold text-secondary tabular-nums">
                          {formatDateLong(item.publishedAt ?? item.createdAt, 'bn')}
                        </p>
                        <h3 className="text-base font-bold leading-snug text-foreground transition-colors line-clamp-2 group-hover:text-primary">
                          {item.title}
                        </h3>
                        <p className="text-base leading-relaxed text-muted-foreground line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-border/60 px-4 py-3 text-sm font-semibold text-primary sm:px-5">
                      <span>{'বিস্তারিত পড়ুন'}</span>
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {hasSideColumn && (
          <div
            className={`${hasNews ? 'lg:col-span-5' : 'lg:col-span-12'} min-w-0 space-y-5`}
          >
            {hasEvents && (
              <div className={sidePanelClass}>
                <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-school-green to-school-green-light text-white shadow-sm" aria-hidden="true">
                      <Calendar className="size-4" />
                    </span>
                    <h3 className="text-base font-bold text-primary sm:text-lg">
                      {'সাম্প্রতিক অনুষ্ঠান'}
                    </h3>
                  </div>
                  <Link
                    href="/events"
                    className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-secondary hover:underline underline-offset-4"
                  >
                    <span>{'সব দেখুন'}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <ul className="space-y-1.5">
                  {publishedEvents.map((item) => {
                    const tile = formatBanglaCalendarTile(item.startDate);
                    const categoryLabel =
                      item.category?.name || categoryNameById.get(item.categoryId);

                    return (
                      <li key={item.id}>
                        <Link
                          href={`/events/${item.id}`}
                          className="group -mx-2 flex items-start gap-3 rounded-2xl p-2 transition-colors hover:bg-primary/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <div className="min-w-[60px] shrink-0 rounded-2xl bg-gradient-to-b from-primary to-[#1B3FA0] px-2 py-2 text-center text-white shadow-sm">
                            <span className="block text-lg font-bold leading-none tabular-nums">
                              {tile.dayBn}
                            </span>
                            <span className="mt-1 block truncate text-xs font-medium text-white/80">
                              {tile.monthBn}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            {categoryLabel && (
                              <span className="inline-block text-xs font-semibold text-secondary">
                                {categoryLabel}
                              </span>
                            )}
                            <h4 className="text-base font-bold leading-snug text-foreground transition-colors line-clamp-2 group-hover:text-primary">
                              {item.title}
                            </h4>
                            {item.description && (
                              <p className="text-base leading-relaxed text-muted-foreground line-clamp-2">
                                {item.description}
                              </p>
                            )}
                          </div>
                          <ChevronRight
                            className="mt-1 size-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-secondary"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {hasAchievements && (
              <div className={sidePanelClass}>
                <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#C4A449] to-[#E0C26A] text-[#3B2A00] shadow-sm" aria-hidden="true">
                      <Award className="size-4" />
                    </span>
                    <h3 className="text-base font-bold text-primary sm:text-lg">
                      {'প্রাতিষ্ঠানিক অর্জন'}
                    </h3>
                  </div>
                  <Link
                    href="/achievements"
                    className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-secondary hover:underline underline-offset-4"
                  >
                    <span>{'সব দেখুন'}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <ul className="space-y-1.5">
                  {publishedAchievements.map((item) => (
                    <li key={item.id}>
                      <Link
                        href="/achievements"
                        className="group -mx-2 flex items-start justify-between gap-3 rounded-2xl p-2 transition-colors hover:bg-primary/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <h4 className="text-base font-normal leading-snug text-foreground transition-colors line-clamp-2 group-hover:text-primary">
                            {item.title}
                          </h4>
                          {item.achievedAt ? (
                            <p className="text-xs font-semibold text-secondary tabular-nums">
                              {formatDateLong(item.achievedAt, 'bn')}
                            </p>
                          ) : item.description && (
                            <p className="text-base leading-relaxed text-muted-foreground line-clamp-2">
                              {item.description}
                            </p>
                          )}
                        </div>
                        <ChevronRight
                          className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-secondary"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </Reveal>
  );
}
