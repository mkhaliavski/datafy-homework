import { useTranslation } from 'react-i18next';
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber, formatTime } from '@/libs/format/format';
import { type ChartUnit, timeTicks, valueTicks } from '@/libs/charts/chartScale';
import { Card } from './Card';
import { ChartTooltip } from './ChartTooltip';
import { EmptyMessage } from './EmptyMessage';
import { Skeleton } from './Skeleton';

export type ChartPoint = {
  /** ISO date and time. */
  at: string;
  value: number;
};

type ChartPanelProps = {
  title: string;
  unit: ChartUnit;
  /** In time order. Undefined while loading. */
  points: readonly ChartPoint[] | undefined;
  lineColor: string;
  /** Of the chart itself, in pixels. */
  height: number;
  /** What the chart shows, in words, for screen readers. */
  summary: string;
};

export function ChartPanel({ title, unit, points, lineColor, height, summary }: ChartPanelProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="font-medium">{t('chart.heading', { title, unit })}</h3>
        <span className="text-xs text-secondary">{t('chart.utc')}</span>
      </div>
      <div style={{ height }}>
        {points === undefined && <Skeleton className="h-full" />}
        {points?.length === 0 && <EmptyMessage text={t('common.noResults')} />}
        {points !== undefined && points.length > 0 && (
          <Chart points={points} unit={unit} lineColor={lineColor} summary={summary} />
        )}
      </div>
    </Card>
  );
}

const AXIS_LABEL = { fill: 'var(--color-secondary)', fontSize: 12 };

type ChartProps = Pick<ChartPanelProps, 'unit' | 'lineColor' | 'summary'> & {
  points: readonly ChartPoint[];
};

function Chart({ points, unit, lineColor, summary }: ChartProps) {
  const data = points.map(({ at, value }) => ({ time: Date.parse(at), value }));
  const times = data.map((point) => point.time);
  const values = data.map((point) => point.value);
  const yTicks = valueTicks(values, unit);

  return (
    <LineChart
      responsive
      data={data}
      margin={{ top: 6, right: 12, bottom: 0, left: 0 }}
      style={{ width: '100%', height: '100%' }}
      aria-label={summary}
    >
      <CartesianGrid vertical={false} stroke="var(--color-chart-grid)" />
      <XAxis
        dataKey="time"
        type="number"
        scale="time"
        domain={['dataMin', 'dataMax']}
        ticks={timeTicks(Math.min(...times), Math.max(...times))}
        tickFormatter={(time: number) => formatTime(new Date(time))}
        tick={AXIS_LABEL}
        tickLine={false}
        axisLine={false}
        height={20}
      />
      <YAxis
        domain={[0, yTicks.at(-1) ?? 'auto']}
        ticks={yTicks}
        interval={0}
        tickFormatter={(value: number) => (unit === '%' ? `${value}%` : formatNumber(value))}
        tick={AXIS_LABEL}
        tickLine={false}
        axisLine={false}
        width={48}
      />
      <Tooltip
        isAnimationActive={false}
        content={({ active, payload, label }) => (
          <ChartTooltip isActive={active} time={label} value={payload[0]?.value} unit={unit} />
        )}
      />
      <Line
        dataKey="value"
        type="linear"
        stroke={lineColor}
        strokeWidth={2}
        // A single point has no line, so it needs a dot to be seen.
        dot={points.length === 1}
        isAnimationActive={false}
      />
    </LineChart>
  );
}
