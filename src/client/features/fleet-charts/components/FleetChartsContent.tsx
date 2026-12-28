import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { FleetUtilizationAnswer } from '@shared/api/fleetUtilization';
import { DEFAULT_RANGE, type Range } from '@shared/api/range';
import { UtilizationSection } from '@/components/domain/UtilizationSection';
import { useFleetUtilization } from '@/dal/useFleetUtilization';
import { formatNumber } from '@/libs/format/format';

export function FleetChartsContent() {
  const { t } = useTranslation();
  const [range, setRange] = useState<Range>(DEFAULT_RANGE);
  const query = useFleetUtilization(range);
  // After a failed refresh the old data still exists, but must not be shown.
  const answer = query.isError ? undefined : query.data;

  function describeCoverage({ coveredVolumes, totalVolumes }: FleetUtilizationAnswer): string {
    return t('fleetCharts.coverage', {
      count: totalVolumes,
      covered: formatNumber(coveredVolumes),
      total: formatNumber(totalVolumes),
    });
  }

  return (
    <UtilizationSection
      layout="side-by-side"
      // Not `answer?.points`: a malformed `null` must crash into the boundary, not load forever.
      samples={answer === undefined ? undefined : answer.points}
      coverageNote={answer === undefined ? null : describeCoverage(answer)}
      hasFailed={query.isError && !query.isFetching}
      onRetry={() => void query.refetch()}
      range={range}
      onRangeChange={setRange}
    />
  );
}
