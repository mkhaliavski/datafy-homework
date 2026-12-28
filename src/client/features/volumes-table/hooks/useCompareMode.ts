import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { COMPARED_VOLUMES } from '@/features/volumes-table/consts';

/** What a row needs to know about its checkbox. */
export type RowSelection = {
  isTicked: boolean;
  /** Enough other volumes are ticked. */
  isDisabled: boolean;
  onToggle: () => void;
};

/**
 * Picking the volumes to compare. Holds only their IDs, in the order of ticking, because the filter can
 * hide a ticked volume. `onEnded` is called once the controls of compare mode are gone.
 */
export function useCompareMode(onEnded: () => void) {
  const [tickedIds, setTickedIds] = useState<readonly string[] | null>(null);
  const hasEnded = useRef(false);
  const isOn = tickedIds !== null;

  const handleEnded = useEffectEvent(onEnded);
  useEffect(() => {
    if (isOn || !hasEnded.current) return;
    hasEnded.current = false;
    handleEnded();
  }, [isOn]);

  function end() {
    // A crash may have ended it already.
    if (!isOn) return onEnded();
    hasEnded.current = true;
    setTickedIds(null);
  }

  function toggle(id: string) {
    setTickedIds((ids) => {
      if (ids?.includes(id)) return ids.filter((other) => other !== id);
      return ids && ids.length < COMPARED_VOLUMES ? [...ids, id] : ids;
    });
  }

  /** Undefined outside compare mode, when rows have no checkbox. */
  function getSelection(id: string): RowSelection | undefined {
    if (!tickedIds) return undefined;
    const isTicked = tickedIds.includes(id);
    return {
      isTicked,
      isDisabled: !isTicked && tickedIds.length >= COMPARED_VOLUMES,
      onToggle: () => toggle(id),
    };
  }

  return {
    isOn,
    tickedIds: tickedIds ?? [],
    start: () => setTickedIds([]),
    end,
    getSelection,
  };
}

export type CompareMode = ReturnType<typeof useCompareMode>;
