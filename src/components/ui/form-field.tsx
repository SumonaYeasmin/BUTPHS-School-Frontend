'use client';

import React from 'react';
import { cn } from '@/src/lib/utils/cn';

export function FormField({
  label,
  required,
  hint,
  error,
  labelClassName,
  hintClassName,
  errorClassName,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  labelClassName?: string;
  hintClassName?: string;
  errorClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className={cn('block text-sm font-medium text-foreground', labelClassName)}>
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </label>
      {children}
      {hint && !error && (
        <p className={cn('text-sm text-muted-foreground', hintClassName)}>{hint}</p>
      )}
      {error && (
        <p className={cn('text-sm text-destructive font-medium', errorClassName)}>
          {error}
        </p>
      )}
    </div>
  );
}
