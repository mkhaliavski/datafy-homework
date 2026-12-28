import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { reviewSchema } from '../shared/models/review.ts';
import { type Volume, volumeSchema } from '../shared/models/volume.ts';

/** The data file keeps the review's fields directly on the volume. Here they are grouped. */
const volumeInFileSchema = volumeSchema
  .omit({ review: true })
  .extend(reviewSchema.shape)
  .transform(({ reviewed, reviewNote, reviewedBy, reviewedAt, ...details }): Volume => ({
    ...details,
    review: { reviewed, reviewNote, reviewedBy, reviewedAt },
  }));

export function readVolumesFile(path: string): Volume[] {
  return z.array(volumeInFileSchema).parse(JSON.parse(readFileSync(path, 'utf8')));
}
