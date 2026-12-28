import { ErrorBoundary } from 'react-error-boundary';
import { useVolumeDetails } from '@/dal/useVolumeDetails';
import type { ReviewFormState } from '@/features/volume-drawer/hooks/useReviewForm';
import { ReviewForm } from './ReviewForm';

type ReviewFooterProps = { volumeId: string; form: ReviewFormState };

/**
 * The form, if the volume needs a review. A crash shows nothing here: the same malformed answer
 * crashes the content too, which has the message and the Retry button.
 */
export function ReviewFooter({ volumeId, form }: ReviewFooterProps) {
  return (
    <ErrorBoundary fallback={null}>
      <FormIfNeeded volumeId={volumeId} form={form} />
    </ErrorBoundary>
  );
}

function FormIfNeeded({ volumeId, form }: ReviewFooterProps) {
  const query = useVolumeDetails(volumeId);
  // After a failed refresh the old data still exists, but must not be used.
  if (query.isError || query.data === undefined || query.data.review.reviewed) return null;
  return <ReviewForm form={form} />;
}
