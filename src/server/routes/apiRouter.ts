import { Router } from 'express';
import { createFleetController } from '../controllers/fleetController.ts';
import { createStatsController } from '../controllers/statsController.ts';
import { createVolumesController } from '../controllers/volumesController.ts';
import { readJson } from '../middleware/readJson.ts';
import type { VolumeRepository } from '../repositories/volumeRepository.ts';

/** Every `/api` endpoint and the controller that answers it. Each feature adds its own here. */
export function createApiRouter(repository: VolumeRepository): Router {
  const stats = createStatsController(repository);
  const fleet = createFleetController(repository);
  const volumes = createVolumesController(repository);

  const router = Router();
  router.get('/stats/total-volumes', stats.getTotalVolumes);
  router.get('/stats/needs-review', stats.getNeedsReview);
  router.get('/fleet/utilization', fleet.getUtilization);
  router.get('/volumes', volumes.getTable);
  router.get('/volumes/:id', volumes.getDetails);
  router.get('/volumes/:id/utilization', volumes.getUtilization);
  router.post('/volumes/:id/review', readJson, volumes.saveReview);
  return router;
}
