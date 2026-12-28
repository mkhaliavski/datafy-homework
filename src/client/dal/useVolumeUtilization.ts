import { useQuery } from '@tanstack/react-query';
import type { Range } from '@shared/api/range';
import type { VolumeUtilizationAnswer } from '@shared/api/volumeUtilization';
import { request } from '@/libs/dal/request';

/** The start of every range's key, so that all of one volume's can be discarded at once. */
export function getVolumeUtilizationKey(volumeId: string) {
  return ['volume-utilization', volumeId] as const;
}

export function useVolumeUtilization(volumeId: string, range: Range) {
  return useQuery({
    queryKey: [...getVolumeUtilizationKey(volumeId), range],
    queryFn: ({ signal }) =>
      request<VolumeUtilizationAnswer>(
        `/volumes/${encodeURIComponent(volumeId)}/utilization?${new URLSearchParams({ range })}`,
        { signal },
      ),
  });
}
