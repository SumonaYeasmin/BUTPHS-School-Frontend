'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/src/store/hooks';
import { toggleTheme } from '@/src/store/slices/uiSlice';
import { useGetPublicNoticesQuery } from '@/src/features/notices/api/notices.api';
import {
  useGetPublicWebsiteLayoutQuery,
  useGetPublicWebsiteTeachersQuery,
} from '@/src/store/api';
import { NoticeStatus } from '@/src/types/enums';
import { PublicHeader } from './public/PublicHeader';
import { PublicFooter } from './public/PublicFooter';
import { NoticeTickerBar } from './public/NoticeTickerBar';
import { PublicQuickSearchModal } from './public/PublicQuickSearchModal';
import { QUICK_SEARCH_SHORTCUTS } from './public/public-nav.data';

export { NoticeTickerBar };

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const theme = useAppSelector((s) => s.ui.theme);
  const dispatch = useAppDispatch();
  const pathname = usePathname() || '/';
  const router = useRouter();
  const isHome = pathname === '/';

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const { data: layout, isError: layoutError, refetch: refetchLayout } = useGetPublicWebsiteLayoutQuery();
  const { data: teacherData } = useGetPublicWebsiteTeachersQuery(undefined, { skip: !searchOpen });
  const { data: noticePage, isError: noticesError, refetch: refetchNotices } = useGetPublicNoticesQuery({ limit: 20 });
  const publicNotices = noticePage?.items;

  // Close quick search on navigation
  useEffect(() => {
    setSearchOpen(false);
  }, [pathname]);

  // Global keyboard shortcuts: Ctrl/Cmd+K for Quick Search, Escape to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
    setSearchQuery('');
  }, [searchOpen]);

  const tickerNotices = useMemo(
    () =>
      (publicNotices ?? [])
        .filter((n) => n.status === NoticeStatus.PUBLISHED)
        .slice(0, 6),
    [publicNotices]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        shortcuts: QUICK_SEARCH_SHORTCUTS,
        notices: tickerNotices.slice(0, 3),
        staff: [] as { id: string; name: string; designation: string }[],
        academics: [] as { id: string; label: string; meta: string; to: string }[],
      };
    }

    const shortcuts = QUICK_SEARCH_SHORTCUTS.filter(
      (item) =>
        item.labelBn.toLowerCase().includes(q) ||
        item.labelEn.toLowerCase().includes(q) ||
        item.descBn.toLowerCase().includes(q) ||
        item.descEn.toLowerCase().includes(q)
    );

    const notices = (publicNotices ?? [])
      .filter(
        (n) =>
          n.status === NoticeStatus.PUBLISHED &&
          (n.title.toLowerCase().includes(q) || n.memoNo?.toLowerCase().includes(q))
      )
      .slice(0, 4);

    const staff = (teacherData?.teachers ?? [])
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.nameBn?.toLowerCase().includes(q) ?? false) ||
          s.designation.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((s) => ({
        id: s.id,
        name: s.nameBn || s.name,
        designation: s.designation,
      }));

    return {
      shortcuts,
      notices,
      staff,
      academics: [] as { id: string; label: string; meta: string; to: string }[],
    };
  }, [searchQuery, publicNotices, teacherData?.teachers, tickerNotices]);

  const hasAnySearchResult =
    searchResults.shortcuts.length > 0 ||
    searchResults.notices.length > 0 ||
    searchResults.staff.length > 0 ||
    searchResults.academics.length > 0;

  const navigateFromSearch = (to: string) => {
    setSearchOpen(false);
    router.push(to);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-white focus:rounded"
      >
        মূল বিষয়বস্তুতে যান
      </a>

      <PublicHeader
        onOpenSearch={() => setSearchOpen(true)}
        theme={theme}
        onToggleTheme={() => dispatch(toggleTheme())}
      />

      {!isHome && <NoticeTickerBar notices={tickerNotices} />}

      <PublicQuickSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchResults={searchResults}
        hasAnySearchResult={hasAnySearchResult}
        onNavigate={navigateFromSearch}
        searchInputRef={searchInputRef}
      />

      <main id="main-content" className="flex-1">
        {(layoutError || noticesError) && (
          <div
            role="alert"
            className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-300 dark:border-amber-800 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-center gap-3"
          >
            <span>{'সার্ভার থেকে কিছু সাধারণ তথ্য লোড করতে সমস্যা হয়েছে।'}</span>
            <button
              type="button"
              onClick={() => {
                if (layoutError) void refetchLayout();
                if (noticesError) void refetchNotices();
              }}
              className="underline font-semibold hover:opacity-80 cursor-pointer"
            >
              {'পুনরায় চেষ্টা করুন'}
            </button>
          </div>
        )}
        {children}
      </main>

      <PublicFooter />
    </div>
  );
}
