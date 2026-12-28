import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Tooltip } from '@/components/base/Tooltip';

const knownStatusSchema = z.enum([
  'No AutoScaler',
  'Boot Volume',
  'Unattached',
  'Unsupported Volume Size',
  'Instance Stopped',
]);

/** Takes any string: a status this page does not know is shown as it arrives, unexplained. */
export function AutoscaleStatus({ status }: { status: string }) {
  const { t } = useTranslation();
  const known = knownStatusSchema.safeParse(status).data;
  if (!known) return <span className="wrap-anywhere">{status}</span>;

  const label = t(`autoscaleStatus.label.${known}`);
  return (
    <span className="inline-flex items-center gap-1.5">
      <Tooltip
        label={t('autoscaleStatus.about', { status: label })}
        trigger={<Info aria-hidden className="size-4 text-secondary" />}
        text={t(`autoscaleStatus.explanation.${known}`)}
      />
      <span className="wrap-anywhere">{label}</span>
    </span>
  );
}
