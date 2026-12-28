import { Router } from 'express';
import type { VolumeStore } from './volumeStore.ts';

/** Every `/api` endpoint. Each feature adds its own here. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the first feature's endpoints use it
export function createApiRouter(_store: VolumeStore): Router {
  return Router();
}
