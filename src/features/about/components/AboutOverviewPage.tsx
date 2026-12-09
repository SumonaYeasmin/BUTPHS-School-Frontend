'use client';

import React, { useEffect } from 'react';
import { Flag, Target } from 'lucide-react';
import { useGetPublicWebsiteHomeQuery } from '@/src/store/api';
import { ErrorState, LoadingSkeleton } from '@/src/components/shared/Feedback';
import { Card } from '@/src/components/ui/primitives';

export function AboutOverviewPage() {
  const { data: db, isLoading, isError, refetch } = useGetPublicWebsiteHomeQuery();

  useEffect(() => {
    if (isLoading || typeof window === 'undefined') return;
    if (window.location.hash === '#mission-vision') {
      document.getElementById('mission-vision')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [isLoading]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }
  if (isError || !db) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const mission = db.schoolProfile?.mission?.trim();
  const vision = db.schoolProfile?.vision?.trim();

  return (
    <div className="relative isolate min-h-[60vh] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-24 top-8 h-64 w-64 rounded-full bg-primary/5 blur-3xl sm:h-80 sm:w-80" />
        <div className="absolute -right-24 bottom-0 h-64 w-64 rounded-full bg-amber-500/5 blur-3xl sm:h-80 sm:w-80" />
      </div>

      <div
        id="mission-vision"
        className="mx-auto max-w-6xl scroll-mt-24 px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
      >
        <header className="text-left">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {'লক্ষ্য ও উদ্দেশ্য'}
          </h1>
        </header>

        <section
          aria-label="লক্ষ্য ও উদ্দেশ্য"
          className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 sm:gap-6 lg:grid-cols-2"
        >
          <Card className="group relative h-full overflow-hidden border-primary/15 bg-gradient-to-br from-primary/5 via-surface to-surface p-6 shadow-sm transition-shadow hover:shadow-lg sm:p-8 lg:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-primary/5 transition-transform duration-500 group-hover:scale-125"
            />
            <div className="relative flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:h-14 sm:w-14">
                <Target className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                  {'আমাদের লক্ষ্য'}
                </h2>
              </div>
            </div>
            <p className="relative mt-6 border-l-2 border-primary/30 pl-4 text-base leading-8 text-muted-foreground whitespace-pre-line sm:pl-5 sm:text-lg">
              {mission || 'লক্ষ্য সম্পর্কে তথ্য এখনো যোগ করা হয়নি।'}
            </p>
          </Card>

          <Card className="group relative h-full overflow-hidden border-amber-500/20 bg-gradient-to-br from-amber-500/5 via-surface to-surface p-6 shadow-sm transition-shadow hover:shadow-lg sm:p-8 lg:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-amber-500/5 transition-transform duration-500 group-hover:scale-125"
            />
            <div className="relative flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700 sm:h-14 sm:w-14">
                <Flag className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground sm:text-2xl">
                  {'আমাদের উদ্দেশ্য'}
                </h2>
              </div>
            </div>
            <p className="relative mt-6 border-l-2 border-amber-500/35 pl-4 text-base leading-8 text-muted-foreground whitespace-pre-line sm:pl-5 sm:text-lg">
              {vision || 'উদ্দেশ্য সম্পর্কে তথ্য এখনো যোগ করা হয়নি।'}
            </p>
          </Card>
        </section>
      </div>
    </div>
  );
}
