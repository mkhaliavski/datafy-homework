import type { UtilizationSample } from '../models/volume.ts';

/** What `GET /api/fleet/utilization` answers. */
export type FleetUtilizationAnswer = {
  /** In time order. Each holds the average utilization and the total usage at that time. */
  points: UtilizationSample[];
  /** How many volumes have a sample in the range. */
  coveredVolumes: number;
  totalVolumes: number;
};
