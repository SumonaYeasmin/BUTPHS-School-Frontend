'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/src/components/shared/Feedback';

export function StaffShell({
  title,
  description,
  actions,
  backHref,
  backLabel = 'শিক্ষক ও কর্মচারী তালিকায় ফিরে যান',
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-5">
      {backHref ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-border">
          <div className="flex items-start gap-3">
            <Link
              href={backHref}
              aria-label={backLabel}
              title={backLabel}
              className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-foreground hover:bg-surface-muted hover:text-primary transition-colors shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </Link>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight font-bn">
                {title}
              </h1>
              {description && (
                <p className="text-base text-muted-foreground mt-1.5 max-w-2xl leading-relaxed font-bn">
                  {description}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      ) : (
        <PageHeader title={title} description={description} actions={actions} />
      )}
      {children}
    </div>
  );
}
