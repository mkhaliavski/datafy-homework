import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_RANGE, type Range } from '@shared/api/range';
import { ErrorTile } from '@/components/base/ErrorTile';
import { UtilizationSection } from '@/components/domain/UtilizationSection';
import { isVolumeNotFound } from '@/dal/useVolumeDetails';
import { useVolumeUtilization } from '@/dal/useVolumeUtilization';

export function VolumeChartsContent({ volumeId }: { volumeId: string }) {
  const { t } = useTranslation();
  const [range, setRange] = useState<Range>(DEFAULT_RANGE);
  const query = useVolumeUtilization(volumeId, range);
  // The details get the same answer and then replace everything, but theirs may arrive later.
  if (isVolumeNotFound(query.error)) return <ErrorTile message={t('volumeDrawer.notFound')} />;

  // After a failed refresh the old data still exists, but must not be shown.
  const answer = query.isError ? undefined : query.data;
  return (
    <UtilizationSection
      layout="stacked"
      // Not `answer?.samples`: a malformed `null` must crash into the boundary, not load forever.
      samples={answer === undefined ? undefined : answer.samples}
      hasFailed={query.isError && !query.isFetching}
      onRetry={() => void query.refetch()}
      range={range}
      onRangeChange={setRange}
    />
  );
}
