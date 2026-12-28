import { useQuery } from '@tanstack/react-query';
import type { FleetUtilizationAnswer } from '@shared/api/fleetUtilization';
import type { Range } from '@shared/api/range';
import { request } from '@/libs/dal/request';

/** The start of every range's key, so that all of them can be discarded at once. */
export const FLEET_UTILIZATION_KEY = ['fleet-utilization'] as const;

export function useFleetUtilization(range: Range) {
  return useQuery({
    queryKey: [...FLEET_UTILIZATION_KEY, range],
    queryFn: ({ signal }) =>
      request<FleetUtilizationAnswer>(`/fleet/utilization?${new URLSearchParams({ range })}`, {
        signal,
      }),
  });
}
