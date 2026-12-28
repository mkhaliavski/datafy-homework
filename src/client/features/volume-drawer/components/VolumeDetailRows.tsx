import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import type { VolumeDetails } from '@shared/models/volume';
import { Badge } from '@/components/base/Badge';
import { Skeleton } from '@/components/base/Skeleton';
import { ValueWithUnit } from '@/components/base/ValueWithUnit';
import { AutoscaleStatus } from '@/components/domain/AutoscaleStatus';
import { EligibilityBadge } from '@/components/domain/EligibilityBadge';
import { ReviewStatus } from '@/components/domain/ReviewStatus';
import { formatDate, formatNumber, formatPercent } from '@/libs/format/format';
import { DetailRow } from './DetailRow';

const knownStateSchema = z.enum(['in-use', 'available']);

/** `volume` is undefined while its values should be skeletons. */
export function VolumeDetailRows({ volume }: { volume: VolumeDetails | undefined }) {
  const { t } = useTranslation();

  function getState(state: string): string {
    const known = knownStateSchema.safeParse(state).data;
    return known ? t(`volumeDrawer.state.${known}`) : state;
  }

  // In screen order. A null value is a missing one.
  const rows: [label: string, getValue: (volume: VolumeDetails) => ReactNode][] = [
    [t('volumeDrawer.label.volumeId'), ({ id }) => id],
    [
      t('volumeDrawer.label.instanceId'),
      ({ instanceId }) => instanceId && <Badge tone="blue">{instanceId}</Badge>,
    ],
    [t('volumeDrawer.label.region'), ({ region }) => region],
    [t('volumeDrawer.label.volumeType'), ({ volumeType }) => volumeType],
    [t('volumeDrawer.label.state'), ({ state }) => getState(state)],
    [
      t('volumeDrawer.label.lastAttached'),
      ({ lastAttached }) => lastAttached && formatDate(new Date(lastAttached)),
    ],
    [
      t('volumeDrawer.label.utilization'),
      ({ utilizationPct }) => (utilizationPct === null ? null : formatPercent(utilizationPct)),
    ],
    [
      t('volumeDrawer.label.used'),
      ({ usedGiB }) => <ValueWithUnit value={usedGiB} unit="GiB" />,
    ],
    [
      t('volumeDrawer.label.currentSize'),
      ({ currentSizeGiB }) => <ValueWithUnit value={currentSizeGiB} unit="GiB" />,
    ],
    [
      t('volumeDrawer.label.originalSize'),
      ({ originalSizeGiB }) => <ValueWithUnit value={originalSizeGiB} unit="GiB" />,
    ],
    [t('volumeDrawer.label.iops'), ({ iops }) => formatNumber(iops)],
    [
      t('volumeDrawer.label.throughput'),
      ({ throughputMiBps }) => formatNumber(throughputMiBps),
    ],
    [t('volumeDrawer.label.cluster'), ({ cluster }) => cluster],
    [t('volumeDrawer.label.nodeGroup'), ({ nodeGroup }) => nodeGroup],
    [
      t('volumeDrawer.label.eligibility'),
      ({ eligibility }) => <EligibilityBadge eligibility={eligibility} />,
    ],
    [
      t('volumeDrawer.label.autoscaleStatus'),
      ({ autoscaleStatus }) => <AutoscaleStatus status={autoscaleStatus} />,
    ],
    [
      t('volumeDrawer.label.reviewStatus'),
      ({ review }) => <ReviewStatus isReviewed={review.reviewed} />,
    ],
  ];

  return (
    <dl>
      {rows.map(([label, getValue]) => (
        <DetailRow key={label} label={label}>
          {volume === undefined ? (
            <Skeleton className="h-5 w-2/3" />
          ) : (
            (getValue(volume) ?? t('common.notAvailable'))
          )}
        </DetailRow>
      ))}
    </dl>
  );
}
