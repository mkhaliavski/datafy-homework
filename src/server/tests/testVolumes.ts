import { shiftDates } from '../services/shiftDates.ts';
import { VOLUMES_FILE } from '../config.ts';
import type { Volume } from '../models/volume.ts';
import { readVolumesFile } from '../repositories/volumesFile.ts';

/** The time API tests fix the server's clock at. It is the newest sample in the supplied data. */
export const TEST_NOW = new Date('2026-02-11T12:00:00Z');

/**
 * The data file with its newest date moved to `now`. With `TEST_NOW` the dates stay as supplied.
 */
export function testVolumes(now: Date): Volume[] {
  return shiftDates(readVolumesFile(VOLUMES_FILE), now);
}
