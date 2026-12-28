import { useQueryClient } from '@tanstack/react-query';
import type { Ref } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useTranslation } from 'react-i18next';
import { ErrorTile } from '@/components/base/ErrorTile';
import { VOLUMES_TABLE_KEY } from '@/dal/useVolumesTable';
import { VolumesTableContent } from './components/VolumesTableContent';

export type VolumesTableHandle = {
  /** Focuses the volume's link, or the whole section if the volume is not listed. */
  focusVolume: (id: string) => void;
  /** Also focuses the button that starts it again. */
  endCompareMode: () => void;
};

type VolumesTableProps = {
  ref: Ref<VolumesTableHandle>;
  onOpenVolume: (id: string) => void;
  /** Two volumes were picked, in this order. */
  onCompare: (firstId: string, secondId: string) => void;
};

export function VolumesTable({ ref, onOpenVolume, onCompare }: VolumesTableProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return (
    <ErrorBoundary
      onReset={() => queryClient.removeQueries({ queryKey: VOLUMES_TABLE_KEY })}
      fallbackRender={({ resetErrorBoundary }) => (
        <ErrorTile message={t('common.crash')} onRetry={() => resetErrorBoundary()} />
      )}
    >
      <VolumesTableContent ref={ref} onOpenVolume={onOpenVolume} onCompare={onCompare} />
    </ErrorBoundary>
  );
}
