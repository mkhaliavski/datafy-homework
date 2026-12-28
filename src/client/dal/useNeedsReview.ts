import { useQuery } from '@tanstack/react-query';
import type { VolumeCount } from '@shared/api/stats';
import { request } from '@/libs/dal/request';

export const NEEDS_REVIEW_KEY = ['stats', 'needs-review'] as const;

export function useNeedsReview() {
  return useQuery({
    queryKey: NEEDS_REVIEW_KEY,
    queryFn: ({ signal }) => request<VolumeCount>('/stats/needs-review', { signal }),
  });
}
