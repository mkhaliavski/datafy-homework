import { type Ref, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { VolumeView } from '@shared/api/volumesTable';
import { Table } from '@/components/base/Table';
import { useVolumesTable } from '@/dal/useVolumesTable';
import { formatNumber } from '@/libs/format/format';
import {
  COLUMN_WIDTHS,
  COLUMNS,
  LONG_LIST_MIN_SPACE,
  SHORT_LIST_MAX_ROWS,
} from '@/features/volumes-table/consts';
import type { VolumesTableHandle } from '@/features/volumes-table/VolumesTable';
import { VolumesTableRows } from './VolumesTableRows';
import { VolumesToolbar } from './VolumesToolbar';

type VolumesTableContentProps = {
  ref: Ref<VolumesTableHandle>;
  onOpenVolume: (id: string) => void;
};

export function VolumesTableContent({ ref, onOpenVolume }: VolumesTableContentProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<VolumeView>('all');
  const section = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => ({
    focusVolume: (id) => {
      // Looked up by ID, because a refresh may have replaced the link that was pressed.
      const link = section.current?.querySelector<HTMLElement>(
        `[data-volume-id="${CSS.escape(id)}"]`,
      );
      (link ?? section.current)?.focus();
    },
  }));
  const query = useVolumesTable(view);
  // After a failed refresh the old data still exists, but must not be shown.
  const answer = query.isError ? undefined : query.data;
  const hasFailed = query.isError && !query.isFetching;
  // Loading counts as long, so the page keeps its height until it is known that less is needed.
  const isLong = !hasFailed && (!answer || answer.rows.length > SHORT_LIST_MAX_ROWS);

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label={t('volumesTable.tab')}
      className="flex flex-1 flex-col"
    >
      <div className="mb-4 border-b border-shell">
        <button
          type="button"
          data-decorative
          className="-mb-px h-10 border-b-2 border-action px-1 font-heading font-medium text-action"
        >
          {t('volumesTable.tab')}
        </button>
      </div>
      <VolumesToolbar view={view} onViewChange={setView} totals={answer?.totals} />
      {/* The space that is left. A long table is out of the flow, so its rows cannot make it taller. */}
      <div
        className="relative mt-3 flex-1"
        style={{ minHeight: isLong ? LONG_LIST_MIN_SPACE : undefined }}
      >
        <div className={isLong ? 'absolute inset-0' : undefined}>
          <Table.Root>
            {/* A new view is a new table, so it starts at its first row. */}
            <Table.Grid key={view}>
              <Table.Header>
                {COLUMNS.map((column, index) => (
                  <Table.HeaderCell
                    key={column}
                    isPinned={index === 0}
                    width={COLUMN_WIDTHS[column]}
                  >
                    {t(`volumesTable.column.${column}`)}
                  </Table.HeaderCell>
                ))}
              </Table.Header>
              <Table.Body>
                <VolumesTableRows
                  rows={answer?.rows}
                  isAccountEmpty={answer?.totals.all === 0}
                  hasFailed={hasFailed}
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
                    count: answer.totals[view],
                    total: formatNumber(answer.totals[view]),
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
