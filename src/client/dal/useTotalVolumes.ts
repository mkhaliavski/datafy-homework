import { useQuery } from '@tanstack/react-query';
import type { VolumeCount } from '@shared/api/stats';
import { request } from '@/libs/dal/request';

export const TOTAL_VOLUMES_KEY = ['stats', 'total-volumes'] as const;

export function useTotalVolumes() {
  return useQuery({
    queryKey: TOTAL_VOLUMES_KEY,
    queryFn: ({ signal }) => request<VolumeCount>('/stats/total-volumes', { signal }),
  });
}
