import type { FleetUtilizationAnswer } from '../../shared/api/fleetUtilization.ts';
import type { Range } from '../../shared/api/range.ts';
import type { UtilizationSample } from '../../shared/models/volume.ts';
import type { Volume } from '../models/volume.ts';

const HOUR_MS = 60 * 60 * 1000;
const RANGE_MS: Record<Range, number> = { '3h': 3 * HOUR_MS, '24h': 24 * HOUR_MS };

export function buildFleetUtilization(
  volumes: readonly Volume[],
  range: Range,
  now: Date,
): FleetUtilizationAnswer {
  const histories = volumes
    .map((volume) => selectSamples(volume.utilizationHistory, range, now))
    .filter((samples) => samples.length > 0);
  const byTime = Map.groupBy(histories.flat(), (sample) => Date.parse(sample.at));

  return {
    points: [...byTime]
      .sort(([a], [b]) => a - b)
      .map(([time, samples]) => combineSamples(time, samples)),
    coveredVolumes: histories.length,
    totalVolumes: volumes.length,
  };
}

/** The samples in the range that ends at `now`, including both of its ends. */
function selectSamples(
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

function combineSamples(time: number, samples: readonly UtilizationSample[]): UtilizationSample {
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  return {
    at: new Date(time).toISOString(),
    utilizationPct: roundToDecimal(
      sum(samples.map((sample) => sample.utilizationPct)) / samples.length,
    ),
    usedGiB: roundToDecimal(sum(samples.map((sample) => sample.usedGiB))),
  };
}

function roundToDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}
