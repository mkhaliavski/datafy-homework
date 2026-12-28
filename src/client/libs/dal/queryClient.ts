import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './request';

const MAX_RETRIES = 3;

/** Client errors such as 400 and 404 would fail again, so only other failures are retried. */
export function shouldRetry(failureCount: number, error: Error): boolean {
  const isClientError = error instanceof ApiError && error.status < 500;
  return !isClientError && failureCount < MAX_RETRIES;
}

/**
 * Everything not set here is the library's default on purpose: data is always stale, so returning
 * to the tab or to earlier data refreshes it silently, and unused data is kept for 5 minutes.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      // 'always': otherwise requests wait while the browser is offline instead of failing.
      queries: { retry: shouldRetry, networkMode: 'always' },
      mutations: { retry: false, networkMode: 'always' },
    },
  });
}
