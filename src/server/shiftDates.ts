import type { Volume } from '../shared/models/volume.ts';

/**
 * Moves every date by the same amount, so that the most recent one becomes `now` and the
 * distances between them stay the same.
 */
export function shiftDates(volumes: readonly Volume[], now: Date): Volume[] {
  const times = volumes.flatMap(allDates).map((date) => Date.parse(date));
  const offset = now.getTime() - times.reduce((a, b) => Math.max(a, b), -Infinity);
  const shift = (date: string) => new Date(Date.parse(date) + offset).toISOString();
  const shiftNullable = (date: string | null) => (date === null ? null : shift(date));

  return volumes.map((volume) => ({
    ...volume,
    lastAttached: shiftNullable(volume.lastAttached),
    review: { ...volume.review, reviewedAt: shiftNullable(volume.review.reviewedAt) },
    utilizationHistory: volume.utilizationHistory.map((sample) => ({
      ...sample,
      at: shift(sample.at),
    })),
  }));
}

function allDates(volume: Volume): string[] {
  return [
    volume.lastAttached,
    volume.review.reviewedAt,
    ...volume.utilizationHistory.map((sample) => sample.at),
  ].filter((date) => date !== null);
}
