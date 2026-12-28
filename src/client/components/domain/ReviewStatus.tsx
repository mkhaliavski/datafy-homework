import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function ReviewStatus({ isReviewed }: { isReviewed: boolean }) {
  const { t } = useTranslation();
  if (!isReviewed) return <span>{t('reviewStatus.needsReview')}</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-success">
      <Check aria-hidden className="size-4 shrink-0" />
      {t('reviewStatus.reviewed')}
    </span>
  );
}
