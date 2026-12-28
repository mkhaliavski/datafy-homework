import type { RequestHandler } from 'express';
import type { ApiErrorBody } from '../../shared/api/apiError.ts';
import { rangeQuerySchema } from '../../shared/api/range.ts';
import { saveReviewSchema } from '../../shared/api/saveReview.ts';
import type { VolumeUtilizationAnswer } from '../../shared/api/volumeUtilization.ts';
import { type VolumesTableAnswer, volumesFilterSchema } from '../../shared/api/volumesTable.ts';
import { type VolumeDetails, volumeDetailsSchema } from '../../shared/models/volume.ts';
import { ACCOUNT_NAME } from '../config.ts';
import { alreadyReviewed, rejectInput, volumeNotFound } from '../middleware/errors.ts';
import type { VolumeRepository } from '../repositories/volumeRepository.ts';
import { selectSamples } from '../services/selectSamples.ts';
import { buildVolumesTable } from '../services/volumesTable.ts';

type VolumeParams = { id: string };

type VolumesController = {
  getTable: RequestHandler<object, VolumesTableAnswer | ApiErrorBody>;
  getDetails: RequestHandler<VolumeParams, VolumeDetails | ApiErrorBody>;
  getUtilization: RequestHandler<VolumeParams, VolumeUtilizationAnswer | ApiErrorBody>;
  saveReview: RequestHandler<VolumeParams, VolumeDetails | ApiErrorBody>;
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
    getDetails: (request, response) => {
      const volume = repository.getById(request.params.id);
      if (!volume) {
        volumeNotFound(response);
        return;
      }
      // Parsing drops what the details do not have: the samples, which have their own endpoint.
      response.json(volumeDetailsSchema.parse(volume));
    },
    getUtilization: (request, response) => {
      const volume = repository.getById(request.params.id);
      if (!volume) {
        volumeNotFound(response);
        return;
      }
      const query = rangeQuerySchema.safeParse(request.query);
      if (!query.success) {
        rejectInput(response, query.error);
        return;
      }
      response.json({
        samples: selectSamples(volume.utilizationHistory, query.data.range, new Date()),
      });
    },
    saveReview: (request, response) => {
      const volume = repository.getById(request.params.id);
      if (!volume) {
        volumeNotFound(response);
        return;
      }
      if (volume.review.reviewed) {
        alreadyReviewed(response);
        return;
      }
      const body = saveReviewSchema.safeParse(request.body);
      if (!body.success) {
        rejectInput(response, body.error);
        return;
      }
      const updated = repository.saveReview(volume, {
        reviewed: true,
        reviewNote: body.data.reviewNote,
        reviewedBy: ACCOUNT_NAME,
        reviewedAt: new Date().toISOString(),
      });
      response.status(201).json(volumeDetailsSchema.parse(updated));
    },
  };
}
