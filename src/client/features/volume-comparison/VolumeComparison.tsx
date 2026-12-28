import { useQueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from 'react-error-boundary';
import { useTranslation } from 'react-i18next';
import { ErrorTile } from '@/components/base/ErrorTile';
import { Modal } from '@/components/base/Modal';
import { getVolumeDetailsKey } from '@/dal/useVolumeDetails';
import { ComparisonContent } from './components/ComparisonContent';

type VolumeComparisonProps = {
  /** From left to right. Null until the first comparison. Keep the last ones after closing. */
  volumeIds: readonly [string, string] | null;
  isOpen: boolean;
  onClose: () => void;
  /** Moves the focus back to the page. */
  returnFocus: () => void;
};

export function VolumeComparison(props: VolumeComparisonProps) {
  const { volumeIds, isOpen, onClose, returnFocus } = props;
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return (
    <Modal
      isOpen={isOpen}
      title={t('volumeComparison.title')}
      onClose={onClose}
      returnFocus={returnFocus}
    >
      {volumeIds && (
        <ErrorBoundary
          onReset={() => {
            for (const id of volumeIds) {
              queryClient.removeQueries({ queryKey: getVolumeDetailsKey(id) });
            }
          }}
          fallbackRender={({ resetErrorBoundary }) => (
            <ErrorTile message={t('common.crash')} onRetry={() => resetErrorBoundary()} />
          )}
        >
          <ComparisonContent leftId={volumeIds[0]} rightId={volumeIds[1]} />
        </ErrorBoundary>
      )}
    </Modal>
  );
}
