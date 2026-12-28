import { z } from 'zod';

/** The record that a person looked at a volume. Every field but `reviewed` is null until then. */
export const reviewSchema = z.object({
  reviewed: z.boolean(),
  reviewNote: z.string().nullable(),
  reviewedBy: z.string().nullable(),
  reviewedAt: z.string().nullable(),
});
export type Review = z.infer<typeof reviewSchema>;
