import { z } from 'zod';

/**
 * The body of every failed API response. `code` is a Zod issue code, or one of ours when the
 * problem is not in the input. `message` is for developers and is never shown on the page.
 */
export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    path: z.array(z.union([z.string(), z.number()])),
    message: z.string(),
  }),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

/** The `code` when no volume has the requested ID. The page shows it differently from a failure. */
export const VOLUME_NOT_FOUND = 'volume_not_found';

/** The `code` when a volume that already has a review gets another one. */
export const ALREADY_REVIEWED = 'already_reviewed';
