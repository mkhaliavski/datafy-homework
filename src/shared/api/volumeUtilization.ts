import type { UtilizationSample } from '../models/volume.ts';

/** What `GET /api/volumes/:id/utilization` answers. */
export type VolumeUtilizationAnswer = {
  /** In time order. Empty when the volume has none in the range. */
  samples: UtilizationSample[];
};
