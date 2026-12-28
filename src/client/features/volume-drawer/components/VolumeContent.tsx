import { useTranslation } from 'react-i18next';
import { ErrorTile } from '@/components/base/ErrorTile';
import { isVolumeNotFound, useVolumeDetails } from '@/dal/useVolumeDetails';
import { EligibilityNotes } from './EligibilityNotes';
import { SavedReview } from './SavedReview';
import { VolumeCharts } from './VolumeCharts';
import { VolumeDetailRows } from './VolumeDetailRows';
import { VolumeTags } from './VolumeTags';

type VolumeContentProps = {
  volumeId: string;
  /** Whether the review was saved a moment ago. `onReviewShown` is called once it has the focus. */
  isReviewNew: boolean;
  onReviewShown: () => void;
};

/** Everything below the title. */
export function VolumeContent({ volumeId, isReviewNew, onReviewShown }: VolumeContentProps) {
  const { t } = useTranslation();
  const query = useVolumeDetails(volumeId);
  if (isVolumeNotFound(query.error)) return <ErrorTile message={t('volumeDrawer.notFound')} />;

  // After a failed refresh the old data still exists, but must not be shown.
  const volume = query.isError ? undefined : query.data;
  const hasFailed = query.isError && !query.isFetching;
  return (
    <div className="flex flex-col gap-8">
      {hasFailed ? (
        <ErrorTile message={t('volumeDrawer.loadError')} onRetry={() => void query.refetch()} />
      ) : (
        <>
          <VolumeDetailRows volume={volume} />
          <EligibilityNotes notes={volume === undefined ? undefined : volume.eligibilityNotes} />
          <VolumeTags tags={volume === undefined ? undefined : volume.tags} />
        </>
      )}
      <VolumeCharts volumeId={volumeId} />
      {volume?.review.reviewed && (
        <SavedReview review={volume.review} isNew={isReviewNew} onShown={onReviewShown} />
      )}
    </div>
  );
}
