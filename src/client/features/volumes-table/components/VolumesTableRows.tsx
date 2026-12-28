import { useTranslation } from 'react-i18next';
import type { VolumeTableRow } from '@shared/api/volumesTable';
import { EmptyMessage } from '@/components/base/EmptyMessage';
import { ErrorTile } from '@/components/base/ErrorTile';
import { Skeleton } from '@/components/base/Skeleton';
import { Table } from '@/components/base/Table';
import { COLUMNS, ROW_MIN_HEIGHT, SKELETON_ROW_COUNT } from '@/features/volumes-table/consts';
import { VolumeRow } from './VolumeRow';

type VolumesTableRowsProps = {
  /** Undefined while skeletons should show. */
  rows: VolumeTableRow[] | undefined;
  isAccountEmpty: boolean;
  hasFailed: boolean;
  onRetry: () => void;
  onOpenVolume: (id: string) => void;
};

export function VolumesTableRows(props: VolumesTableRowsProps) {
  const { rows, isAccountEmpty, hasFailed, onRetry, onOpenVolume } = props;
  const { t } = useTranslation();

  if (hasFailed) {
    return (
      <Table.Message columnCount={COLUMNS.length}>
        <ErrorTile isCompact message={t('volumesTable.loadError')} onRetry={onRetry} />
      </Table.Message>
    );
  }
  if (!rows) {
    return Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => <SkeletonRow key={index} />);
  }
  if (rows.length === 0) {
    const reason = isAccountEmpty ? 'emptyAccount' : 'noMatch';
    return (
      <Table.Message columnCount={COLUMNS.length}>
        <EmptyMessage text={t(`volumesTable.${reason}`)} />
      </Table.Message>
    );
  }
  return rows.map((volume) => (
    <VolumeRow key={volume.id} volume={volume} onOpen={onOpenVolume} />
  ));
}

function SkeletonRow() {
  return (
    <Table.Row minHeight={ROW_MIN_HEIGHT}>
      {COLUMNS.map((column, index) => (
        <Table.Cell key={column} isPinned={index === 0}>
          <Skeleton className="h-4 w-3/4" />
        </Table.Cell>
      ))}
    </Table.Row>
  );
}
