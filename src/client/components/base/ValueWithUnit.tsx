import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/libs/format/format';

type ValueWithUnitProps = {
  value: number | null;
  unit: string;
};

export function ValueWithUnit({ value, unit }: ValueWithUnitProps) {
  const { t } = useTranslation();
  if (value === null) return t('common.notAvailable');
  return (
    <span>
      {formatNumber(value)} <span className="font-normal text-muted">{unit}</span>
    </span>
  );
}
