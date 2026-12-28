import { VolumeName as Name } from '@/components/domain/VolumeName';
import { useVolumeDetails } from '@/dal/useVolumeDetails';

/** The line under the drawer's title. It keeps its height while there is nothing to show. */
export function VolumeName({ volumeId }: { volumeId: string }) {
  const query = useVolumeDetails(volumeId);
  const hasFailed = query.isError && !query.isFetching;
  return (
    <div className="mt-1 min-h-5 text-sm wrap-anywhere">
      {/* Outside every error boundary of the drawer, so a malformed answer must not crash it. */}
      {!hasFailed && <Name name={query.isError ? undefined : query.data?.name} />}
    </div>
  );
}
