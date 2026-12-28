import { ListFilter } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
import type { VolumesTableAnswer, VolumeView } from '@shared/api/volumesTable';
import { eligibilitySchema } from '@shared/models/volume';
import { Button } from '@/components/base/Button';
import { Select } from '@/components/base/Select';
import { formatNumber } from '@/libs/format/format';

const VIEWS: readonly VolumeView[] = ['all', ...eligibilitySchema.options];

type VolumesToolbarProps = PropsWithChildren<{
  view: VolumeView;
  onViewChange: (view: VolumeView) => void;
  /** Undefined while they are not known. */
  totals: VolumesTableAnswer['totals'] | undefined;
}>;

/** The children stand to the left of the Filters button. */
export function VolumesToolbar({ view, onViewChange, totals, children }: VolumesToolbarProps) {
  const { t } = useTranslation();

  function getLabel(option: VolumeView): string {
    const name = option === 'all' ? t('volumesTable.allVolumes') : t(`eligibility.${option}`);
    if (!totals) return name;
    return t('volumesTable.viewWithCount', { name, total: formatNumber(totals[option]) });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Select
        label={t('volumesTable.viewLabel')}
        options={VIEWS.map((option) => ({ value: option, label: getLabel(option) }))}
        value={view}
        onChange={onViewChange}
      />
      <div className="ml-auto flex items-center gap-3">
        {children}
        <Button variant="outline" data-decorative>
          <span className="flex items-center gap-2">
            <ListFilter aria-hidden className="size-4 shrink-0" />
            {t('volumesTable.filters')}
          </span>
        </Button>
      </div>
    </div>
  );
}
