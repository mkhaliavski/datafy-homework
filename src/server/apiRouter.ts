import { Router } from 'express';
import type { VolumeCount } from '../shared/api/stats.ts';
import { countNeedsReview, countVolumes } from './stats.ts';
import type { VolumeStore } from './volumeStore.ts';

/** Every `/api` endpoint. Each feature adds its own here. */
export function createApiRouter(store: VolumeStore): Router {
  const router = Router();

  router.get<object, VolumeCount>('/stats/total-volumes', (_request, response) => {
    response.json(countVolumes(store.getAll()));
  });

  router.get<object, VolumeCount>('/stats/needs-review', (_request, response) => {
    response.json(countNeedsReview(store.getAll()));
  });

  return router;
}
