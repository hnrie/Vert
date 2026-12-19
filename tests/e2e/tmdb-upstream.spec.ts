import { expect, test } from '@playwright/test';
import { mock } from 'node:test';
import { NextRequest } from 'next/server';
import { GET } from '../../app/api/tmdb/route';

const originalkey = process.env.TMDB_API_KEY;
const url = 'https://vert.test/api/tmdb?ep=/movie/popular';

test.beforeEach(() => {
  process.env.TMDB_API_KEY = 'fixture-only';
});
test.afterEach(() => {
  mock.restoreAll();
  if (originalkey === undefined) delete process.env.TMDB_API_KEY;
  else process.env.TMDB_API_KEY = originalkey;
});

test('a rate limit without JSON retains the status and retry interval', async () => {
  mock.method(globalThis, 'fetch', async () => new Response('Busy', {
    status: 429, headers: { 'Retry-After': '45' }
  }));
  const response = await GET(new NextRequest(url));
  expect(response.status).toBe(429);
  expect(response.headers.get('Retry-After')).toBe('45');
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toHaveProperty('error');
});

test('an upstream deadline returns an uncacheable gateway timeout', async () => {
  const deadline = new AbortController();
  mock.method(AbortSignal, 'timeout', () => deadline.signal);
  mock.method(globalThis, 'fetch', async (_url: string, init?: RequestInit) => {
    deadline.abort(new DOMException('Deadline exceeded', 'TimeoutError'));
    init?.signal?.throwIfAborted();
    throw new Error('No deadline');
  });
  const response = await GET(new NextRequest(url));
  expect(response.status).toBe(504);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
});

test('cancelling the client request cancels the metadata fetch', async () => {
  const client = new AbortController();
  let cancelled = false;
  mock.method(globalThis, 'fetch', async (_url: string, init?: RequestInit) => {
    client.abort();
    cancelled = init?.signal?.aborted ?? false;
    throw new Error('Cancelled');
  });
  await GET(new NextRequest(url, { signal: client.signal }));
  expect(cancelled).toBe(true);
});

test('successful metadata remains cacheable and unchanged', async () => {
  const data = { results: [{ id: 10 }] };
  mock.method(globalThis, 'fetch', async () => Response.json(data));
  const response = await GET(new NextRequest(url));
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toContain('s-maxage=600');
  expect(await response.json()).toEqual(data);
});
