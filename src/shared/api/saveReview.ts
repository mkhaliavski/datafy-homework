import { z } from 'zod';

export const REVIEW_NOTE_MAX_LENGTH = 500;

/**
 * The body of `POST /api/volumes/:id/review`, and the rule for a valid note in the form. Parsing trims
 * the note.
 */
export const saveReviewSchema = z.object({
  reviewNote: z.string().trim().min(1).max(REVIEW_NOTE_MAX_LENGTH),
});
export type SaveReviewBody = z.infer<typeof saveReviewSchema>;

/** The length that the schema checks. Like Zod, it counts an emoji such as 👍 once; `length` does not. */
export function countNoteCharacters(note: string): number {
  return [...note.trim()].length;
}
