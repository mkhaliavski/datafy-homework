import { useTranslation } from 'react-i18next';
import { isShownDifferently } from '@/components/domain/volumeFields';
import { COMPARED_FIELDS, ROW_LAYOUT } from '@/features/volume-comparison/consts';
import { useComparedVolume } from '@/features/volume-comparison/hooks/useComparedVolume';
import { ComparisonRow } from './ComparisonRow';
import { VolumeHeader } from './VolumeHeader';

/** Everything below the title. Built from ARIA roles, because its rows change their layout. */
export function ComparisonContent({ leftId, rightId }: { leftId: string; rightId: string }) {
  const { t } = useTranslation();
  const left = useComparedVolume(leftId);
  const right = useComparedVolume(rightId);

  const differing = COMPARED_FIELDS.filter(
    (name) =>
      left.status === 'shown' &&
      right.status === 'shown' &&
      isShownDifferently(name, left.volume, right.volume, t),
  );
  return (
    <div role="table" aria-label={t('volumeComparison.title')}>
      <div
        role="row"
        className={`sticky top-0 z-1 border-b border-shell bg-surface py-3 ${ROW_LAYOUT}`}
      >
        <div role="cell" className="self-end text-xs text-secondary max-sm:col-span-2 max-sm:pb-2">
          {differing.length > 0 && t('volumeComparison.differ')}
        </div>
        <VolumeHeader volumeId={leftId} side={left} />
        <VolumeHeader volumeId={rightId} side={right} />
      </div>
      {COMPARED_FIELDS.map((name) => (
        <ComparisonRow
          key={name}
          name={name}
          sides={[left, right]}
          isDifferent={differing.includes(name)}
        />
      ))}
    </div>
  );
}
