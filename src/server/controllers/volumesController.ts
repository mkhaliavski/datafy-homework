import type { RequestHandler } from 'express';
import type { ApiErrorBody } from '../../shared/api/apiError.ts';
import { type VolumesTableAnswer, volumesFilterSchema } from '../../shared/api/volumesTable.ts';
import { rejectInput } from '../middleware/errors.ts';
import type { VolumeRepository } from '../repositories/volumeRepository.ts';
import { buildVolumesTable } from '../services/volumesTable.ts';

type VolumesController = {
  getTable: RequestHandler<object, VolumesTableAnswer | ApiErrorBody>;
};

export function createVolumesController(repository: VolumeRepository): VolumesController {
  return {
    getTable: (request, response) => {
      const filter = volumesFilterSchema.safeParse(request.query);
      if (!filter.success) {
        rejectInput(response, filter.error);
        return;
      }
      response.json(buildVolumesTable(repository.getAll(), filter.data.eligibility));
    },
  };
}
