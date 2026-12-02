import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseEnv } from '@/src/lib/env';
import { hybridBaseQuery } from '@/src/lib/api/hybrid-base-query';
import { SCHOOL_INFO } from '@/src/config/school';

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function makeBaseQueryApi() {
  return {
    dispatch: () => undefined,
    getState: () => ({ auth: { accessToken: null } }),
    extra: undefined,
    endpoint: 'test',
    type: 'query' as const,
    abort: () => undefined,
    signal: new AbortController().signal,
  };
}

test('Item 1: missing NEXT_PUBLIC_USE_MOCK_API defaults to false and only explicit "true" enables mock', () => {
  assert.equal(parseEnv({}).NEXT_PUBLIC_USE_MOCK_API, false);
  assert.equal(parseEnv({ NEXT_PUBLIC_USE_MOCK_API: 'false' }).NEXT_PUBLIC_USE_MOCK_API, false);
  assert.equal(parseEnv({ NEXT_PUBLIC_USE_MOCK_API: 'true' }).NEXT_PUBLIC_USE_MOCK_API, true);
});

test('Item 1 (behavioral): hybridBaseQuery does NOT fall back to mock on 404 or FETCH_ERROR when mock is disabled', async () => {
  const originalFetch = globalThis.fetch;

  try {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Not Found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    const notFoundRes = await hybridBaseQuery(
      { url: '/legacy-unregistered-route', method: 'GET' },
      makeBaseQueryApi(),
      {},
    );
    assert.ok('error' in notFoundRes && notFoundRes.error, '404 must return error, not mock data');
    assert.equal(notFoundRes.error.status, 404);

    const bootstrapRes = await hybridBaseQuery(
      { url: '/bootstrap', method: 'GET' },
      makeBaseQueryApi(),
      {},
    );
    assert.ok('error' in bootstrapRes && bootstrapRes.error, '/bootstrap must not silently serve mock data');
    assert.equal(bootstrapRes.error.status, 404);

    globalThis.fetch = (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch;

    const netErrRes = await hybridBaseQuery(
      { url: '/legacy-unregistered-route', method: 'GET' },
      makeBaseQueryApi(),
      {},
    );
    assert.ok('error' in netErrRes && netErrRes.error, 'Network failure must return error, not mock data');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Item 2: Future Modules route is protected at route-level and avoids unconditional /bootstrap', () => {
  const routePage = readSrc('app/admin/future-modules/page.tsx');
  assert.match(routePage, /NEXT_PUBLIC_ENABLE_FUTURE_MODULES/);
  assert.match(routePage, /notFound\(\)/);

  const viewPage = readSrc('src/views/future/FutureModulesPage.tsx');
  assert.match(viewPage, /skip:\s*!canLoadMockPreview/);
  assert.equal(/if\s*\(\s*isLoading\s*\|\|\s*!/.test(viewPage), false);
});

test('Item 3: Public detail pages distinguish 404 from non-404 API/network errors and support Retry', () => {
  for (const rel of [
    'src/features/about/components/PublicTeacherDetailPage.tsx',
    'src/features/community/components/PublicCareerDetailPage.tsx',
  ]) {
    const src = readSrc(rel);
    assert.match(src, /errorStatus\s*!==\s*404/);
    assert.match(src, /<ErrorState/);
    assert.match(src, /onRetry=\{refetch\}/);
  }

  for (const rel of [
    'src/features/community/components/PublicNewsDetailPage.tsx',
    'src/features/community/components/PublicEventDetailPage.tsx',
  ]) {
    const src = readSrc(rel);
    assert.match(src, /if\s*\(\s*isError\s*\|\|\s*!db\s*\)/);
    assert.match(src, /<ErrorState\s+onRetry=\{refetch\}/);
  }
});

test('Item 4 & 5: PublicContactPage has no form/toast and handles Loading, Error+Retry, Empty, and Success', () => {
  const src = readSrc('src/features/community/components/PublicContactPage.tsx');
  assert.equal(/<form\b|handleSubmit|toast\.|বার্তা পাঠান/.test(src), false);
  assert.equal(/officeHours|অফিস সময়/.test(src), false);
  assert.match(src, /<LoadingSkeleton/);
  assert.match(src, /<ErrorState/);
  assert.match(src, /onRetry=\{refetch\}/);
  assert.match(src, /যোগাযোগের তথ্য এখনো দেওয়া হয়নি/);

  const homeContact = readSrc('src/features/home/components/HomeContactMapSection.tsx');
  assert.equal(/যোগাযোগ ও বার্তা পাঠান|officeHours|অফিস সময়/.test(homeContact), false);
  assert.match(homeContact, /যোগাযোগের তথ্য দেখুন/);

  const faq = readSrc('src/components/public/PublicFaqView.tsx');
  assert.equal(/অনলাইনে বার্তা পাঠান|officeHours|অফিস সময়/.test(faq), false);

  const footer = readSrc('src/components/layout/public/PublicFooter.tsx');
  assert.equal(/officeHours|অফিস সময়/.test(footer), false);
});

test('Item 5 & 6: PublicLayout, PublicFaqView, HomePage, and SCHOOL_INFO do not invent static contact/EIIN fallbacks', () => {
  assert.equal(SCHOOL_INFO.eiin, '');
  assert.equal(SCHOOL_INFO.schoolCode, '');
  assert.equal(SCHOOL_INFO.contactPlaceholders.officePhone, '');
  assert.equal(SCHOOL_INFO.contactPlaceholders.email, '');

  for (const file of ['PublicLayout.tsx', 'public/PublicHeader.tsx', 'public/PublicFooter.tsx']) {
    assert.doesNotMatch(readSrc(`src/components/layout/${file}`), /useGetPublicWebsiteLayoutQuery/);
  }

  const faq = readSrc('src/components/public/PublicFaqView.tsx');
  assert.match(faq, /layoutError/);
  assert.match(faq, /refetchLayout/);

  const home = readSrc('src/views/public/HomePage.tsx');
  assert.match(home, /homeError/);
  assert.match(home, /refetchHome/);
});
