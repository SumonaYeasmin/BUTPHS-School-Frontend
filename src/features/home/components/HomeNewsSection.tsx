'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, Award, Calendar, ChevronRight } from 'lucide-react';
import type { Achievement, Event, EventCategory, News } from '@/src/types/entities';
import { formatDateLong } from '@/src/lib/formatters';
import { getNewsPhoto } from '@/src/components/shared/Feedback';
import { formatBanglaCalendarTile } from '@/src/utils/butphs-notice-utils';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface HomeNewsSectionProps {
  news: News[];
  events?: Event[];
  eventCategories?: EventCategory[];
  achievements?: Achievement[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
}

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
        className="space-y-5"
      >
        <div className="h-8 w-64 rounded-lg bg-surface-muted animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
          <div className="lg:col-span-7 space-y-4">
            <div className="h-52 rounded-2xl bg-surface-muted" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="h-48 rounded-2xl bg-surface-muted" />
              <div className="h-48 rounded-2xl bg-surface-muted" />
            </div>
          </div>
          <div className="lg:col-span-5 h-96 rounded-2xl bg-surface-muted" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section id="news-events" className="scroll-mt-24">
        <div
          role="alert"
          className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted-foreground"
        >
          <p>{'সংবাদ ও অনুষ্ঠানের তথ্য লোড করা যায়নি।'}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 font-semibold text-primary underline cursor-pointer"
            >
              {'পুনরায় চেষ্টা করুন'}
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
    <motion.section
      id="news-events"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
      className="scroll-mt-24 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-3">
        <h2 className="text-2xl sm:text-3xl font-bold text-primary leading-snug">
          {sectionTitle}
        </h2>

        <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
          {hasNews && (
            <Link
              href="/news"
              className="inline-flex items-center gap-1 text-primary hover:text-secondary transition-colors whitespace-nowrap"
            >
              <span>{'সব সংবাদ'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          )}
          {hasEvents && (
            <Link
              href="/events"
              className="inline-flex items-center gap-1 text-secondary hover:underline whitespace-nowrap"
            >
              <span>{'সব অনুষ্ঠান'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          )}
          {hasAchievements && (
            <Link
              href="/achievements"
              className="inline-flex items-center gap-1 text-secondary hover:underline whitespace-nowrap"
            >
              <span>{'সব অর্জন'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {hasNews && leadNews && (
          <div
            className={`${hasSideColumn ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4 min-w-0`}
          >
            {/* Lead Featured News Card */}
            <Link
              href={`/news/${leadNews.id}`}
              className="group block bg-surface border border-border rounded-2xl overflow-hidden hover:border-primary/45 transition-all shadow-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-5 relative aspect-[16/10] sm:aspect-auto sm:min-h-[210px] overflow-hidden bg-surface-muted">
                  <img
                    src={getNewsPhoto(leadNews.image, leadNews.id)}
                    alt={leadNews.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="sm:col-span-7 p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <span className="px-2 py-0.5 rounded-full bg-[#102A78]/10 text-[#102A78] border border-[#102A78]/15">
                        {'সাম্প্রতিক সংবাদ'}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {formatDateLong(leadNews.publishedAt ?? leadNews.createdAt, 'bn')}
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
                      {leadNews.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                      {leadNews.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    <span>{'সম্পূর্ণ সংবাদ পড়ুন'}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            </Link>

            {/* Secondary Compact News Row */}
            {secondaryNews.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {secondaryNews.map((item) => (
                  <Link
                    key={item.id}
                    href={`/news/${item.id}`}
                    className="group bg-surface border border-border rounded-2xl overflow-hidden flex flex-col justify-between hover:border-primary/45 transition-all shadow-xs"
                  >
                    <div>
                      <div className="relative aspect-[16/9] overflow-hidden bg-surface-muted">
                        <img
                          src={getNewsPhoto(item.image, item.id)}
                          alt={item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-4 space-y-1.5">
                        <p className="text-xs font-semibold text-primary tabular-nums">
                          {formatDateLong(item.publishedAt ?? item.createdAt, 'bn')}
                        </p>
                        <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
                          {item.title}
                        </h3>
                        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 py-2.5 border-t border-border/60 flex items-center justify-between text-sm font-semibold text-primary">
                      <span>{'বিস্তারিত পড়ুন'}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {hasSideColumn && (
          <div
            className={`${hasNews ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-4 min-w-0`}
          >
            {hasEvents && (
              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                    <h3 className="text-base font-bold text-primary">
                      {'সাম্প্রতিক অনুষ্ঠান'}
                    </h3>
                  </div>
                  <Link
                    href="/events"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline whitespace-nowrap"
                  >
                    <span>{'সব দেখুন'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <ul className="divide-y divide-border">
                  {publishedEvents.map((item) => {
                    const tile = formatBanglaCalendarTile(item.startDate);
                    const categoryLabel =
                      item.category?.name || categoryNameById.get(item.categoryId);

                    return (
                      <li key={item.id} className="py-3 first:pt-1 last:pb-1">
                        <Link
                          href={`/events/${item.id}`}
                          className="group flex items-start gap-3"
                        >
                          <div className="min-w-[60px] px-2 py-1.5 shrink-0 text-center rounded-xl bg-surface-muted border border-border">
                            <span className="block text-base font-bold text-primary tabular-nums leading-none">
                              {tile.dayBn}
                            </span>
                            <span className="block text-xs font-medium text-secondary mt-1 truncate">
                              {tile.monthBn}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            {categoryLabel && (
                              <span className="inline-block text-xs font-semibold text-secondary">
                                {categoryLabel}
                              </span>
                            )}
                            <h4 className="text-sm sm:text-base font-semibold text-primary group-hover:text-secondary transition-colors leading-snug line-clamp-2">
                              {item.title}
                            </h4>
                            {item.description && (
                              <p className="text-xs text-muted-foreground line-clamp-1">
                                {item.description}
                              </p>
                            )}
                          </div>
                          <ChevronRight
                            className="w-4 h-4 shrink-0 mt-1 text-muted-foreground group-hover:text-secondary group-hover:translate-x-0.5 transition-all"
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
              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                    <h3 className="text-base font-bold text-primary">
                      {'প্রাতিষ্ঠানিক অর্জন'}
                    </h3>
                  </div>
                  <Link
                    href="/achievements"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline whitespace-nowrap"
                  >
                    <span>{'সব দেখুন'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <ul className="divide-y divide-border">
                  {publishedAchievements.map((item) => (
                    <li key={item.id} className="py-2.5 first:pt-1 last:pb-1">
                      <Link
                        href="/achievements"
                        className="group flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <h4 className="text-sm sm:text-base font-semibold text-primary group-hover:text-secondary transition-colors leading-snug line-clamp-2">
                            {item.title}
                          </h4>
                          {(item.achievedAt || item.description) && (
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {item.achievedAt
                                ? formatDateLong(item.achievedAt, 'bn')
                                : item.description}
                            </p>
                          )}
                        </div>
                        <ChevronRight
                          className="w-4 h-4 shrink-0 mt-0.5 text-muted-foreground group-hover:text-secondary group-hover:translate-x-0.5 transition-all"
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
    </motion.section>
  );
}
