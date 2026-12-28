import type { VolumeDetails } from '@shared/models/volume';
import { isVolumeNotFound, useVolumeDetails } from '@/dal/useVolumeDetails';

/** What one side of the comparison shows. */
export type Side =
  | { status: 'loading' | 'notFound' }
  | { status: 'failed'; retry: () => void }
  | { status: 'shown'; volume: VolumeDetails };

export function useComparedVolume(volumeId: string): Side {
  const query = useVolumeDetails(volumeId);
  if (isVolumeNotFound(query.error)) return { status: 'notFound' };
  if (query.isError && !query.isFetching) {
    return { status: 'failed', retry: () => void query.refetch() };
  }
  // After a failed refresh the old data still exists, but must not be shown.
  if (query.isError || query.data === undefined) return { status: 'loading' };
  return { status: 'shown', volume: query.data };
}
