import cors from 'cors';
import express, { type Express } from 'express';
import { createApiRouter } from './routes/apiRouter.ts';
import { endpointNotFound, unexpectedFault, volumesUnavailable } from './middleware/errors.ts';
import type { Volume } from './models/volume.ts';
import { createVolumeRepository } from './repositories/volumeRepository.ts';

type AppOptions = {
  /** Another origin whose page may read the API. */
  pageOrigin?: string;
};

/**
 * The API without a port, so that every test can start its own with its own data. Without volumes,
 * because their file could not be used, every request fails.
 */
export function createApp(
  volumes: readonly Volume[] | null,
  { pageOrigin }: AppOptions = {},
): Express {
  const app = express();
  app.disable('x-powered-by');
  // Without an origin, cors() would let every site read the API.
  if (pageOrigin) app.use(cors({ origin: pageOrigin }));
  app.use('/api', volumes ? createApiRouter(createVolumeRepository(volumes)) : volumesUnavailable);
  app.use(endpointNotFound);
  app.use(unexpectedFault);
  return app;
}
