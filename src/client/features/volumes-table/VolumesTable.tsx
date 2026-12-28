import { useQueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from 'react-error-boundary';
import { useTranslation } from 'react-i18next';
import { ErrorTile } from '@/components/base/ErrorTile';
import { VOLUMES_TABLE_KEY } from '@/dal/useVolumesTable';
import { VolumesTableContent } from './components/VolumesTableContent';

type VolumesTableProps = {
  onOpenVolume: (id: string) => void;
};

export function VolumesTable({ onOpenVolume }: VolumesTableProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return (
    <ErrorBoundary
      onReset={() => queryClient.removeQueries({ queryKey: VOLUMES_TABLE_KEY })}
      fallbackRender={({ resetErrorBoundary }) => (
        <ErrorTile message={t('common.crash')} onRetry={() => resetErrorBoundary()} />
      )}
    >
      <VolumesTableContent onOpenVolume={onOpenVolume} />
    </ErrorBoundary>
  );
}
