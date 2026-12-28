import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { VolumeCount } from '@shared/api/stats';
import { Card } from '@/components/base/Card';
import { ErrorTile } from '@/components/base/ErrorTile';
import { Skeleton } from '@/components/base/Skeleton';
import { formatNumber } from '@/libs/format/format';

type StatCardProps = {
  title: string;
  description: string;
  query: UseQueryResult<VolumeCount>;
};

export function StatCard({ title, description, query }: StatCardProps) {
  return (
    <Card>
      <h2 className="font-medium">{title}</h2>
      <p className="text-xs text-secondary">{description}</p>
      {/* As high as the Retry button, so the card keeps its height in every state. */}
      <div className="mt-3 flex min-h-9 items-center">
        <StatValue query={query} />
      </div>
    </Card>
  );
}

function StatValue({ query }: Pick<StatCardProps, 'query'>) {
  const { t } = useTranslation();
  const { data, isError, isFetching, refetch } = query;

  if (isError && !isFetching) {
    return <ErrorTile isCompact message={t('statCards.loadError')} onRetry={() => void refetch()} />;
  }
  if (data !== undefined && !isError) {
    return (
      <p className="font-heading text-[28px] leading-9 font-semibold">{formatNumber(data.count)}</p>
    );
  }
  return <Skeleton className="h-8 w-16" />;
}
