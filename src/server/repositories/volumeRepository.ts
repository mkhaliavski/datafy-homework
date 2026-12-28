import type { Volume } from '../models/volume.ts';

export type VolumeRepository = {
  /** Every volume, in file order. */
  getAll(): readonly Volume[];
  getById(id: string): Volume | undefined;
};

/** Holds the volumes in memory. Copies them, so that saving never changes the caller's data. */
export function createVolumeRepository(volumes: readonly Volume[]): VolumeRepository {
  const byId = new Map(volumes.map((volume) => [volume.id, structuredClone(volume)]));
  return {
    getAll: () => [...byId.values()],
    getById: (id) => byId.get(id),
  };
}
