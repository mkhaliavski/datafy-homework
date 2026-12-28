import type { FleetUtilizationAnswer } from '../../shared/api/fleetUtilization.ts';
import type { Range } from '../../shared/api/range.ts';
import type { UtilizationSample } from '../../shared/models/volume.ts';
import type { Volume } from '../models/volume.ts';
import { selectSamples } from './selectSamples.ts';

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
