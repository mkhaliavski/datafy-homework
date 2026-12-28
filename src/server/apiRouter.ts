import { Router } from 'express';
import type { ApiErrorBody } from '../shared/api/apiError.ts';
import type { VolumeCount } from '../shared/api/stats.ts';
import { type VolumesTableAnswer, volumesFilterSchema } from '../shared/api/volumesTable.ts';
import { rejectInput } from './errors.ts';
import { countNeedsReview, countVolumes } from './stats.ts';
import { buildVolumesTable } from './volumesTable.ts';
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

  router.get<object, VolumesTableAnswer | ApiErrorBody>('/volumes', (request, response) => {
    const filter = volumesFilterSchema.safeParse(request.query);
    if (!filter.success) {
      rejectInput(response, filter.error);
      return;
    }
    response.json(buildVolumesTable(store.getAll(), filter.data.eligibility));
  });

  return router;
}
