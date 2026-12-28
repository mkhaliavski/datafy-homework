import { useTranslation } from 'react-i18next';
import type { VolumeTableRow } from '@shared/api/volumesTable';
import { Badge } from '@/components/base/Badge';
import { Button } from '@/components/base/Button';
import { Checkbox } from '@/components/base/Checkbox';
import { Table } from '@/components/base/Table';
import { ValueWithUnit } from '@/components/base/ValueWithUnit';
import { AutoscaleStatus } from '@/components/domain/AutoscaleStatus';
import { EligibilityBadge } from '@/components/domain/EligibilityBadge';
import { ReviewStatus } from '@/components/domain/ReviewStatus';
import { formatPercent } from '@/libs/format/format';
import { CHECKBOX_COLUMN_WIDTH, ROW_MIN_HEIGHT } from '@/features/volumes-table/consts';
import type { RowSelection } from '@/features/volumes-table/hooks/useCompareMode';

type VolumeRowProps = {
  volume: VolumeTableRow;
  /** Only in compare mode, when the row has a checkbox. */
  selection: RowSelection | undefined;
  onOpen: (id: string) => void;
};

export function VolumeRow({ volume, selection, onOpen }: VolumeRowProps) {
  const { t } = useTranslation();
  const { id, name, instanceId, currentSizeGiB, utilizationPct } = volume;
  return (
    <Table.Row
      minHeight={ROW_MIN_HEIGHT}
      onClick={selection?.isDisabled ? undefined : selection?.onToggle}
    >
      {selection && (
        <Table.Cell isPinned>
          <Checkbox
            label={t('volumesTable.compare.select', { id })}
            isChecked={selection.isTicked}
            isDisabled={selection.isDisabled}
            onChange={selection.onToggle}
          />
        </Table.Cell>
      )}
      <Table.Cell isPinned pinOffset={selection && CHECKBOX_COLUMN_WIDTH}>
        <Button variant="link" data-volume-id={id} onClick={() => onOpen(id)}>
          {id}
        </Button>
        {/* A long name wraps at the width that the other content gives this column. */}
        {name === null ? (
          <p className="text-xs font-normal text-secondary">{t('common.noNameTag')}</p>
        ) : (
          <p className="text-xs font-normal wrap-anywhere whitespace-normal contain-inline-size">{name}</p>
        )}
      </Table.Cell>
      <Table.Cell>
        {instanceId === null ? (
          t('common.notAvailable')
        ) : (
          <Badge tone="blue">{instanceId}</Badge>
        )}
      </Table.Cell>
      <Table.Cell>
        <ValueWithUnit value={currentSizeGiB} unit="GiB" />
      </Table.Cell>
      <Table.Cell>
        {utilizationPct === null ? t('common.notAvailable') : formatPercent(utilizationPct)}
      </Table.Cell>
      <Table.Cell>
        <EligibilityBadge eligibility={volume.eligibility} />
      </Table.Cell>
      <Table.Cell>
        {/* Wraps between words: the minimum fits the icon and "Unsupported". */}
        <div className="min-w-28 whitespace-normal">
          <AutoscaleStatus status={volume.autoscaleStatus} />
        </div>
      </Table.Cell>
      <Table.Cell>
        <ReviewStatus isReviewed={volume.reviewed} />
      </Table.Cell>
    </Table.Row>
  );
}
