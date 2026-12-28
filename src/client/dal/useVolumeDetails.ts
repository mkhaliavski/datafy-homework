import { useQuery } from '@tanstack/react-query';
import { VOLUME_NOT_FOUND } from '@shared/api/apiError';
import type { VolumeDetails } from '@shared/models/volume';
import { ApiError, request } from '@/libs/dal/request';

export function getVolumeDetailsKey(volumeId: string) {
  return ['volume-details', volumeId] as const;
}

export function useVolumeDetails(volumeId: string) {
  return useQuery({
    queryKey: getVolumeDetailsKey(volumeId),
    queryFn: ({ signal }) =>
      request<VolumeDetails>(`/volumes/${encodeURIComponent(volumeId)}`, { signal }),
  });
}

/** Whether a request about a volume failed because the volume does not exist. */
export function isVolumeNotFound(error: Error | null): boolean {
  return error instanceof ApiError && error.code === VOLUME_NOT_FOUND;
}
