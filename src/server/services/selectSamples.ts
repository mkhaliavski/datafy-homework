import type { Range } from '../../shared/api/range.ts';
import type { UtilizationSample } from '../../shared/models/volume.ts';

const HOUR_MS = 60 * 60 * 1000;
const RANGE_MS: Record<Range, number> = { '3h': 3 * HOUR_MS, '24h': 24 * HOUR_MS };

/** The samples in the range that ends at `now`, including both of its ends. */
export function selectSamples(
  samples: readonly UtilizationSample[],
  range: Range,
  now: Date,
): UtilizationSample[] {
  const end = now.getTime();
  const start = end - RANGE_MS[range];
  return samples.filter(({ at }) => {
    const time = Date.parse(at);
    return time >= start && time <= end;
  });
}
