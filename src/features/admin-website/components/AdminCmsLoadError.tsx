'use client';

import { ErrorState } from '@/src/components/shared/Feedback';

export function AdminCmsLoadError({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => unknown;
}) {
  const message =
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
      ? error.message
      : 'CMS-এর তথ্য লোড করা যায়নি।';

  return <ErrorState message={message} onRetry={onRetry} />;
}
