import { expect, test } from 'vitest';
import { timeTicks, valueTicks } from './chartScale';

test('amounts run from 0 to a round number above the highest value', () => {
  expect(valueTicks([2510.8, 2603], 'GiB')).toEqual([0, 1000, 2000, 3000]);
  expect(valueTicks([3000], 'GiB').at(-1)).toBeGreaterThan(3000);
  expect(valueTicks([0], 'GiB')).toEqual([0, 1]);
});

test('percentages always run from 0 to 100', () => {
  expect(valueTicks([12], '%')).toEqual([0, 25, 50, 75, 100]);
});

test('time labels are whole hours, or every 6 hours for a day', () => {
  const hours = (first: string, last: string) =>
    timeTicks(Date.parse(first), Date.parse(last)).map((tick) => new Date(tick).getUTCHours());

  expect(hours('2026-02-11T09:30:00Z', '2026-02-11T12:00:00Z')).toEqual([10, 11, 12]);
  expect(hours('2026-02-10T12:30:00Z', '2026-02-11T12:00:00Z')).toEqual([18, 0, 6, 12]);
});
