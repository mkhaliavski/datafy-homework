import { useTranslation } from 'react-i18next';
import { eligibilitySchema } from '@shared/models/volume';
import { Badge } from '@/components/base/Badge';

const TONES = { Supported: 'green', 'Pending Setup': 'amber', Unsupported: 'grey' } as const;

/** Takes any string: a value this page does not know is shown as it arrives, in grey. */
export function EligibilityBadge({ eligibility }: { eligibility: string }) {
  const { t } = useTranslation();
  const known = eligibilitySchema.safeParse(eligibility).data;
  if (!known) return <Badge tone="grey">{eligibility}</Badge>;
  return <Badge tone={TONES[known]}>{t(`eligibility.${known}`)}</Badge>;
}
