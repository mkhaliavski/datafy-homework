import type { VolumeCount } from '../shared/api/stats.ts';
import type { Volume } from '../shared/models/volume.ts';

export function countVolumes(volumes: readonly Volume[]): VolumeCount {
  return { count: volumes.length };
}

export function countNeedsReview(volumes: readonly Volume[]): VolumeCount {
  return { count: volumes.filter((volume) => !volume.review.reviewed).length };
}
