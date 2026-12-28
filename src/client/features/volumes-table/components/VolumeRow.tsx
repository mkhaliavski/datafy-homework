import { useTranslation } from 'react-i18next';
import type { VolumeTableRow } from '@shared/api/volumesTable';
import { Badge } from '@/components/base/Badge';
import { Button } from '@/components/base/Button';
import { Table } from '@/components/base/Table';
import { ValueWithUnit } from '@/components/base/ValueWithUnit';
import { AutoscaleStatus } from '@/components/domain/AutoscaleStatus';
import { EligibilityBadge } from '@/components/domain/EligibilityBadge';
import { ReviewStatus } from '@/components/domain/ReviewStatus';
import { formatPercent } from '@/libs/format/format';
import { ROW_MIN_HEIGHT } from '@/features/volumes-table/consts';

type VolumeRowProps = {
  volume: VolumeTableRow;
  onOpen: (id: string) => void;
};

export function VolumeRow({ volume, onOpen }: VolumeRowProps) {
  const { t } = useTranslation();
  const { id, name, instanceId, currentSizeGiB, utilizationPct } = volume;
  return (
    <Table.Row minHeight={ROW_MIN_HEIGHT}>
      <Table.Cell isPinned>
        <Button variant="link" onClick={() => onOpen(id)}>
          {id}
        </Button>
        {/* A long name wraps at the width that the other content gives this column. */}
        {name === null ? (
          <p className="text-xs text-secondary">{t('volumesTable.noNameTag')}</p>
        ) : (
          <p className="text-xs wrap-anywhere whitespace-normal contain-inline-size">{name}</p>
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
        <AutoscaleStatus status={volume.autoscaleStatus} />
      </Table.Cell>
      <Table.Cell>
        <ReviewStatus isReviewed={volume.reviewed} />
      </Table.Cell>
    </Table.Row>
  );
}
