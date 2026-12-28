import { apiErrorSchema } from '../../../shared/api/apiError';

export const REQUEST_TIMEOUT_MS = 10_000;

/** Empty when the API shares the page's address, as in development and the tests. */
const API_ORIGIN = import.meta.env.VITE_API_URL ? new URL(import.meta.env.VITE_API_URL).origin : '';

/** The server answered with an error. Any other rejection means that no answer arrived. */
export class ApiError extends Error {
  readonly status: number;
  /** Tells which problem it was; the page looks its text up by `code` and `path`. */
  readonly code: string | undefined;
  readonly path: readonly (string | number)[];

  constructor(status: number, body: unknown) {
    const parsed = apiErrorSchema.safeParse(body);
    super(parsed.data?.error.message ?? `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = parsed.data?.error.code;
    this.path = parsed.data?.error.path ?? [];
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Aborts the request when its data is no longer needed. */
  signal?: AbortSignal;
};

/**
 * Sends a request to the API and returns the parsed answer. Gives up after 10 seconds.
 * Every successful answer must have a JSON body, so an endpoint may not answer 204.
 * Successful answers are not validated: an error boundary catches a malformed one.
 */
export async function request<Response>(path: string, options: RequestOptions = {}): Promise<Response> {
  const { method = 'GET', body, signal } = options;
  // A timer rather than AbortSignal.timeout(), which a test's fake clock cannot move.
  const timeout = new AbortController();
  const timer = setTimeout(
    () => timeout.abort(new DOMException('No answer in time', 'TimeoutError')),
    REQUEST_TIMEOUT_MS,
  );

  try {
    const response = await fetch(`${API_ORIGIN}/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal,
    });
    if (!response.ok) {
      throw new ApiError(response.status, await response.json().catch(() => undefined));
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
