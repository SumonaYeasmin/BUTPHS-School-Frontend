'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/src/store/hooks';
import { toggleTheme } from '@/src/store/slices/uiSlice';
import { useGetPublicNoticesQuery } from '@/src/features/notices/api/notices.api';
import { useGetBootstrapQuery } from '@/src/store/api';
import { NoticeStatus, StaffStatus } from '@/src/types/enums';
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

  const { data: db } = useGetBootstrapQuery();
  const { data: noticePage } = useGetPublicNoticesQuery({ limit: 20 });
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

    const staff = (db?.staff ?? [])
      .filter(
        (s) =>
          s.status === StaffStatus.ACTIVE &&
          (s.name.toLowerCase().includes(q) ||
            (s.nameBn?.toLowerCase().includes(q) ?? false) ||
            s.designation.toLowerCase().includes(q))
      )
      .slice(0, 4)
      .map((s) => ({
        id: s.id,
        name: s.nameBn || s.name,
        designation: s.designation,
      }));

    const matchedClasses = (db?.classes ?? [])
      .filter(
        (c) =>
          c.isActive &&
          (c.name.toLowerCase().includes(q) || (c.nameBn?.toLowerCase().includes(q) ?? false))
      )
      .slice(0, 3)
      .map((c) => ({
        id: `cls-${c.id}`,
        label: c.nameBn || c.name,
        meta: 'শ্রেণি',
        to: '/academics/classes',
      }));

    const matchedSubjects = (db?.subjects ?? [])
      .filter(
        (s) =>
          s.isActive &&
          (s.name.toLowerCase().includes(q) ||
            (s.nameBn?.toLowerCase().includes(q) ?? false) ||
            (s.officialCode?.toLowerCase().includes(q) ?? false))
      )
      .slice(0, 4)
      .map((s) => ({
        id: `sub-${s.id}`,
        label: s.nameBn || s.name,
        meta: s.officialCode ? `বিষয় কোড: ${s.officialCode}` : 'পাঠ্যবিষয়',
        to: '/academics/subjects',
      }));

    return {
      shortcuts,
      notices,
      staff,
      academics: [...matchedClasses, ...matchedSubjects],
    };
  }, [searchQuery, publicNotices, db?.staff, db?.classes, db?.subjects, tickerNotices]);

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
        {children}
      </main>

      <PublicFooter />
    </div>
  );
}
