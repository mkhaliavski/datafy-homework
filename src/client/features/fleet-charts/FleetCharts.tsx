import { useQueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from 'react-error-boundary';
import { useTranslation } from 'react-i18next';
import { ErrorTile } from '@/components/base/ErrorTile';
import { FLEET_UTILIZATION_KEY } from '@/dal/useFleetUtilization';
import { FleetChartsContent } from './components/FleetChartsContent';

export function FleetCharts() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return (
    <ErrorBoundary
      onReset={() => queryClient.removeQueries({ queryKey: FLEET_UTILIZATION_KEY })}
      fallbackRender={({ resetErrorBoundary }) => (
        <ErrorTile message={t('common.crash')} onRetry={() => resetErrorBoundary()} />
      )}
    >
      <FleetChartsContent />
    </ErrorBoundary>
  );
}
