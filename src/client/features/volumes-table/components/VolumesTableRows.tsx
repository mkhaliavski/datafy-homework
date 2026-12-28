import { useTranslation } from 'react-i18next';
import type { VolumeTableRow } from '@shared/api/volumesTable';
import { EmptyMessage } from '@/components/base/EmptyMessage';
import { ErrorTile } from '@/components/base/ErrorTile';
import { Skeleton } from '@/components/base/Skeleton';
import { Table } from '@/components/base/Table';
import {
  CHECKBOX_COLUMN_WIDTH,
  COLUMNS,
  ROW_MIN_HEIGHT,
  SKELETON_ROW_COUNT,
} from '@/features/volumes-table/consts';
import type { CompareMode } from '@/features/volumes-table/hooks/useCompareMode';
import { VolumeRow } from './VolumeRow';

type VolumesTableRowsProps = {
  /** Undefined while skeletons should show. */
  rows: VolumeTableRow[] | undefined;
  isAccountEmpty: boolean;
  hasFailed: boolean;
  compareMode: CompareMode;
  onRetry: () => void;
  onOpenVolume: (id: string) => void;
};

export function VolumesTableRows(props: VolumesTableRowsProps) {
  const { rows, isAccountEmpty, hasFailed, compareMode, onRetry, onOpenVolume } = props;
  const { t } = useTranslation();
  const columnCount = COLUMNS.length + (compareMode.isOn ? 1 : 0);

  if (hasFailed) {
    return (
      <Table.Message columnCount={columnCount}>
        <ErrorTile isCompact message={t('volumesTable.loadError')} onRetry={onRetry} />
      </Table.Message>
    );
  }
  if (!rows) {
    return Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
      <SkeletonRow key={index} hasCheckbox={compareMode.isOn} />
    ));
  }
  if (rows.length === 0) {
    const reason = isAccountEmpty ? 'emptyAccount' : 'noMatch';
    return (
      <Table.Message columnCount={columnCount}>
        <EmptyMessage text={t(`volumesTable.${reason}`)} />
      </Table.Message>
    );
  }
  return rows.map((volume) => (
    <VolumeRow
      key={volume.id}
      volume={volume}
      selection={compareMode.getSelection(volume.id)}
      onOpen={onOpenVolume}
    />
  ));
}

function SkeletonRow({ hasCheckbox }: { hasCheckbox: boolean }) {
  return (
    <Table.Row minHeight={ROW_MIN_HEIGHT}>
      {hasCheckbox && (
        <Table.Cell isPinned>
          <Skeleton className="size-4.5" />
        </Table.Cell>
      )}
      {COLUMNS.map((column, index) => (
        <Table.Cell
          key={column}
          isPinned={index === 0}
          pinOffset={hasCheckbox ? CHECKBOX_COLUMN_WIDTH : 0}
        >
          <Skeleton className="h-4 w-3/4" />
        </Table.Cell>
      ))}
    </Table.Row>
  );
}
