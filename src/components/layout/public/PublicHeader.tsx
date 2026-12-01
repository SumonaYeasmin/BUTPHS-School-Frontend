'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Award,
  Bell,
  BookMarked,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  HeartHandshake,
  History,
  Image as ImageIcon,
  Landmark,
  Layers,
  LayoutDashboard,
  Library,
  LogIn,
  MapPin,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Music,
  Newspaper,
  Palette,
  ScrollText,
  Search,
  ShieldCheck,
  Sun,
  Target,
  Trophy,
  UserCheck,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { IMMUTABLE_BRANDING, SCHOOL_INFO } from '@/src/config/school';
import { useGetPublicWebsiteLayoutQuery } from '@/src/store/api';
import { PUBLIC_NAV_GROUPS, type NavIconKey } from '@/src/constants/butphs-navigation';
import { useAppSelector } from '@/src/store/hooks';

const NAV_ICON_MAP: Record<NavIconKey, LucideIcon> = {
  history: History,
  chairman: Landmark,
  headteacher: UserCheck,
  committee: Building2,
  teachers: GraduationCap,
  staff: Briefcase,
  students: Users,
  mission: Target,
  routine: Calendar,
  syllabus: BookOpen,
  curriculum: Layers,
  notices: Bell,
  calendar: Calendar,
  results: Award,
  library: Library,
  guidelines: ShieldCheck,
  sports: Trophy,
  cultural: Music,
  scout: Compass,
  girlsguide: HeartHandshake,
  tour: MapPin,
  sportsclub: Trophy,
  debate: Mic,
  culturalclub: Palette,
  magazine: BookMarked,
  wallmag: Newspaper,
  journal: ScrollText,
  admission: ClipboardCheck,
  form: FileText,
  fees: Wallet,
  media: ImageIcon,
  community: MessageSquare,
};

function resolveDashboardPath(role?: string | null): string {
  if (role === 'TEACHER') return '/teacher/dashboard';
  if (role === 'PARENT') return '/parent/dashboard';
  if (role === 'ACCOUNTANT') return '/accountant/dashboard';
  return '/admin';
}

interface PublicHeaderProps {
  onOpenSearch?: () => void;
  theme?: string;
  onToggleTheme?: () => void;
}

