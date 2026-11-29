'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronDown, ExternalLink, LogOut } from 'lucide-react';
import { SCHOOL_INFO } from '@/src/config/school';
import { studentChildActive, type NavGroup } from './portal-nav.data';
import { cn } from '@/src/lib/utils/cn';
import type { AuthUser } from '@/src/store/slices/authSlice';

interface PortalSidebarProps {
  portal: string;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  navGroups: NavGroup[];
  pathname: string;
  openMenus: Record<string, boolean>;
  onToggleMenu: (to: string) => void;
  user: AuthUser | null;
  onLogout: () => void;
}

export function PortalSidebar({
  portal,
  sidebarCollapsed,
  onToggleSidebar,
  navGroups,
  pathname,
  openMenus,
  onToggleMenu,
  onLogout,
}: PortalSidebarProps) {
  return (
    <aside
      className={cn(
        'dashboard-sidebar no-print hidden lg:flex lg:flex-col bg-white text-slate-800 border-r border-slate-200/90 shrink-0 sticky top-0 h-screen z-40 transition-all duration-200',
        sidebarCollapsed ? 'w-20' : 'w-64'
      )}
    >
      {/* Top Institutional Crest Header */}
      <div className="px-4 h-16 border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
        {!sidebarCollapsed && (
          <Link href="/" className="min-w-0 flex items-center gap-2.5">
            <img
              src={SCHOOL_INFO.assets.logo}
              alt="BUTPHS Crest"
              className="w-9 h-9 object-contain bg-slate-50 border border-slate-200/70 rounded-full p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1B2A6B] truncate">
                BUTPHS {portal.charAt(0).toUpperCase() + portal.slice(1)}
              </p>
              <p className="text-[11px] text-[#1F7A4D] font-medium truncate font-bn">
                EIIN: {SCHOOL_INFO.eiin} · {SCHOOL_INFO.shortName}
              </p>
            </div>
          </Link>
        )}
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200/70 text-[#1B2A6B] flex items-center justify-center cursor-pointer transition shrink-0"
        >
          <ChevronLeft className={cn('w-4 h-4 transition-transform', sidebarCollapsed && 'rotate-180')} />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="px-3 py-3 space-y-1 flex-1 overflow-y-auto">
        {navGroups.map((group, groupIdx) => (
          <div
            key={group.id}
            className={cn(
              groupIdx > 0 && sidebarCollapsed ? 'pt-2 border-t border-slate-200/70' : ''
            )}
          >
            {group.labelEn && !sidebarCollapsed && (
              <p className="px-3 pt-4 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 font-bn first:pt-1">
                {group.labelBn}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const selfActive = item.end
                  ? pathname === item.to
                  : pathname === item.to || pathname.startsWith(`${item.to}/`);
                const showChildren = Boolean(item.children?.length) && !sidebarCollapsed;

                if (!showChildren) {
                  return (
                    <Link
                      key={item.to}
                      href={item.to}
                      className={cn(
                        'flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-[13px] transition-colors',
                        selfActive
                          ? 'bg-emerald-50 text-[#1F7A4D] font-semibold border border-emerald-200/70'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#1B2A6B] font-medium border border-transparent',
                        sidebarCollapsed ? 'justify-center px-2' : ''
                      )}
                      title={sidebarCollapsed ? item.labelBn : undefined}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={cn('w-4 h-4 shrink-0', selfActive ? 'text-[#1F7A4D]' : 'text-slate-400')}
                          aria-hidden="true"
                        />
                        {!sidebarCollapsed && <span className="truncate font-bn">{item.labelBn}</span>}
                      </span>
                      {item.badge && !sidebarCollapsed && (
                        <span
                          className={cn(
                            'text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded',
                            selfActive ? 'bg-[#1F7A4D] text-white' : 'bg-amber-100 text-amber-800'
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                }

                const open = openMenus[item.to] ?? selfActive;
                return (
                  <div key={item.to}>
                    <button
                      type="button"
                      onClick={() => onToggleMenu(item.to)}
                      className={cn(
                        'flex w-full items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer',
                        selfActive
                          ? 'bg-emerald-50/70 text-[#1F7A4D] font-semibold'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#1B2A6B]'
                      )}
                    >
                      <Icon className={cn('w-4 h-4 shrink-0', selfActive ? 'text-[#1F7A4D]' : 'text-slate-400')} />
                      <span className="truncate flex-1 text-left font-bn">{item.labelBn}</span>
                      {item.badge && (
                        <span className="mr-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800 leading-none shrink-0">
                          {item.badge}
                        </span>
                      )}
                      <ChevronDown className={cn('w-3.5 h-3.5 shrink-0 transition-transform text-slate-400', open && 'rotate-180')} />
                    </button>
                    {open && (
                      <div className="mt-1 ml-3.5 pl-3 border-l-2 border-emerald-200 space-y-0.5">
                        {item.children!.map((child) => {
                          const childActive = studentChildActive(pathname, child.to);
                          return (
                            <Link
                              key={child.to}
                              href={child.to}
                              className={cn(
                                'block px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors font-bn',
                                childActive
                                  ? 'bg-emerald-50 text-[#1F7A4D] font-semibold'
                                  : 'text-slate-600 hover:text-[#1B2A6B] hover:bg-slate-100/70'
                              )}
                            >
                              {child.labelBn}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Actions */}
      <div className="p-3 border-t border-slate-200/80 bg-slate-50/70 space-y-1 shrink-0">
        {!sidebarCollapsed && (
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-[#1B2A6B] hover:bg-slate-200/60 rounded-lg transition-colors font-bn"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>পাবলিক ওয়েবসাইট দেখুন</span>
          </Link>
        )}
        <button
          type="button"
          onClick={onLogout}
          title="লগআউট"
          aria-label="লগআউট"
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer font-bn',
            sidebarCollapsed && 'justify-center'
          )}
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {!sidebarCollapsed && <span>লগআউট</span>}
        </button>
      </div>
    </aside>
  );
}
