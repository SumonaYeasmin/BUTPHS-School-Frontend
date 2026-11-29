'use client';

import React from 'react';
import Link from 'next/link';
import { X, LogOut, ChevronDown, ExternalLink } from 'lucide-react';
import { SCHOOL_INFO } from '@/src/config/school';
import { studentChildActive, type NavGroup } from './portal-nav.data';
import { cn } from '@/src/lib/utils/cn';

interface PortalMobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  navGroups: NavGroup[];
  pathname: string;
  openMenus: Record<string, boolean>;
  onToggleMenu: (to: string) => void;
  onLogout: () => void;
}

export function PortalMobileDrawer({
  isOpen,
  onClose,
  navGroups,
  pathname,
  openMenus,
  onToggleMenu,
  onLogout,
}: PortalMobileDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-xs" onClick={onClose}>
      <div
        className="w-72 max-w-[85vw] h-full bg-white text-slate-800 border-r border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={SCHOOL_INFO.assets.logo}
              alt="BUTPHS Crest"
              className="w-9 h-9 object-contain bg-slate-50 border border-slate-200/70 rounded-full p-0.5 shrink-0"
            />
            <span className="text-sm font-semibold text-[#1B2A6B] truncate font-bn">
              {SCHOOL_INFO.nameBn}
            </span>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-500 hover:text-[#1B2A6B] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {navGroups.map((group) => (
            <div key={group.id}>
              {group.labelEn && (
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
                  const showChildren = Boolean(item.children?.length);

                  if (!showChildren) {
                    return (
                      <Link
                        key={item.to}
                        href={item.to}
                        onClick={onClose}
                        className={cn(
                          'flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors',
                          selfActive
                            ? 'bg-emerald-50 text-[#1F7A4D] font-semibold border border-emerald-200/70'
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#1B2A6B]'
                        )}
                      >
                        <Icon className={cn('w-4 h-4 shrink-0', selfActive ? 'text-[#1F7A4D]' : 'text-slate-400')} />
                        <span className="truncate flex-1 font-bn">{item.labelBn}</span>
                        {item.badge && (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800 leading-none shrink-0">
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
                                onClick={onClose}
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

        <div className="p-3 border-t border-slate-200/80 bg-slate-50/70 space-y-1">
          <Link
            href="/"
            onClick={onClose}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-[#1B2A6B] hover:bg-slate-200/60 rounded-lg transition-colors font-bn"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            <span>পাবলিক ওয়েবসাইট দেখুন</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer font-bn"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>
    </div>
  );
}
