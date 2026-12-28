import { useTranslation } from 'react-i18next';
import type { VolumeDetails } from '@shared/models/volume';
import { Skeleton } from '@/components/base/Skeleton';
import { type VolumeField, VolumeValue } from '@/components/domain/volumeFields';
import { DetailRow } from './DetailRow';

/** In screen order. */
const ROWS: readonly VolumeField[] = [
  'volumeId',
  'instanceId',
  'region',
  'volumeType',
  'state',
  'lastAttached',
  'utilization',
  'used',
  'currentSize',
  'originalSize',
  'iops',
  'throughput',
  'cluster',
  'nodeGroup',
  'eligibility',
  'autoscaleStatus',
  'reviewStatus',
];

/** `volume` is undefined while its values should be skeletons. */
export function VolumeDetailRows({ volume }: { volume: VolumeDetails | undefined }) {
  const { t } = useTranslation();
  return (
    <dl>
      {ROWS.map((name) => (
        <DetailRow key={name} label={t(`volume.label.${name}`)}>
          {volume === undefined ? (
            <Skeleton className="h-5 w-2/3" />
          ) : (
            <VolumeValue name={name} volume={volume} />
          )}
        </DetailRow>
      ))}
    </dl>
  );
}
