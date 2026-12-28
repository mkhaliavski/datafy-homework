import { useTranslation } from 'react-i18next';
import { ErrorTile } from '@/components/base/ErrorTile';
import { VolumeName } from '@/components/domain/VolumeName';
import type { Side } from '@/features/volume-comparison/hooks/useComparedVolume';

/** Which volume a column shows, or why it shows nothing. */
export function VolumeHeader({ volumeId, side }: { volumeId: string; side: Side }) {
  const { t } = useTranslation();
  return (
    <div role="columnheader" className="wrap-anywhere">
      <p className="font-medium">{volumeId}</p>
      <div className="mt-1 min-h-5">
        {side.status === 'notFound' && <ErrorTile isCompact message={t('volume.notFound')} />}
        {side.status === 'failed' && (
          <ErrorTile isCompact message={t('volume.loadError')} onRetry={side.retry} />
        )}
        {side.status === 'loading' && <VolumeName name={undefined} />}
        {side.status === 'shown' && <VolumeName name={side.volume.name} />}
      </div>
    </div>
  );
}
