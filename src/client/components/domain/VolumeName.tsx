import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/base/Skeleton';

/** A volume's Name tag. Null when it has none, undefined while a skeleton should show. */
export function VolumeName({ name }: { name: string | null | undefined }) {
  const { t } = useTranslation();
  if (name === undefined) return <Skeleton className="h-5 w-1/2" />;
  if (name === null) return <span className="text-secondary">{t('common.noNameTag')}</span>;
  return name;
}
