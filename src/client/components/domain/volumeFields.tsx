import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import type { VolumeDetails } from '@shared/models/volume';
import { Badge } from '@/components/base/Badge';
import { ValueWithUnit } from '@/components/base/ValueWithUnit';
import { formatDate, formatNumber, formatPercent } from '@/libs/format/format';
import { AutoscaleStatus } from './AutoscaleStatus';
import { EligibilityBadge } from './EligibilityBadge';
import { ReviewStatus } from './ReviewStatus';

const knownStateSchema = z.enum(['in-use', 'available']);

function getState(state: string, t: TFunction): string {
  const known = knownStateSchema.safeParse(state).data;
  return known ? t(`volume.state.${known}`) : state;
}

const formatGiB = (value: number | null) => (value === null ? null : `${formatNumber(value)} GiB`);

type Field = {
  /** The value as the page shows it, or null when it is missing. */
  getText: (volume: VolumeDetails, t: TFunction) => string | null;
  /** For a value that is more than its text. Not called when the value is missing. */
  draw?: (volume: VolumeDetails) => ReactNode;
};

/** The names are also the keys of the labels in `en.json`. */
const FIELDS = {
  volumeId: { getText: ({ id }) => id },
  instanceId: {
    getText: ({ instanceId }) => instanceId,
    draw: ({ instanceId }) => instanceId && <Badge tone="blue">{instanceId}</Badge>,
  },
  region: { getText: ({ region }) => region },
  volumeType: { getText: ({ volumeType }) => volumeType },
  state: { getText: ({ state }, t) => getState(state, t) },
  lastAttached: {
    getText: ({ lastAttached }) => lastAttached && formatDate(new Date(lastAttached)),
  },
  utilization: {
    getText: ({ utilizationPct }) => (utilizationPct === null ? null : formatPercent(utilizationPct)),
  },
  used: {
    getText: ({ usedGiB }) => formatGiB(usedGiB),
    draw: ({ usedGiB }) => <ValueWithUnit value={usedGiB} unit="GiB" />,
  },
  currentSize: {
    getText: ({ currentSizeGiB }) => formatGiB(currentSizeGiB),
    draw: ({ currentSizeGiB }) => <ValueWithUnit value={currentSizeGiB} unit="GiB" />,
  },
  originalSize: {
    getText: ({ originalSizeGiB }) => formatGiB(originalSizeGiB),
    draw: ({ originalSizeGiB }) => <ValueWithUnit value={originalSizeGiB} unit="GiB" />,
  },
  iops: { getText: ({ iops }) => formatNumber(iops) },
  throughput: { getText: ({ throughputMiBps }) => formatNumber(throughputMiBps) },
  cluster: { getText: ({ cluster }) => cluster },
  nodeGroup: { getText: ({ nodeGroup }) => nodeGroup },
  eligibility: {
    getText: ({ eligibility }) => eligibility,
    draw: ({ eligibility }) => <EligibilityBadge eligibility={eligibility} />,
  },
  autoscaleStatus: {
    getText: ({ autoscaleStatus }) => autoscaleStatus,
    draw: ({ autoscaleStatus }) => <AutoscaleStatus status={autoscaleStatus} />,
  },
  reviewStatus: {
    getText: ({ review }, t) => t(`reviewStatus.${review.reviewed ? 'reviewed' : 'needsReview'}`),
    draw: ({ review }) => <ReviewStatus isReviewed={review.reviewed} />,
  },
} satisfies Record<string, Field>;

export type VolumeField = keyof typeof FIELDS;

/** Whether the two volumes both have a value, and show it differently. */
export function isShownDifferently(
  name: VolumeField,
  first: VolumeDetails,
  second: VolumeDetails,
  t: TFunction,
): boolean {
  const { getText }: Field = FIELDS[name];
  const texts = [getText(first, t), getText(second, t)];
  return !texts.includes(null) && texts[0] !== texts[1];
}

/** One value of a volume, drawn the same wherever its details are listed. */
export function VolumeValue({ name, volume }: { name: VolumeField; volume: VolumeDetails }) {
  const { t } = useTranslation();
  const { getText, draw }: Field = FIELDS[name];
  const text = getText(volume, t);
  if (text === null) return t('common.notAvailable');
  return draw ? draw(volume) : text;
}
