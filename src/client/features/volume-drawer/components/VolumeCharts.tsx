import { useQueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from 'react-error-boundary';
import { useTranslation } from 'react-i18next';
import { ErrorTile } from '@/components/base/ErrorTile';
import { getVolumeUtilizationKey } from '@/dal/useVolumeUtilization';
import { VolumeChartsContent } from './VolumeChartsContent';

export function VolumeCharts({ volumeId }: { volumeId: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return (
    <ErrorBoundary
      onReset={() => queryClient.removeQueries({ queryKey: getVolumeUtilizationKey(volumeId) })}
      fallbackRender={({ resetErrorBoundary }) => (
        <ErrorTile message={t('common.crash')} onRetry={() => resetErrorBoundary()} />
      )}
    >
      <VolumeChartsContent volumeId={volumeId} />
    </ErrorBoundary>
  );
}
