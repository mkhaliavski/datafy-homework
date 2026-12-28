import { useQuery } from '@tanstack/react-query';
import type { VolumesTableAnswer, VolumeView } from '@shared/api/volumesTable';
import { request } from '@/libs/dal/request';

/** The start of every view's key, so that all of them can be discarded or refreshed at once. */
export const VOLUMES_TABLE_KEY = ['volumes-table'] as const;

export function useVolumesTable(view: VolumeView) {
  const filter = view === 'all' ? '' : `?${new URLSearchParams({ eligibility: view })}`;
  return useQuery({
    queryKey: [...VOLUMES_TABLE_KEY, view],
    queryFn: ({ signal }) => request<VolumesTableAnswer>(`/volumes${filter}`, { signal }),
  });
}
