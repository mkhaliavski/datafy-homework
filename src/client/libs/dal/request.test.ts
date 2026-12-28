import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { shouldRetry } from './queryClient';
import { ApiError, request, REQUEST_TIMEOUT_MS } from './request';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('a request without an answer fails after 10 seconds', async () => {
  fetchMock.mockImplementation(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      }),
  );
  const failed = vi.fn();
  request('/slow').catch(failed);

  await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS - 1);
  expect(failed).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(failed).toHaveBeenCalledWith(expect.objectContaining({ name: 'TimeoutError' }));
});

test('an error answer keeps its status, code and path', async () => {
  const body = { error: { code: 'too_big', path: ['reviewNote'], message: 'Too big' } };
  fetchMock.mockResolvedValue(Response.json(body, { status: 400 }));

  await expect(request('/x')).rejects.toMatchObject({
    status: 400,
    code: 'too_big',
    path: ['reviewNote'],
  });
});

test('server and network failures are retried three times, client errors never', () => {
  expect(shouldRetry(2, new ApiError(500, undefined))).toBe(true);
  expect(shouldRetry(3, new ApiError(500, undefined))).toBe(false);
  expect(shouldRetry(0, new TypeError('Failed to fetch'))).toBe(true);
  expect(shouldRetry(0, new ApiError(404, undefined))).toBe(false);
});

test('requests go to the page\'s own address, or to VITE_API_URL when it is set', async () => {
  fetchMock.mockImplementation(async () => Response.json({}));
  await request('/volumes');
  expect(fetchMock).toHaveBeenLastCalledWith('/api/volumes', expect.anything());

  vi.stubEnv('VITE_API_URL', 'https://api.example.com/');
  vi.resetModules();
  const configured = await import('./request');
  await configured.request('/volumes');
  expect(fetchMock).toHaveBeenLastCalledWith(
    'https://api.example.com/api/volumes',
    expect.anything(),
  );
});
