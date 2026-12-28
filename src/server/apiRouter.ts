import { Router } from 'express';
import { z } from 'zod';
import type { ApiErrorBody } from '../shared/api/apiError.ts';
import type { FleetUtilizationAnswer } from '../shared/api/fleetUtilization.ts';
import { rangeSchema } from '../shared/api/range.ts';
import type { VolumeCount } from '../shared/api/stats.ts';
import { type VolumesTableAnswer, volumesFilterSchema } from '../shared/api/volumesTable.ts';
import { rejectInput } from './errors.ts';
import { buildFleetUtilization } from './fleetUtilization.ts';
import { countNeedsReview, countVolumes } from './stats.ts';
import { buildVolumesTable } from './volumesTable.ts';
import type { VolumeStore } from './volumeStore.ts';

const fleetUtilizationQuerySchema = z.object({ range: rangeSchema });

/** Every `/api` endpoint. Each feature adds its own here. */
export function createApiRouter(store: VolumeStore): Router {
  const router = Router();

  router.get<object, VolumeCount>('/stats/total-volumes', (_request, response) => {
    response.json(countVolumes(store.getAll()));
  });

  router.get<object, VolumeCount>('/stats/needs-review', (_request, response) => {
    response.json(countNeedsReview(store.getAll()));
  });

  router.get<object, FleetUtilizationAnswer | ApiErrorBody>(
    '/fleet/utilization',
    (request, response) => {
      const query = fleetUtilizationQuerySchema.safeParse(request.query);
      if (!query.success) {
        rejectInput(response, query.error);
        return;
      }
      response.json(buildFleetUtilization(store.getAll(), query.data.range, new Date()));
    },
  );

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
