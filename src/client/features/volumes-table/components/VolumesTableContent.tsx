import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { VolumeView } from '@shared/api/volumesTable';
import { Table } from '@/components/base/Table';
import { useVolumesTable } from '@/dal/useVolumesTable';
import { formatNumber } from '@/libs/format/format';
import { COLUMNS, TABLE_MIN_SPACE } from '@/features/volumes-table/consts';
import { VolumesTableRows } from './VolumesTableRows';
import { VolumesToolbar } from './VolumesToolbar';

type VolumesTableContentProps = {
  onOpenVolume: (id: string) => void;
};

export function VolumesTableContent({ onOpenVolume }: VolumesTableContentProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<VolumeView>('all');
  const query = useVolumesTable(view);
  // After a failed refresh the old data still exists, but must not be shown.
  const answer = query.isError ? undefined : query.data;

  return (
    <section className="flex flex-1 flex-col">
      <div className="mb-4 border-b border-shell">
        <button
          type="button"
          data-decorative
          className="-mb-px h-10 border-b-2 border-action px-1 font-medium text-action"
        >
          {t('volumesTable.tab')}
        </button>
      </div>
      <VolumesToolbar view={view} onViewChange={setView} counts={answer?.viewCounts} />
      {/* The space that is left. The table is out of the flow, so its rows cannot make it taller. */}
      <div className="relative mt-3 flex-1" style={{ minHeight: TABLE_MIN_SPACE }}>
        <div className="absolute inset-0">
          <Table.Root>
            {/* A new view is a new table, so it starts at its first row. */}
            <Table.Grid key={view}>
              <Table.Header>
                {COLUMNS.map((column, index) => (
                  <Table.HeaderCell key={column} isPinned={index === 0}>
                    {t(`volumesTable.column.${column}`)}
                  </Table.HeaderCell>
                ))}
              </Table.Header>
              <Table.Body>
                <VolumesTableRows
                  answer={answer}
                  hasFailed={query.isError && !query.isFetching}
                  onRetry={() => void query.refetch()}
                  onOpenVolume={onOpenVolume}
                />
              </Table.Body>
            </Table.Grid>
            <Table.Footer>
              {/* Keeps its height while it is empty, so the rows above keep theirs. */}
              <p className="min-h-5">
                {answer &&
                  t('volumesTable.result', {
                    count: answer.filteredTotal,
                    total: formatNumber(answer.filteredTotal),
                  })}
              </p>
              <p className="mt-1 text-xs text-secondary">{t('volumesTable.footer')}</p>
            </Table.Footer>
          </Table.Root>
        </div>
      </div>
    </section>
  );
}
