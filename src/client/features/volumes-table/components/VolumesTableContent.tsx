import { type Ref, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { VolumeView } from '@shared/api/volumesTable';
import { Table } from '@/components/base/Table';
import { useVolumesTable } from '@/dal/useVolumesTable';
import { formatNumber } from '@/libs/format/format';
import {
  CHECKBOX_COLUMN_WIDTH,
  COLUMN_SHARES,
  COLUMNS,
  COMPARED_VOLUMES,
  LONG_LIST_MIN_SPACE,
  SHORT_LIST_MAX_ROWS,
} from '@/features/volumes-table/consts';
import { useCompareMode } from '@/features/volumes-table/hooks/useCompareMode';
import type { VolumesTableHandle } from '@/features/volumes-table/VolumesTable';
import { CompareControls } from './CompareControls';
import { VolumesTableRows } from './VolumesTableRows';
import { VolumesToolbar } from './VolumesToolbar';

type VolumesTableContentProps = {
  ref: Ref<VolumesTableHandle>;
  onOpenVolume: (id: string) => void;
  onCompare: (firstId: string, secondId: string) => void;
};

/** Pixels and percentages cannot be mixed in a table cell's width, but `cqw` is a length. */
const SHARED_WIDTH = `(100cqw - ${CHECKBOX_COLUMN_WIDTH}px)`;

export function VolumesTableContent(props: VolumesTableContentProps) {
  const { ref, onOpenVolume, onCompare } = props;
  const { t } = useTranslation();
  const [view, setView] = useState<VolumeView>('all');
  const section = useRef<HTMLElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const compareMode = useCompareMode(() => {
    const button = startButton.current;
    (button && !button.disabled ? button : section.current)?.focus();
  });
  useImperativeHandle(ref, () => ({
    focusVolume: (id) => {
      // Looked up by ID, because a refresh may have replaced the link that was pressed.
      const link = section.current?.querySelector<HTMLElement>(
        `[data-volume-id="${CSS.escape(id)}"]`,
      );
      (link ?? section.current)?.focus();
    },
    endCompareMode: compareMode.end,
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
      <VolumesToolbar view={view} onViewChange={setView} totals={answer?.totals}>
        <CompareControls
          mode={compareMode}
          startButton={startButton}
          canStart={answer !== undefined && answer.totals.all >= COMPARED_VOLUMES}
          onCompare={onCompare}
        />
      </VolumesToolbar>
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
                {compareMode.isOn && (
                  <Table.HeaderCell
                    isPinned
                    width={`${CHECKBOX_COLUMN_WIDTH}px`}
                    minWidth={CHECKBOX_COLUMN_WIDTH}
                  >
                    <span className="sr-only">{t('volumesTable.compare.column')}</span>
                  </Table.HeaderCell>
                )}
                {COLUMNS.map((column, index) => (
                  <Table.HeaderCell
                    key={column}
                    isPinned={index === 0}
                    pinOffset={compareMode.isOn ? CHECKBOX_COLUMN_WIDTH : 0}
                    width={
                      compareMode.isOn
                        ? `calc(${SHARED_WIDTH} * ${COLUMN_SHARES[column] / 100})`
                        : `${COLUMN_SHARES[column]}%`
                    }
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
                  compareMode={compareMode}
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
