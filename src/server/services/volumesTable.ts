import type { VolumesTableAnswer, VolumeTableRow } from '../../shared/api/volumesTable.ts';
import type { Eligibility } from '../../shared/models/volume.ts';
import type { Volume } from '../models/volume.ts';

export function buildVolumesTable(
  volumes: readonly Volume[],
  eligibility?: Eligibility,
): VolumesTableAnswer {
  const withEligibility = (wanted: Eligibility) =>
    volumes.filter((volume) => volume.eligibility === wanted);
  const matching = eligibility ? withEligibility(eligibility) : volumes;

  return {
    rows: matching.map(toRow),
    accountTotal: volumes.length,
    filteredTotal: matching.length,
    viewCounts: {
      all: volumes.length,
      Supported: withEligibility('Supported').length,
      'Pending Setup': withEligibility('Pending Setup').length,
      Unsupported: withEligibility('Unsupported').length,
    },
  };
}

function toRow(volume: Volume): VolumeTableRow {
  return {
    id: volume.id,
    name: volume.name,
    instanceId: volume.instanceId,
    currentSizeGiB: volume.currentSizeGiB,
    utilizationPct: volume.utilizationPct,
    eligibility: volume.eligibility,
    autoscaleStatus: volume.autoscaleStatus,
    reviewed: volume.review.reviewed,
  };
}
