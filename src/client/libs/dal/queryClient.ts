import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './request';

const MAX_RETRIES = 3;

/** Client errors such as 400 and 404 would fail again, so only other failures are retried. */
export function shouldRetry(failureCount: number, error: Error): boolean {
  const isClientError = error instanceof ApiError && error.status < 500;
  return !isClientError && failureCount < MAX_RETRIES;
}

/** Data younger than this is shown again without asking the server. */
const STALE_TIME_MS = 60_000;

/**
 * Everything not set here is the library's default on purpose, such as keeping unused data for 5
 * minutes. Data older than `STALE_TIME_MS` is shown at once too, and refreshed silently.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        staleTime: STALE_TIME_MS,
        // 'always': returning to the tab refreshes fresh data too (G3).
        refetchOnWindowFocus: 'always',
        // 'always': otherwise requests wait while the browser is offline instead of failing.
        networkMode: 'always',
      },
      mutations: { retry: false, networkMode: 'always' },
    },
  });
}
