import { useTranslation } from 'react-i18next';
import { NEEDS_REVIEW_KEY, useNeedsReview } from '@/dal/useNeedsReview';
import { StatCard } from './StatCard';
import { StatCardBoundary } from './StatCardBoundary';

export function NeedsReviewCard() {
  return (
    <StatCardBoundary queryKey={NEEDS_REVIEW_KEY}>
      <NeedsReview />
    </StatCardBoundary>
  );
}

function NeedsReview() {
  const { t } = useTranslation();
  return (
    <StatCard
      title={t('statCards.needsReview.title')}
      description={t('statCards.needsReview.description')}
      query={useNeedsReview()}
    />
  );
}
