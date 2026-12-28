import type { RequestHandler } from 'express';
import type { ApiErrorBody } from '../../shared/api/apiError.ts';
import type { FleetUtilizationAnswer } from '../../shared/api/fleetUtilization.ts';
import { rangeQuerySchema } from '../../shared/api/range.ts';
import { rejectInput } from '../middleware/errors.ts';
import type { VolumeRepository } from '../repositories/volumeRepository.ts';
import { buildFleetUtilization } from '../services/fleetUtilization.ts';

type FleetController = {
  getUtilization: RequestHandler<object, FleetUtilizationAnswer | ApiErrorBody>;
};

export function createFleetController(repository: VolumeRepository): FleetController {
  return {
    getUtilization: (request, response) => {
      const query = rangeQuerySchema.safeParse(request.query);
      if (!query.success) {
        rejectInput(response, query.error);
        return;
      }
      response.json(buildFleetUtilization(repository.getAll(), query.data.range, new Date()));
    },
  };
}
