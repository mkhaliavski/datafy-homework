import { z } from 'zod';
import { reviewSchema } from './review.ts';

export const eligibilitySchema = z.enum(['Supported', 'Pending Setup', 'Unsupported']);
export type Eligibility = z.infer<typeof eligibilitySchema>;

export const utilizationSampleSchema = z.object({
  at: z.string(),
  utilizationPct: z.number(),
  usedGiB: z.number(),
});
export type UtilizationSample = z.infer<typeof utilizationSampleSchema>;

/**
 * Everything known about a volume except its samples. Derive a smaller answer from it with `Pick` or
 * `Omit`, so that every field is defined only here.
 */
export const volumeDetailsSchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  region: z.string(),
  eligibility: eligibilitySchema,
  autoscaleStatus: z.string(),
  instanceId: z.string().nullable(),
  cluster: z.string().nullable(),
  nodeGroup: z.string().nullable(),
  volumeType: z.string(),
  currentSizeGiB: z.number(),
  originalSizeGiB: z.number(),
  usedGiB: z.number().nullable(),
  utilizationPct: z.number().nullable(),
  iops: z.number(),
  throughputMiBps: z.number(),
  lastAttached: z.string().nullable(),
  state: z.string(),
  tags: z.array(z.object({ key: z.string(), value: z.string() })),
  eligibilityNotes: z.array(z.object({ title: z.string(), detail: z.string() })),
  review: reviewSchema,
});
export type VolumeDetails = z.infer<typeof volumeDetailsSchema>;
