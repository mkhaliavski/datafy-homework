import { useTranslation } from 'react-i18next';
import { type Range, rangeSchema } from '@shared/api/range';
import type { UtilizationSample } from '@shared/models/volume';
import { formatNumber, formatPercent } from '@/libs/format/format';
import { ChartPanel, type ChartPoint } from '@/components/base/ChartPanel';
import { ErrorTile } from '@/components/base/ErrorTile';
import { Select } from '@/components/base/Select';

type UtilizationSectionProps = {
  /** In time order. Undefined while a skeleton should show. */
  samples: readonly UtilizationSample[] | undefined;
  /** Wins over `samples`: after a failed refresh, old data is not shown. */
  hasFailed: boolean;
  onRetry: () => void;
  range: Range;
  onRangeChange: (range: Range) => void;
  /** Which volumes the charts cover. Null keeps its line empty until the text is known. */
  coverageNote?: string | null;
  layout: 'side-by-side' | 'stacked';
};

const LAYOUTS = {
  // With its heading, padding and border, each panel is 180 px tall.
  'side-by-side': { panels: 'grid grid-cols-2 gap-6', height: 113, errorKeepsHeight: true },
  stacked: { panels: 'grid gap-3', height: 160, errorKeepsHeight: false },
};

/** The "Utilization over time" title, its range dropdown and both charts. */
export function UtilizationSection(props: UtilizationSectionProps) {
  const { samples, hasFailed, onRetry, range, onRangeChange, coverageNote, layout } = props;
  const { t } = useTranslation();
  const { panels, height, errorKeepsHeight } = LAYOUTS[layout];
  const shownSamples = hasFailed ? undefined : samples;
  const utilization = shownSamples?.map(({ at, utilizationPct }) => ({ at, value: utilizationPct }));
  const usage = shownSamples?.map(({ at, usedGiB }) => ({ at, value: usedGiB }));

  function summarize(
    title: string,
    points: readonly ChartPoint[] | undefined,
    format: (value: number) => string,
  ): string {
    const rangeText = t(`utilization.rangeInSentence.${range}`);
    const latest = points?.at(-1);
    if (!points || !latest) return t('utilization.summaryEmpty', { title, range: rangeText });
    const values = points.map((point) => point.value);
    return t('utilization.summary', {
      title,
      range: rangeText,
      latest: format(latest.value),
      lowest: format(Math.min(...values)),
      highest: format(Math.max(...values)),
    });
  }

  return (
    <section>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-medium">{t('utilization.title')}</h2>
          {coverageNote !== undefined && (
            <p className="min-h-4 text-xs text-secondary">{coverageNote}</p>
          )}
        </div>
        <Select
          label={t('utilization.rangeLabel')}
          options={rangeSchema.options.map((value) => ({
            value,
            label: t(`utilization.range.${value}`),
          }))}
          value={range}
          onChange={onRangeChange}
        />
      </div>
      <div className="relative">
        {(!hasFailed || errorKeepsHeight) && (
          // Behind the error, invisible panels hold exactly the space of the charts.
          <div className={hasFailed ? `invisible ${panels}` : panels}>
            <ChartPanel
              title={t('utilization.utilization')}
              unit="%"
              points={utilization}
              lineColor="var(--color-chart-utilization)"
              height={height}
              summary={summarize(t('utilization.utilization'), utilization, formatPercent)}
            />
            <ChartPanel
              title={t('utilization.usage')}
              unit="GiB"
              points={usage}
              lineColor="var(--color-chart-usage)"
              height={height}
              summary={summarize(
                t('utilization.usage'),
                usage,
                (value) => `${formatNumber(value)} GiB`,
              )}
            />
          </div>
        )}
        {hasFailed && (
          <div className={errorKeepsHeight ? 'absolute inset-0 grid' : undefined}>
            <ErrorTile message={t('utilization.loadError')} onRetry={onRetry} />
          </div>
        )}
      </div>
    </section>
  );
}
