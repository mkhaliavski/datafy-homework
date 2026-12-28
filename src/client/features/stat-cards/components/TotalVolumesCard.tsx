import { useTranslation } from 'react-i18next';
import { TOTAL_VOLUMES_KEY, useTotalVolumes } from '@/dal/useTotalVolumes';
import { StatCard } from './StatCard';
import { StatCardBoundary } from './StatCardBoundary';

export function TotalVolumesCard() {
  return (
    <StatCardBoundary queryKey={TOTAL_VOLUMES_KEY}>
      <TotalVolumes />
    </StatCardBoundary>
  );
}

function TotalVolumes() {
  const { t } = useTranslation();
  return (
    <StatCard
      title={t('statCards.totalVolumes.title')}
      description={t('statCards.totalVolumes.description')}
      query={useTotalVolumes()}
    />
  );
}
