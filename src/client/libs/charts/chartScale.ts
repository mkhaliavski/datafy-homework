const HOUR_MS = 60 * 60 * 1000;

export type ChartUnit = '%' | 'GiB';

/**
 * Percentages always run from 0 to 100. Amounts start at 0 and end at a round number above the
 * highest value, because a scale fitted to the data makes a small change look like a surge. There are
 * at most four labels, because the charts are low.
 */
export function valueTicks(values: readonly number[], unit: ChartUnit): number[] {
  if (unit === '%') return [0, 50, 100];
  const highest = values.reduce((a, b) => Math.max(a, b), 0);
  const step = roundStep(highest / 2);
  const count = Math.floor(highest / step) + 1;
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

/** The smallest of 1, 2, 2.5, 5 or 10 times a power of ten that is at least `minimum`. */
function roundStep(minimum: number): number {
  if (minimum <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(minimum));
  return ([1, 2, 2.5, 5].find((factor) => factor * power >= minimum) ?? 10) * power;
}

/** Whole UTC hours: every hour for data spanning up to 3 hours, every 6 hours for more. */
export function timeTicks(first: number, last: number): number[] {
  const step = last - first <= 3 * HOUR_MS ? HOUR_MS : 6 * HOUR_MS;
  const start = Math.ceil(first / step) * step;
  const ticks: number[] = [];
  for (let tick = start; tick <= last; tick += step) ticks.push(tick);
  return ticks;
}
