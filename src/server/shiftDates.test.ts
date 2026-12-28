import { expect, test } from 'vitest';
import { TEST_NOW, testVolumes } from './testVolumes.ts';

test('moves the newest date to now and keeps every distance', () => {
  const now = new Date('2030-09-01T10:07:00Z');
  const before = testVolumes(TEST_NOW);
  const after = testVolumes(now);
  const offset = now.getTime() - TEST_NOW.getTime();
  const moved = (date: string | null | undefined) =>
    date ? new Date(Date.parse(date) + offset).toISOString() : date;

  expect(after).toHaveLength(12);
  expect(after[0]?.utilizationHistory.at(-1)?.at).toBe(now.toISOString());
  after.forEach((volume, index) => {
    const original = before[index];
    expect(volume.lastAttached).toBe(moved(original?.lastAttached));
    expect(volume.review.reviewedAt).toBe(moved(original?.review.reviewedAt));
    expect(volume.utilizationHistory.map((sample) => sample.at)).toEqual(
      original?.utilizationHistory.map((sample) => moved(sample.at)),
    );
  });
});
