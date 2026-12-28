import type { RequestHandler } from 'express';
import { z } from 'zod';
import type { ApiErrorBody } from '../../shared/api/apiError.ts';
import type { FleetUtilizationAnswer } from '../../shared/api/fleetUtilization.ts';
import { rangeSchema } from '../../shared/api/range.ts';
import { rejectInput } from '../middleware/errors.ts';
import type { VolumeRepository } from '../repositories/volumeRepository.ts';
import { buildFleetUtilization } from '../services/fleetUtilization.ts';

const utilizationQuerySchema = z.object({ range: rangeSchema });

type FleetController = {
  getUtilization: RequestHandler<object, FleetUtilizationAnswer | ApiErrorBody>;
};

export function createFleetController(repository: VolumeRepository): FleetController {
  return {
    getUtilization: (request, response) => {
      const query = utilizationQuerySchema.safeParse(request.query);
      if (!query.success) {
        rejectInput(response, query.error);
        return;
      }
      response.json(buildFleetUtilization(repository.getAll(), query.data.range, new Date()));
    },
  };
}
