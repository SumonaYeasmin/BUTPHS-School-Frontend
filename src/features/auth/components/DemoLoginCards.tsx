'use client';

import React from 'react';
import { GraduationCap, Loader2, ShieldCheck, Users } from 'lucide-react';
export interface DemoAccount {
  key: 'TEACHER' | 'PARENT';
  labelBn: string;
  labelEn: string;
  descBn: string;
  descEn: string;
  email: string;
  password: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    key: 'TEACHER',
    labelBn: 'শিক্ষক',
    labelEn: 'Teacher',
    descBn: 'শিক্ষক ড্যাশবোর্ড',
    descEn: 'Teacher Portal',
    email: process.env.NEXT_PUBLIC_DEMO_TEACHER_EMAIL || 'teacher@example.com',
    password: process.env.NEXT_PUBLIC_DEMO_TEACHER_PASSWORD || 'teacherpassword',
    icon: GraduationCap,
    accentClass: 'text-[#0074D9] bg-[#0074D9]/10 border-[#0074D9]/25',
  },
  {
    key: 'PARENT',
    labelBn: 'অভিভাবক',
    labelEn: 'Parent',
    descBn: 'অভিভাবক পোর্টাল',
    descEn: 'Parent Portal',
    email: process.env.NEXT_PUBLIC_DEMO_PARENT_EMAIL || 'parent@example.com',
    password: process.env.NEXT_PUBLIC_DEMO_PARENT_PASSWORD || 'parentpassword',
    icon: Users,
    accentClass: 'text-[#9E7C1E] dark:text-[#E2C15A] bg-[#C4A449]/15 border-[#C4A449]/35',
  },
];

interface DemoLoginCardsProps {
  onSelectAccount: (email: string, password: string, roleKey: DemoAccount['key']) => void;
  isLoading?: boolean;
  activeRole?: DemoAccount['key'] | null;
}

export function DemoLoginCards({
  onSelectAccount,
  isLoading = false,
  activeRole = null,
}: DemoLoginCardsProps) {
  const isDemoEnabled =
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true';

  if (!isDemoEnabled) {
    return null;
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <div className="h-px flex-1 bg-border" />
        <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">
          {'দ্রুত ডেমো লগইন (১-ক্লিক)'}
        </span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {DEMO_ACCOUNTS.map((account) => {
          const Icon = account.icon;
          const isThisLoading = isLoading && activeRole === account.key;

          return (
            <button
              key={account.key}
              type="button"
              disabled={isLoading}
              onClick={() => onSelectAccount(account.email, account.password, account.key)}
              className="group flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 p-3 rounded-xl border border-border bg-card hover:border-primary/50 hover:bg-accent/40 transition-all text-left cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-xs"
            >
              <div
                className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${account.accentClass}`}
              >
                {isThisLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Icon className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                  {account.labelBn}
                </p>
                <p className="text-sm text-muted-foreground truncate">
                  {account.descBn}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
