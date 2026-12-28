import type { Review } from '../../shared/models/review.ts';
import type { Volume } from '../models/volume.ts';

export type VolumeRepository = {
  /** Every volume, in file order. */
  getAll(): readonly Volume[];
  getById(id: string): Volume | undefined;
  /** Replaces the review of a volume that exists, and returns the updated volume. */
  saveReview(volume: Volume, review: Review): Volume;
};

/** Holds the volumes in memory. Copies them, so that saving never changes the caller's data. */
export function createVolumeRepository(volumes: readonly Volume[]): VolumeRepository {
  const byId = new Map(volumes.map((volume) => [volume.id, structuredClone(volume)]));
  return {
    getAll: () => [...byId.values()],
    getById: (id) => byId.get(id),
    saveReview: (volume, review) => {
      const updated = { ...volume, review };
      byId.set(volume.id, updated);
      return updated;
    },
  };
}
