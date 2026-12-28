import { useTranslation } from 'react-i18next';
import { formatDayAndMonth, formatNumber, formatPercent, formatTime } from '../../libs/format/format';
import type { ChartUnit } from '../../libs/charts/chartScale';

type ChartTooltipProps = {
  isActive: boolean;
  /** Typed as loosely as Recharts passes them. */
  time: unknown;
  value: unknown;
  unit: ChartUnit;
};

/** The box beside the point under the pointer. Used only by `ChartPanel`. */
export function ChartTooltip({ isActive, time, value, unit }: ChartTooltipProps) {
  const { t } = useTranslation();
  if (!isActive || typeof time !== 'number' || typeof value !== 'number') return null;
  const date = new Date(time);
  return (
    <div className="rounded-control border border-control bg-surface px-3 py-2 text-xs shadow-card">
      <p className="text-secondary">
        {t('chart.pointTime', { date: formatDayAndMonth(date), time: formatTime(date) })}
      </p>
      <p className="font-medium">
        {unit === '%' ? formatPercent(value) : `${formatNumber(value)} ${unit}`}
      </p>
    </div>
  );
}
