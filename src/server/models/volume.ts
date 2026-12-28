import { z } from 'zod';
import { utilizationSampleSchema, volumeDetailsSchema } from '../../shared/models/volume.ts';

/** A complete volume, as the server holds it. No endpoint sends all of it. */
export const volumeSchema = volumeDetailsSchema.extend({
  utilizationHistory: z.array(utilizationSampleSchema),
});
export type Volume = z.infer<typeof volumeSchema>;
