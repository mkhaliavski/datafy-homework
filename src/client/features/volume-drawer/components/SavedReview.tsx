import { MessageSquareText } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Review } from '@shared/models/review';
import { formatDate } from '@/libs/format/format';

type SavedReviewProps = {
  review: Review;
  /** Saved a moment ago in this drawer, so it scrolls into view and takes the focus, once. */
  isNew: boolean;
  onShown: () => void;
};

export function SavedReview({ review, isNew, onShown }: SavedReviewProps) {
  const { t } = useTranslation();
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isNew) return;
    section.current?.scrollIntoView({ block: 'start' });
    section.current?.focus({ preventScroll: true });
    onShown();
  }, [isNew, onShown]);

  const { reviewNote, reviewedBy, reviewedAt } = review;
  const missing = t('common.notAvailable');
  const columns = [
    [t('volumeDrawer.review.column.type'), t('volumeDrawer.review.type')],
    [t('volumeDrawer.review.column.by'), reviewedBy ?? missing],
    [
      t('volumeDrawer.review.column.startTime'),
      reviewedAt === null ? missing : formatDate(new Date(reviewedAt)),
    ],
  ];
  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label={t('volumeDrawer.review.title')}
      className="rounded-card border border-card bg-surface px-4 pt-4 pb-1.5 shadow-card"
    >
      <h2 className="mb-2 flex items-center gap-2 font-heading text-lg font-medium">
        <MessageSquareText aria-hidden className="size-5 shrink-0 text-secondary" />
        {t('volumeDrawer.review.title')}
      </h2>
      <p className="whitespace-pre-wrap italic wrap-anywhere">{reviewNote ?? missing}</p>
      <table className="mt-4 w-full border-t border-divider text-left text-table">
        <thead>
          <tr>
            {columns.map(([label]) => (
              <th key={label} scope="col" className="pt-2.5 pr-4 text-xs font-medium text-secondary">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {columns.map(([label, value]) => (
              <td key={label} className="pt-1 pb-2.5 pr-4 font-medium wrap-anywhere">
                {value}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </section>
  );
}