export function PublicHeader({
  onOpenSearch,
  theme = 'light',
  onToggleTheme,
}: PublicHeaderProps) {
  const pathname = usePathname() || '/';
  const auth = useAppSelector((s) => s.auth);
  const { data: layout, isError: layoutError } = useGetPublicWebsiteLayoutQuery();
  const profile = layout?.schoolProfile;
  const contactInfo = layout?.contactInfo;
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>('about');
  const [mounted, setMounted] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpenDropdown(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const handleGroupEnter = (groupId: string) => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenDropdown(groupId);
  };

  const handleGroupLeave = () => {
    closeTimerRef.current = window.setTimeout(() => {
      setOpenDropdown(null);
    }, 120);
  };

  const isAuthenticated = mounted && Boolean(auth.isAuthenticated && auth.user);
  const dashboardPath = resolveDashboardPath(auth.role);

  return (
    <header className="site-header no-print sticky top-0 z-40 bg-surface/95 dark:bg-[#0B142E]/95 backdrop-blur-md text-foreground border-b border-border shadow-xs">
      {/* Official BUTPHS Crest Accent Bar: Royal Navy -> Laurel Cerulean -> Heritage Gold */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#102A78] via-[#0074D9] to-[#C4A449]" />

      <div
        ref={navRef}
        className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-2 sm:gap-4 lg:gap-5"
      >
        {/* Zone 1: Institutional Crest & Name */}
        <Link
          href="/"
          className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 lg:flex-initial lg:shrink-0 focus-visible:outline-2 focus-visible:outline-secondary rounded-lg"
        >
          <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white border border-[#C4A449]/60 p-1 flex items-center justify-center shrink-0 shadow-xs">
            <img
              src={SCHOOL_INFO.assets.logo}
              alt="বিঝারী উপসী তারা প্রসন্ন উচ্চ বিদ্যালয় মনোগ্রাম"
              className="w-full h-full object-contain"
            />
          </span>
          <div className="min-w-0">
            <span className="block text-[13px] sm:text-[15px] font-bold text-primary leading-tight truncate font-bn">
              {profile?.name || IMMUTABLE_BRANDING.nameBn}
            </span>
            {!layoutError && (profile?.eiin || profile?.establishedYear || contactInfo?.address) && (
              <span className="hidden sm:block text-[11px] text-muted-foreground leading-tight truncate tabular-nums">
                {[
                  profile?.eiin ? `EIIN: ${profile.eiin}` : null,
                  profile?.establishedYear ? `স্থাপিত ${profile.establishedYear}` : null,
                  contactInfo?.address || profile?.address || null,
                ].filter(Boolean).join(' · ')}
              </span>
            )}
          </div>
        </Link>

        {/* Zone 2: Desktop Hover 2-Column Mega-Menu Navigation */}
        <nav aria-label="প্রধান নেভিগেশন" className="hidden lg:flex items-center gap-1">
          {PUBLIC_NAV_GROUPS.map((group, idx) => {
            const isActiveGroup = group.children?.some(
              (c) => pathname === c.href || (c.href !== '/' && pathname.startsWith(c.href + '/'))
            );
            const isOpen = openDropdown === group.id;
            const alignRight = idx >= 3;
            const alignCenter = idx === 2;

            return (
              <div
                key={group.id}
                className="relative"
                onMouseEnter={() => handleGroupEnter(group.id)}
                onMouseLeave={handleGroupLeave}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  onClick={() => setOpenDropdown(isOpen ? null : group.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bn ${
                    isActiveGroup || isOpen
                      ? 'bg-[#102A78]/10 dark:bg-[#38A3FF]/15 text-[#102A78] dark:text-[#38A3FF] font-semibold'
                      : 'text-foreground/85 hover:bg-surface-muted hover:text-primary'
                  }`}
                >
                  <span>{group.labelBn}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-secondary' : 'text-muted-foreground'
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && group.children && (
                  <div
                    role="menu"
                    aria-label={group.labelBn}
                    className={`absolute top-full pt-2.5 z-50 w-[560px] ${
                      alignRight
                        ? 'right-0'
                        : alignCenter
                          ? 'left-1/2 -translate-x-1/2'
                          : 'left-0'
                    }`}
                  >
                    <div className="bg-surface rounded-2xl border border-border shadow-2xl shadow-[#102A78]/15 overflow-hidden">
                      <div className="px-5 py-3 bg-surface-muted/80 border-b border-border flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-primary font-bn">
                            {group.labelBn}
                          </p>
                          <p className="text-[11px] text-muted-foreground font-bn">{group.taglineBn}</p>
                        </div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#C4A449]/20 text-[#7C5E10] dark:text-[#E2C15A]">
                          BUTPHS
                        </span>
                      </div>

                      <div className="p-3 grid grid-cols-2 gap-1.5">
                        {group.children.map((item) => {
                          const Icon = NAV_ICON_MAP[item.icon] || FileSpreadsheet;
                          const active = pathname === item.href;
                          return (
                            <Link
                              key={item.href}
                              role="menuitem"
                              href={item.href}
                              onClick={() => setOpenDropdown(null)}
                              className={`group/item flex items-start gap-3 p-2.5 rounded-xl transition-colors ${
                                active
                                  ? 'bg-[#0074D9]/10 text-[#0074D9] dark:text-[#38A3FF]'
                                  : 'hover:bg-surface-muted text-foreground'
                              }`}
                            >
                              <span
                                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                  active
                                    ? 'bg-[#102A78] text-white'
                                    : 'bg-[#102A78]/[0.08] dark:bg-white/10 text-[#102A78] dark:text-[#38A3FF] group-hover/item:bg-[#0074D9] group-hover/item:text-white'
                                }`}
                              >
                                <Icon className="w-4 h-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <span
                                  className={`block text-[13px] font-semibold leading-snug font-bn ${
                                    active
                                      ? 'text-secondary'
                                      : 'text-primary group-hover/item:text-secondary'
                                  }`}
                                >
                                  {item.labelBn}
                                </span>
                                <span className="block text-[11px] text-muted-foreground leading-snug mt-0.5 font-bn line-clamp-1">
                                  {item.description}
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Zone 3: Quick Search, Theme Switcher, Primary Portal Action + Mobile Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="দ্রুত অনুসন্ধান করুন"
              title="দ্রুত অনুসন্ধান (Ctrl+K)"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border bg-surface-muted/60 hover:bg-secondary/10 hover:text-secondary text-foreground transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="থিম পরিবর্তন করুন"
              title={theme === 'dark' ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border bg-surface-muted/60 hover:bg-secondary/10 hover:text-secondary text-foreground transition-colors cursor-pointer shrink-0"
            >
              {mounted && theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#E2C15A]" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}

          {isAuthenticated ? (
            <Link
              href={dashboardPath}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#102A78] hover:bg-[#0074D9] rounded-lg transition-colors whitespace-nowrap shrink-0 font-bn shadow-xs"
            >
              <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
              <span>ড্যাশবোর্ড</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#102A78] hover:bg-[#0074D9] rounded-lg transition-colors whitespace-nowrap shrink-0 font-bn shadow-xs"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span className="sm:hidden">লগইন</span>
              <span className="hidden sm:inline">পোর্টাল লগইন</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'নেভিগেশন মেনু বন্ধ করুন' : 'নেভিগেশন মেনু খুলুন'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 text-primary hover:bg-surface-muted rounded-lg transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-surface text-foreground border-t border-border max-h-[calc(100vh-4.5rem)] overflow-y-auto shadow-xl">
          {!layoutError && (contactInfo?.address || profile?.address || profile?.eiin) && (
            <div className="px-4 py-2.5 border-b border-border bg-surface-muted/70 text-xs text-muted-foreground font-bn flex flex-wrap items-center justify-between gap-2">
              <span>{contactInfo?.address || profile?.address || ''}</span>
              {profile?.eiin && (
                <span className="tabular-nums text-primary font-semibold">EIIN: {profile.eiin}</span>
              )}
            </div>
          )}
          <nav aria-label="মোবাইল নেভিগেশন" className="px-4 py-3 space-y-1">
            {onOpenSearch && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSearch();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 mb-2 text-sm text-muted-foreground bg-surface-muted/70 border border-border rounded-lg hover:text-foreground transition-colors cursor-pointer font-bn"
              >
                <Search className="w-4 h-4 shrink-0 text-secondary" />
                <span>নোটিশ, ফলাফল, শ্রেণি বা শিক্ষক খুঁজুন...</span>
              </button>
            )}

            <Link
              href="/"
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium font-bn ${
                pathname === '/' ? 'bg-secondary/10 text-secondary font-semibold' : 'text-primary'
              }`}
            >
              মূল পাতা (হোম)
            </Link>
            {PUBLIC_NAV_GROUPS.map((group) => {
              const expanded = mobileExpanded === group.id;
              return (
                <div key={group.id} className="border-b border-border/70 pb-1">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setMobileExpanded(expanded ? null : group.id)}
                    className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-semibold text-primary rounded-lg hover:bg-surface-muted font-bn"
                  >
                    <span>{group.labelBn}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-muted-foreground transition-transform ${
                        expanded ? 'rotate-180 text-secondary' : ''
                      }`}
                    />
                  </button>
                  {expanded && group.children && (
                    <div className="pl-2 pb-2 grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {group.children.map((item) => {
                        const Icon = NAV_ICON_MAP[item.icon] || FileSpreadsheet;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-bn ${
                              pathname === item.href
                                ? 'bg-secondary/10 text-secondary font-medium'
                                : 'text-foreground/85 hover:bg-surface-muted'
                            }`}
                          >
                            <Icon className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                            <span className="truncate">{item.labelBn}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="pt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 font-bn">
              <Link
                href="/sys-gate-113585"
                className="text-center py-2.5 px-2 text-xs font-medium text-primary bg-surface-muted border border-border rounded-lg"
              >
                অ্যাডমিন
              </Link>
              <Link
                href="/teacher-login"
                className="text-center py-2.5 px-2 text-xs font-medium text-primary bg-surface-muted border border-border rounded-lg"
              >
                শিক্ষক
              </Link>
              <Link
                href="/accountant-login"
                className="text-center py-2.5 px-2 text-xs font-medium text-primary bg-surface-muted border border-border rounded-lg"
              >
                হিসাবরক্ষক
              </Link>
              <Link
                href="/parent-login"
                className="text-center py-2.5 px-2 text-xs font-medium text-primary bg-surface-muted border border-border rounded-lg"
              >
                অভিভাবক
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
