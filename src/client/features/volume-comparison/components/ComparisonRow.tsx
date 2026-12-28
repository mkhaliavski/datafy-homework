import { useTranslation } from 'react-i18next';
import { tv } from 'tailwind-variants/lite';
import { Skeleton } from '@/components/base/Skeleton';
import { type VolumeField, VolumeValue } from '@/components/domain/volumeFields';
import { ROW_LAYOUT } from '@/features/volume-comparison/consts';
import type { Side } from '@/features/volume-comparison/hooks/useComparedVolume';

const row = tv({
  base: `gap-y-1 border-b border-divider py-2.5 last:border-b-0 ${ROW_LAYOUT}`,
  variants: { isDifferent: { true: 'bg-difference', false: '' } },
});

type ComparisonRowProps = {
  name: VolumeField;
  /** From left to right. */
  sides: readonly [Side, Side];
  isDifferent: boolean;
};

export function ComparisonRow({ name, sides, isDifferent }: ComparisonRowProps) {
  const { t } = useTranslation();
  return (
    <div role="row" className={row({ isDifferent })}>
      <div role="rowheader" className="text-secondary max-sm:col-span-2">
        {t(`volume.label.${name}`)}
        {isDifferent && <span className="sr-only"> {t('volumeComparison.different')}</span>}
      </div>
      {sides.map((side, index) => (
        // A flex box, so that icons and badges do not make their row taller.
        <div
          key={index}
          role="cell"
          className="flex min-h-5 min-w-0 items-center font-medium text-table wrap-anywhere"
        >
          {side.status === 'loading' && <Skeleton className="h-5 w-2/3" />}
          {side.status === 'shown' && <VolumeValue name={name} volume={side.volume} />}
        </div>
      ))}
    </div>
  );
}
