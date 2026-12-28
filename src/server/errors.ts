import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ApiErrorBody } from '../shared/api/apiError.ts';

export const endpointNotFound: RequestHandler<object, ApiErrorBody> = (_request, response) => {
  response
    .status(404)
    .json({ error: { code: 'endpoint_not_found', path: [], message: 'No such endpoint' } });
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
