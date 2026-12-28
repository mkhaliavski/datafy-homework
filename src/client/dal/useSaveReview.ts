import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { SaveReviewBody } from '@shared/api/saveReview';
import type { VolumeDetails } from '@shared/models/volume';
import { request } from '@/libs/dal/request';
import { NEEDS_REVIEW_KEY } from './useNeedsReview';
import { getVolumeDetailsKey } from './useVolumeDetails';
import { VOLUMES_TABLE_KEY } from './useVolumesTable';

type SaveReviewVariables = { volumeId: string; body: SaveReviewBody };

/** Saves a volume's review, then updates everything on the page that shows it. */
export function useSaveReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ volumeId, body }: SaveReviewVariables) =>
      request<VolumeDetails>(`/volumes/${encodeURIComponent(volumeId)}/review`, {
        method: 'POST',
        body,
      }),
    onSuccess: async (details, { volumeId }) => {
      const detailsKey = getVolumeDetailsKey(volumeId);
      // A refresh that started before the save would bring back the volume without its review.
      await queryClient.cancelQueries({ queryKey: detailsKey });
      queryClient.setQueryData(detailsKey, details);
      for (const queryKey of [detailsKey, NEEDS_REVIEW_KEY, VOLUMES_TABLE_KEY]) {
        void queryClient.invalidateQueries({ queryKey, refetchType: 'all' });
      }
    },
  });
}
