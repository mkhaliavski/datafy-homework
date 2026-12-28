import { useQueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from 'react-error-boundary';
import { useTranslation } from 'react-i18next';
import { Drawer } from '@/components/base/Drawer';
import { ErrorTile } from '@/components/base/ErrorTile';
import { getVolumeDetailsKey } from '@/dal/useVolumeDetails';
import { getVolumeUtilizationKey } from '@/dal/useVolumeUtilization';
import { VolumeContent } from './components/VolumeContent';
import { VolumeName } from './components/VolumeName';

type VolumeDrawerProps = {
  /** Null until the first volume is opened. Keep the last one while the drawer slides out. */
  volumeId: string | null;
  isOpen: boolean;
  onClose: () => void;
  /** Moves the focus back to the page. */
  returnFocus: () => void;
};

export function VolumeDrawer({ volumeId, isOpen, onClose, returnFocus }: VolumeDrawerProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  function discardData(id: string) {
    // Not removed: the Name tag still listens to the details, and would not see their replacement.
    void queryClient.resetQueries({ queryKey: getVolumeDetailsKey(id) });
    queryClient.removeQueries({ queryKey: getVolumeUtilizationKey(id) });
  }

  return (
    <Drawer
      isOpen={isOpen}
      title={volumeId}
      subtitle={volumeId !== null && <VolumeName volumeId={volumeId} />}
      onClose={onClose}
      returnFocus={returnFocus}
    >
      {volumeId !== null && (
        <ErrorBoundary
          onReset={() => discardData(volumeId)}
          fallbackRender={({ resetErrorBoundary }) => (
            <ErrorTile message={t('common.crash')} onRetry={() => resetErrorBoundary()} />
          )}
        >
          <VolumeContent volumeId={volumeId} />
        </ErrorBoundary>
      )}
    </Drawer>
  );
}
