import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/base/Skeleton';
import { useVolumeDetails } from '@/dal/useVolumeDetails';

/** The line under the drawer's title. It keeps its height while there is nothing to show. */
export function VolumeName({ volumeId }: { volumeId: string }) {
  return (
    <div className="mt-1 min-h-5 text-sm wrap-anywhere">
      <Name volumeId={volumeId} />
    </div>
  );
}

function Name({ volumeId }: { volumeId: string }) {
  const { t } = useTranslation();
  const query = useVolumeDetails(volumeId);
  if (query.isError && !query.isFetching) return null;
  if (query.isError || query.data === undefined) return <Skeleton className="h-5 w-1/2" />;
  // Outside every error boundary of the drawer, so a malformed answer must not crash it.
  const name = query.data?.name;
  if (name === null) return <span className="text-secondary">{t('common.noNameTag')}</span>;
  return name;
}
