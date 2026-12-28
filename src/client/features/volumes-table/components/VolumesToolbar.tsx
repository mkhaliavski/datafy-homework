import { ListFilter } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { VolumesTableAnswer, VolumeView } from '@shared/api/volumesTable';
import { eligibilitySchema } from '@shared/models/volume';
import { Button } from '@/components/base/Button';
import { Select } from '@/components/base/Select';
import { formatNumber } from '@/libs/format/format';

const VIEWS: readonly VolumeView[] = ['all', ...eligibilitySchema.options];

type VolumesToolbarProps = {
  view: VolumeView;
  onViewChange: (view: VolumeView) => void;
  /** Undefined while they are not known. */
  counts: VolumesTableAnswer['viewCounts'] | undefined;
};

export function VolumesToolbar({ view, onViewChange, counts }: VolumesToolbarProps) {
  const { t } = useTranslation();

  function getLabel(option: VolumeView): string {
    const name = option === 'all' ? t('volumesTable.allVolumes') : t(`eligibility.${option}`);
    if (!counts) return name;
    return t('volumesTable.viewWithCount', { name, total: formatNumber(counts[option]) });
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <Select
        label={t('volumesTable.viewLabel')}
        options={VIEWS.map((option) => ({ value: option, label: getLabel(option) }))}
        value={view}
        onChange={onViewChange}
      />
      <Button variant="outline" data-decorative>
        <span className="flex items-center gap-2">
          <ListFilter aria-hidden className="size-4 shrink-0" />
          {t('volumesTable.filters')}
        </span>
      </Button>
    </div>
  );
}
