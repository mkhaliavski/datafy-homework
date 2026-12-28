import { z } from 'zod';
import type { Review } from '../models/review.ts';
import { type Eligibility, eligibilitySchema, type VolumeDetails } from '../models/volume.ts';

/** The query of `GET /api/volumes`. Without an eligibility it asks for every volume. */
export const volumesFilterSchema = z.object({ eligibility: eligibilitySchema.optional() });

/** One option of the Volume view dropdown. */
export type VolumeView = 'all' | Eligibility;

/** Only what the columns show. Of the review it says only whether there is one. */
export type VolumeTableRow = Pick<
  VolumeDetails,
  | 'id'
  | 'name'
  | 'instanceId'
  | 'currentSizeGiB'
  | 'utilizationPct'
  | 'eligibility'
  | 'autoscaleStatus'
> &
  Pick<Review, 'reviewed'>;

/** What `GET /api/volumes` answers. */
export type VolumesTableAnswer = {
  /** The matching volumes, in their original order. */
  rows: VolumeTableRow[];
  accountTotal: number;
  filteredTotal: number;
  /** How many volumes each view has, whatever the filter. */
  viewCounts: Record<VolumeView, number>;
};
