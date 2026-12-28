import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useTranslation } from 'react-i18next';
import { Drawer } from '@/components/base/Drawer';
import { ErrorTile } from '@/components/base/ErrorTile';
import { getVolumeDetailsKey } from '@/dal/useVolumeDetails';
import { getVolumeUtilizationKey } from '@/dal/useVolumeUtilization';
import { ReviewFooter } from './components/ReviewFooter';
import { VolumeContent } from './components/VolumeContent';
import { VolumeName } from './components/VolumeName';
import { useReviewForm } from './hooks/useReviewForm';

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
  const [hasCrashed, setHasCrashed] = useState(false);
  const [isReviewNew, setIsReviewNew] = useState(false);
  const form = useReviewForm({ volumeId, isOpen, onSaved: () => setIsReviewNew(true) });
  const handleReviewShown = useCallback(() => setIsReviewNew(false), []);

  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    // Every opening starts with new content. At closing nothing may change until it has slid out.
    if (isOpen) {
      setHasCrashed(false);
      setIsReviewNew(false);
    }
  }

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
      footer={
        volumeId !== null && !hasCrashed && <ReviewFooter volumeId={volumeId} form={form} />
      }
      isCloseBlocked={form.isSaving}
      onClose={onClose}
      returnFocus={returnFocus}
    >
      {volumeId !== null && (
        <ErrorBoundary
          onError={() => setHasCrashed(true)}
          onReset={() => {
            discardData(volumeId);
            setHasCrashed(false);
          }}
          fallbackRender={({ resetErrorBoundary }) => (
            <ErrorTile message={t('common.crash')} onRetry={() => resetErrorBoundary()} />
          )}
        >
          <VolumeContent
            volumeId={volumeId}
            isReviewNew={isReviewNew}
            onReviewShown={handleReviewShown}
          />
        </ErrorBoundary>
      )}
    </Drawer>
  );
}
