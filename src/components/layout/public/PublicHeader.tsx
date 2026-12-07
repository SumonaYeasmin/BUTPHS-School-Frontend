'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileSpreadsheet,
  FileText,
  Flag,
  FlaskConical,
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
  Mic,
  MonitorPlay,
  Music,
  Palette,
  Search,
  ShieldCheck,
  Target,
  Trees,
  Trophy,
  UserCheck,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { publicLayoutIdentity as identity } from '@/src/config/public-layout';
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
  digital: MonitorPlay,
  guidelines: ShieldCheck,
  sports: Trophy,
  cultural: Music,
  scout: Compass,
  girlsguide: HeartHandshake,
  tour: MapPin,
  sportsclub: Trophy,
  debate: Mic,
  culturalclub: Palette,
  science: FlaskConical,
  tree: Trees,
  nationalday: Flag,
  admission: ClipboardCheck,
  form: FileText,
  fees: Wallet,
  media: ImageIcon,
};

function resolveDashboardPath(role?: string | null): string {
  if (role === 'TEACHER') return '/teacher/dashboard';
  if (role === 'PARENT') return '/parent/dashboard';
  if (role === 'ACCOUNTANT') return '/accountant/dashboard';
  return '/admin';
}

interface PublicHeaderProps {
  onOpenSearch?: () => void;
}

export function PublicHeader({
  onOpenSearch,
}: PublicHeaderProps) {
  const pathname = usePathname() || '/';
  const auth = useAppSelector((s) => s.auth);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>('about');
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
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
    <header
      className={`site-header no-print sticky top-0 z-40 text-foreground border-b backdrop-blur-xl backdrop-saturate-150 transition-[background-color,box-shadow,border-color] duration-300 ${
        scrolled
          ? 'bg-surface/80 border-border/70 shadow-[0_10px_30px_-18px_rgba(16,42,120,0.45)]'
          : 'bg-surface/65 border-white/50 shadow-none'
      }`}
    >
      <div
        ref={navRef}
        className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-2 sm:gap-4 lg:gap-5"
      >
        {/* Zone 1: Institutional Crest & Name */}
        <Link
          href="/"
          className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 lg:flex-initial lg:shrink-0 focus-visible:outline-2 focus-visible:outline-ring rounded-lg"
        >
          <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white border-2 border-[#C4A449] p-px overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
            <img
              src="/logo-mark.png"
              alt=""
              className="w-full h-full object-cover rounded-full"
            />
          </span>
          <div className="min-w-0">
            <span className="block text-[15px] sm:text-lg lg:text-[15px] xl:text-lg font-extrabold text-[#0B1F5C] leading-tight line-clamp-2 lg:line-clamp-1 font-bn">
              {identity.nameBn}
            </span>
            <span className="hidden sm:block text-[13px] font-semibold text-slate-800 leading-tight mt-0.5 truncate tabular-nums">
              {[
                identity.eiin ? `EIIN: ${identity.eiin}` : null,
                `স্থাপিত ${identity.establishedBn}`,
              ].filter(Boolean).join(' · ')}
            </span>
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
                  className={`inline-flex items-center gap-1.5 px-2.5 xl:px-3.5 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bn ${
                    isActiveGroup || isOpen
                      ? 'bg-[#102A78]/10 text-[#102A78] font-semibold'
                      : 'text-foreground/85 hover:bg-primary/[0.06] hover:text-primary'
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
                    <div className="bg-surface/[0.97] rounded-3xl border border-white/60 ring-1 ring-primary/[0.06] shadow-[0_30px_60px_-24px_rgba(16,42,120,0.45)] overflow-hidden">
                      <div className="px-5 py-3.5 bg-gradient-to-r from-primary/[0.07] via-secondary/[0.05] to-transparent border-b border-border/70 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-primary font-bn">
                            {group.labelBn}
                          </p>
                          <p className="text-sm text-muted-foreground font-bn">{group.taglineBn}</p>
                        </div>
                        <span className="text-sm font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#C4A449]/20 text-[#7C5E10]">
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
                              className={`group/item flex items-start gap-3 p-2.5 rounded-2xl transition-colors ${
                                active
                                  ? 'bg-secondary/10 text-secondary'
                                  : 'hover:bg-surface-muted text-foreground'
                              }`}
                            >
                              <span
                                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                  active
                                    ? 'bg-[#102A78] text-white'
                                    : 'bg-[#102A78]/[0.08] text-[#102A78] group-hover/item:bg-school-green group-hover/item:text-white'
                                }`}
                              >
                                <Icon className="w-4 h-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <span
                                  className={`block text-sm font-semibold leading-snug font-bn ${
                                    active
                                      ? 'text-secondary'
                                      : 'text-primary group-hover/item:text-secondary'
                                  }`}
                                >
                                  {item.labelBn}
                                </span>
                                <span className="block text-sm text-muted-foreground leading-snug mt-0.5 font-bn line-clamp-1">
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

        {/* Zone 3: Quick Search, Primary Portal Action + Mobile Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="দ্রুত অনুসন্ধান করুন"
              title="দ্রুত অনুসন্ধান (Ctrl+K)"
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-border/70 bg-surface/60 hover:bg-secondary/10 hover:text-secondary text-foreground transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          )}


          {isAuthenticated ? (
            <Link
              href={dashboardPath}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-2 text-sm font-semibold text-white bg-[#102A78] hover:bg-school-green rounded-full transition-colors whitespace-nowrap shrink-0 font-bn shadow-[0_8px_20px_-10px_rgba(16,42,120,0.8)] h-9 sm:h-10"
            >
              <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">ড্যাশবোর্ড</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden lg:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#102A78] hover:bg-school-green rounded-full transition-colors whitespace-nowrap shrink-0 font-bn shadow-[0_8px_20px_-10px_rgba(16,42,120,0.8)] h-10"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>পোর্টাল লগইন</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'নেভিগেশন মেনু বন্ধ করুন' : 'নেভিগেশন মেনু খুলুন'}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 text-primary hover:bg-primary/[0.06] rounded-full transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-surface/[0.98] text-foreground border-t border-border/70 max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain shadow-[0_24px_40px_-20px_rgba(16,42,120,0.45)]">
          {(identity.address || identity.eiin) && (
            <div className="px-4 py-2.5 border-b border-border bg-surface-muted/70 text-sm text-muted-foreground font-bn flex flex-wrap items-center justify-between gap-2">
              <span>{identity.address}</span>
              {identity.eiin && (
                <span className="tabular-nums text-primary font-semibold">EIIN: {identity.eiin}</span>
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
                className="w-full flex items-center gap-2.5 px-3 py-2.5 mb-2 text-sm text-muted-foreground bg-surface-muted/70 border border-border rounded-full hover:text-foreground transition-colors cursor-pointer font-bn"
              >
                <Search className="w-4 h-4 shrink-0 text-secondary" />
                <span>নোটিশ, ফলাফল, শ্রেণি বা শিক্ষক খুঁজুন...</span>
              </button>
            )}

            <Link
              href="/"
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium font-bn ${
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
                    className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-semibold text-primary rounded-xl hover:bg-surface-muted font-bn"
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
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bn ${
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

            <div className="pt-3 font-bn">
              <Link
                href={isAuthenticated ? dashboardPath : '/login'}
                className="block text-center py-3 px-3 text-sm font-semibold text-white bg-[#102A78] hover:bg-school-green rounded-full transition-colors"
              >
                {isAuthenticated ? 'ড্যাশবোর্ড' : 'শিক্ষক ও অভিভাবক পোর্টাল লগইন'}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
