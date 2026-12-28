import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/base/Button';
import { COMPARED_VOLUMES } from '@/features/volumes-table/consts';
import type { CompareMode } from '@/features/volumes-table/hooks/useCompareMode';

type CompareControlsProps = {
  mode: CompareMode;
  startButton: Ref<HTMLButtonElement>;
  /** Whether there are volumes to compare. */
  canStart: boolean;
  /** Gets the volumes in the order in which they were ticked. */
  onCompare: (firstId: string, secondId: string) => void;
};

/** Starts compare mode, then shows how many volumes are ticked and how to go on. */
export function CompareControls(props: CompareControlsProps) {
  const { mode, startButton, canStart, onCompare } = props;
  const { t } = useTranslation();
  if (!mode.isOn) {
    return (
      <Button ref={startButton} variant="outline" disabled={!canStart} onClick={mode.start}>
        {t('volumesTable.compare.start')}
      </Button>
    );
  }
  const [firstId, secondId] = mode.tickedIds;
  const isComplete = firstId !== undefined && secondId !== undefined;
  return (
    <>
      <p role="status" className="text-secondary">
        {t('volumesTable.compare.ticked', { ticked: mode.tickedIds.length, limit: COMPARED_VOLUMES })}
      </p>
      {/* The button that had the focus was replaced by this one. */}
      <Button autoFocus variant="outline" onClick={mode.end}>
        {t('volumesTable.compare.cancel')}
      </Button>
      <Button disabled={!isComplete} onClick={() => isComplete && onCompare(firstId, secondId)}>
        {t('volumesTable.compare.submit')}
      </Button>
    </>
  );
}
