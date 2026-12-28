import { type QueryKey, useQueryClient } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/base/Card';
import { ErrorTile } from '@/components/base/ErrorTile';

type StatCardBoundaryProps = PropsWithChildren<{
  /** The card's data, discarded on Retry so that a malformed answer cannot crash it again. */
  queryKey: QueryKey;
}>;

/** Keeps a crash inside one card. */
export function StatCardBoundary({ queryKey, children }: StatCardBoundaryProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return (
    <ErrorBoundary
      onReset={() => queryClient.removeQueries({ queryKey })}
      fallbackRender={({ resetErrorBoundary }) => (
        <Card>
          <ErrorTile isCompact message={t('common.crash')} onRetry={() => resetErrorBoundary()} />
        </Card>
      )}
    >
      {children}
    </ErrorBoundary>
  );
}
