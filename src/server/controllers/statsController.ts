import type { RequestHandler } from 'express';
import type { VolumeCount } from '../../shared/api/stats.ts';
import type { VolumeRepository } from '../repositories/volumeRepository.ts';
import { countNeedsReview, countVolumes } from '../services/stats.ts';

type StatsController = {
  getTotalVolumes: RequestHandler<object, VolumeCount>;
  getNeedsReview: RequestHandler<object, VolumeCount>;
};

export function createStatsController(repository: VolumeRepository): StatsController {
  return {
    getTotalVolumes: (_request, response) => {
      response.json(countVolumes(repository.getAll()));
    },
    getNeedsReview: (_request, response) => {
      response.json(countNeedsReview(repository.getAll()));
    },
  };
}
