import type { ErrorRequestHandler, RequestHandler, Response } from 'express';
import type { ZodError } from 'zod';
import { ALREADY_REVIEWED, type ApiErrorBody, VOLUME_NOT_FOUND } from '../../shared/api/apiError.ts';

export const endpointNotFound: RequestHandler<object, ApiErrorBody> = (_request, response) => {
  response
    .status(404)
    .json({ error: { code: 'endpoint_not_found', path: [], message: 'No such endpoint' } });
};

/** Answers 400 with the first problem Zod found in the request's input. */
export function rejectInput(response: Response<ApiErrorBody>, error: ZodError): void {
  const [issue] = error.issues;
  if (!issue) throw error;
  const path = issue.path.filter((key) => typeof key !== 'symbol');
  response.status(400).json({ error: { code: issue.code, path, message: issue.message } });
}

export function volumeNotFound(response: Response<ApiErrorBody>): void {
  response
    .status(404)
    .json({ error: { code: VOLUME_NOT_FOUND, path: [], message: 'No such volume' } });
}

export function alreadyReviewed(response: Response<ApiErrorBody>): void {
  response
    .status(409)
    .json({ error: { code: ALREADY_REVIEWED, path: [], message: 'The volume has a review' } });
}

/** Answers everything when the server has no usable data. The cause is logged when it starts. */
export const volumesUnavailable: RequestHandler<object, ApiErrorBody> = (_request, response) => {
  response
    .status(500)
    .json({ error: { code: 'volumes_unavailable', path: [], message: 'No usable volume data' } });
};

/** The last resort: the details go to the server's console, never to the client. */
export const unexpectedFault: ErrorRequestHandler<object, ApiErrorBody> = (
  error,
  _request,
  response,
  next,
) => {
  console.error(error);
  if (response.headersSent) {
    next(error);
    return;
  }
  response
    .status(500)
    .json({ error: { code: 'internal_error', path: [], message: 'Unexpected server error' } });
};
