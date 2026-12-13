import assert from 'node:assert/strict';
import { it } from 'node:test';
import { studentsApi } from '@/src/features/students/api/students.api';
import { makeStore } from '@/src/store/store';

it('loads the complete academic year across API pages and rejects a failed later page', async (t) => {
  const academicYearId = '2026';
  const requestedPages: number[] = [];
  let failSecondPage = false;
  t.mock.method(globalThis, 'fetch', async (request: Request) => {
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get('page'));
    const limit = Number(searchParams.get('limit'));
    assert.equal(searchParams.get('academicYearId'), academicYearId);
    requestedPages.push(page);

    if (page === 2 && failSecondPage) {
      return Response.json({ message: 'Unavailable' }, { status: 503 });
    }

    const total = 134;
    const offset = (page - 1) * limit;
    const data = Array.from({ length: Math.min(limit, total - offset) }, (_, index) => ({
      id: String(offset + index + 1),
    }));
    return Response.json({ data, meta: { total, limit, page } });
  });

  const store = makeStore();
  const endpoint = studentsApi.endpoints.getStudentDirectory;
  const query = store.dispatch(endpoint.initiate({ academicYearId }));
  try {
    const result = await query.unwrap();
    assert.deepEqual(requestedPages, [1, 2]);
    assert.equal(result.items.length, 134);
    assert.equal(result.items.at(-1)?.id, '134');

    failSecondPage = true;
    await assert.rejects(query.refetch().unwrap(), { status: 503 });
    assert.deepEqual(requestedPages, [1, 2, 1, 2]);
    assert.equal(endpoint.select({ academicYearId })(store.getState()).data?.items.length, 134);
  } finally {
    query.unsubscribe();
    store.dispatch(studentsApi.util.resetApiState());
  }
});
